import type { ScanHistoryItem, StorageStatus } from './types'

export class StorageManager {
  private opfsRoot: FileSystemDirectoryHandle | null = null
  private storageStatus: StorageStatus = { type: 'none', available: false }

  async initialize(): Promise<StorageStatus> {
    // OPFS の利用可能性をチェック
    if (await this.checkOPFSSupport()) {
      try {
        this.opfsRoot = await navigator.storage.getDirectory()
        this.storageStatus = { type: 'opfs', available: true }
        console.log('OPFS initialized successfully')
        return this.storageStatus
      } catch (error) {
        console.warn('OPFS initialization failed:', error)
        this.storageStatus = {
          type: 'opfs',
          available: false,
          error: error instanceof Error ? error.message : String(error)
        }
      }
    }

    // OPFS が使用できない場合は localStorage をチェック
    if (this.checkLocalStorageSupport()) {
      this.storageStatus = { type: 'localStorage', available: true }
      console.log('Using localStorage as fallback')
      return this.storageStatus
    }

    // どちらも使用できない場合
    this.storageStatus = { type: 'none', available: false, error: 'No storage available' }
    console.warn('No storage method available')
    return this.storageStatus
  }

  getStatus(): StorageStatus {
    return this.storageStatus
  }

  private async checkOPFSSupport(): Promise<boolean> {
    try {
      // 基本的な OPFS API の存在確認
      if (!('navigator' in globalThis) ||
          !('storage' in navigator) ||
          !('getDirectory' in navigator.storage)) {
        return false
      }

      // 実際にアクセスして動作確認（Safari等の部分サポート対応）
      const testRoot = await navigator.storage.getDirectory()
      const testFile = await testRoot.getFileHandle('opfs-test.tmp', { create: true })

      // Safari では createWritable がサポートされていない場合がある
      const writable = await testFile.createWritable()
      await writable.write('test')
      await writable.close()

      // テストファイルを削除
      await testRoot.removeEntry('opfs-test.tmp')

      return true
    } catch (error) {
      console.warn('OPFS support check failed:', error)
      return false
    }
  }

  private checkLocalStorageSupport(): boolean {
    try {
      const testKey = 'qr-scanner-test'
      localStorage.setItem(testKey, 'test')
      localStorage.removeItem(testKey)
      return true
    } catch (error) {
      console.warn('localStorage not available:', error)
      return false
    }
  }

  checkSessionStorageSupport(): boolean {
    try {
      const testKey = 'qr-scanner-session-test'
      sessionStorage.setItem(testKey, 'test')
      sessionStorage.removeItem(testKey)
      return true
    } catch (error) {
      return false
    }
  }

  async loadHistory(): Promise<ScanHistoryItem[]> {
    if (!this.storageStatus.available) {
      return []
    }

    try {
      if (this.storageStatus.type === 'opfs' && this.opfsRoot) {
        return await this.loadHistoryFromOPFS()
      } else if (this.storageStatus.type === 'localStorage') {
        return this.loadHistoryFromLocalStorage()
      }
    } catch (error) {
      console.warn('Failed to load history:', error)
      throw error
    }

    return []
  }

  private async loadHistoryFromOPFS(): Promise<ScanHistoryItem[]> {
    if (!this.opfsRoot) throw new Error('OPFS root not available')

    const fileHandle = await this.opfsRoot.getFileHandle('qr-history.json', { create: true })
    const file = await fileHandle.getFile()

    if (file.size > 0) {
      const text = await file.text()
      const parsed = JSON.parse(text)

      // データの整合性チェック
      if (Array.isArray(parsed) && this.validateHistoryData(parsed)) {
        return parsed
      } else {
        console.warn('Invalid history data format, resetting...')
        await this.saveHistory([]) // 無効なデータをクリア
        return []
      }
    }

    return []
  }

  private loadHistoryFromLocalStorage(): ScanHistoryItem[] {
    const stored = localStorage.getItem('qr-scanner-history')
    if (stored) {
      const parsed = JSON.parse(stored)
      if (Array.isArray(parsed) && this.validateHistoryData(parsed)) {
        return parsed
      } else {
        console.warn('Invalid localStorage history data, resetting...')
        localStorage.removeItem('qr-scanner-history')
        return []
      }
    }
    return []
  }

  private validateHistoryData(data: any[]): boolean {
    return data.every(item =>
      typeof item === 'object' &&
      typeof item.id === 'string' &&
      typeof item.data === 'string' &&
      typeof item.timestamp === 'number' &&
      typeof item.type === 'string'
    )
  }

