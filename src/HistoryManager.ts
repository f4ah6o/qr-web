import type { ScanHistoryItem } from './types'
import { StorageManager } from './StorageManager'

export class HistoryManager {
  private scanHistory: ScanHistoryItem[] = []
  private storageManager: StorageManager
  private onUpdateCallback?: () => void

  constructor(storageManager: StorageManager) {
    this.storageManager = storageManager
  }

  async initialize(): Promise<void> {
    await this.loadHistory()
  }

  setOnUpdateCallback(callback: () => void): void {
    this.onUpdateCallback = callback
  }

  private notifyUpdate(): void {
    if (this.onUpdateCallback) {
      this.onUpdateCallback()
    }
  }

  private async loadHistory(): Promise<void> {
    try {
      this.scanHistory = await this.storageManager.loadHistory()

      // 履歴が空の場合はバックアップから復旧を試行
      if (this.scanHistory.length === 0) {
        const restored = await this.storageManager.restoreFromBackup()
        if (restored.length > 0) {
          this.scanHistory = restored
          await this.saveHistory()
        }
      }
    } catch (error) {
      console.warn('Failed to load history:', error)
      this.scanHistory = []

      // エラーの場合もバックアップからの復旧を試行
      const restored = await this.storageManager.restoreFromBackup()
      if (restored.length > 0) {
        this.scanHistory = restored
        await this.saveHistory()
      }
    }

    this.notifyUpdate()
  }

  private async saveHistory(): Promise<void> {
    try {
      await this.storageManager.saveHistory(this.scanHistory)
    } catch (error) {
      console.warn('Failed to save history:', error)
      throw error
    }
  }

  getHistory(): ScanHistoryItem[] {
    return this.scanHistory
  }

  async addItem(result: string): Promise<boolean> {
    if (!result) return false

    // 最新の履歴と同一かチェック
    if (this.scanHistory.length > 0 && this.scanHistory[0].data === result) {
      console.log('重複するデータのため保存をスキップ')
      return false
    }

    const historyItem: ScanHistoryItem = {
      id: Date.now().toString(),
      data: result,
      timestamp: Date.now(),
      type: this.detectQRType(result)
    }

    this.scanHistory.unshift(historyItem)

    // 最大100件まで
    if (this.scanHistory.length > 100) {
      this.scanHistory = this.scanHistory.slice(0, 100)
    }

    await this.saveHistory()

    // クロスストレージバックアップ
    await this.storageManager.createBackup(this.scanHistory)

    this.notifyUpdate()

    return true
  }

  async deleteItem(id: string): Promise<void> {
    this.scanHistory = this.scanHistory.filter(h => h.id !== id)
    await this.saveHistory()
    this.notifyUpdate()
  }

  async clear(): Promise<void> {
    this.scanHistory = []

    try {
      await this.storageManager.clearHistory()
    } catch (error) {
      console.warn('Failed to clear storage:', error)
    }

    await this.saveHistory()
    this.notifyUpdate()
  }

  exportToCSV(): string {
    const csvContent = [
      'Timestamp,Type,Data',
      ...this.scanHistory.map(item => {
        const date = new Date(item.timestamp).toISOString()
        const escapedData = `"${item.data.replace(/"/g, '""')}"`
        return `${date},${item.type},${escapedData}`
      })
    ].join('\n')

    return csvContent
  }

  private detectQRType(data: string): string {
    if (data.startsWith('http://') || data.startsWith('https://')) return 'URL'
    if (data.startsWith('mailto:')) return 'Email'
    if (data.startsWith('tel:')) return 'Phone'
    if (data.startsWith('wifi:')) return 'WiFi'
    if (data.includes('@') && data.includes('.')) return 'Email'
    return 'Text'
  }

  getTypeIcon(type: string): string {
    switch (type) {
      case 'URL': return '🔗'
      case 'Email': return '📧'
      case 'Phone': return '📞'
      case 'WiFi': return '📶'
      default: return '📄'
    }
  }

  findItem(id: string): ScanHistoryItem | undefined {
    return this.scanHistory.find(h => h.id === id)
  }
}