  async saveHistory(history: ScanHistoryItem[]): Promise<void> {
    if (!this.storageStatus.available) {
      console.warn('No storage available for saving history')
      return
    }

    try {
      if (this.storageStatus.type === 'opfs' && this.opfsRoot) {
        await this.saveHistoryToOPFS(history)
      } else if (this.storageStatus.type === 'localStorage') {
        this.saveHistoryToLocalStorage(history)
      }
    } catch (error) {
      console.warn('Failed to save history:', error)

      // OPFS で失敗した場合は localStorage にフォールバック
      if (this.storageStatus.type === 'opfs' && this.checkLocalStorageSupport()) {
        console.log('Falling back to localStorage for history saving')
        try {
          this.saveHistoryToLocalStorage(history)
          this.storageStatus = { type: 'localStorage', available: true }
        } catch (fallbackError) {
          console.error('Fallback to localStorage also failed:', fallbackError)
          throw fallbackError
        }
      } else {
        throw error
      }
    }
  }

  private async saveHistoryToOPFS(history: ScanHistoryItem[]): Promise<void> {
    if (!this.opfsRoot) throw new Error('OPFS root not available')

    const fileHandle = await this.opfsRoot.getFileHandle('qr-history.json', { create: true })
    const writable = await fileHandle.createWritable()

    try {
      await writable.write(JSON.stringify(history, null, 2))
      await writable.close()
    } catch (error) {
      // 書き込みエラーの場合はストリームを確実に閉じる
      try {
        await writable.abort()
      } catch (abortError) {
        console.warn('Failed to abort writable stream:', abortError)
      }
      throw error
    }
  }

  private saveHistoryToLocalStorage(history: ScanHistoryItem[]): void {
    const data = JSON.stringify(history)

    // localStorage の容量制限チェック
    try {
      localStorage.setItem('qr-scanner-history', data)
    } catch (error) {
      if (error instanceof DOMException && error.name === 'QuotaExceededError') {
        // 容量不足の場合は古い履歴を削除して再試行
        console.warn('localStorage quota exceeded, reducing history size')
        const reducedHistory = history.slice(0, 50) // 最新50件のみ保持
        localStorage.setItem('qr-scanner-history', JSON.stringify(reducedHistory))
        throw new Error('ストレージ容量不足のため、古い履歴を削除しました')
      } else {
        throw error
      }
    }
  }

  async clearHistory(): Promise<void> {
    try {
      if (this.storageStatus.type === 'opfs' && this.opfsRoot) {
        await this.opfsRoot.removeEntry('qr-history.json')
      } else if (this.storageStatus.type === 'localStorage') {
        localStorage.removeItem('qr-scanner-history')
      }
    } catch (error) {
      console.warn('Failed to clear storage:', error)
      throw error
    }
  }

  async createBackup(history: ScanHistoryItem[]): Promise<void> {
    if (!this.storageStatus.available || history.length === 0) return

    try {
      // OPFSを使っている場合はlocalStorageにバックアップ
      if (this.storageStatus.type === 'opfs' && this.checkLocalStorageSupport()) {
        const backupData = {
          timestamp: Date.now(),
          version: '1.0',
          history: history.slice(0, 50) // 最新50件のみバックアップ
        }
        localStorage.setItem('qr-scanner-backup', JSON.stringify(backupData))
      }
      // localStorageを使っている場合はSessionStorageにバックアップ（一時的）
      else if (this.storageStatus.type === 'localStorage' && this.checkSessionStorageSupport()) {
        const backupData = {
          timestamp: Date.now(),
          version: '1.0',
          history: history.slice(0, 30) // セッション用は少なめ
        }
        sessionStorage.setItem('qr-scanner-session-backup', JSON.stringify(backupData))
      }
    } catch (error) {
      console.warn('Backup creation failed:', error)
    }
  }

  async restoreFromBackup(): Promise<ScanHistoryItem[]> {
    try {
      // まずlocalStorageのバックアップをチェック
      const backupData = localStorage.getItem('qr-scanner-backup')
      if (backupData) {
        const parsed = JSON.parse(backupData)
        if (parsed.history && Array.isArray(parsed.history) && this.validateHistoryData(parsed.history)) {
          console.log('History restored from backup')
          return parsed.history
        }
      }

      // SessionStorageからの復旧も試行
      const sessionBackup = sessionStorage.getItem('qr-scanner-session-backup')
      if (sessionBackup) {
        const parsed = JSON.parse(sessionBackup)
        if (parsed.history && Array.isArray(parsed.history) && this.validateHistoryData(parsed.history)) {
          console.log('History restored from session backup')
          return parsed.history
        }
      }
    } catch (error) {
      console.warn('Backup restoration failed:', error)
    }

    return []
  }
}
