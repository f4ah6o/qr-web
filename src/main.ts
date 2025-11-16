import './style.css'
import QrScanner from 'qr-scanner'
import { StorageManager } from './StorageManager'
import { HistoryManager } from './HistoryManager'
import { getMainTemplate } from './templates'
import {
  isValidHttpUrl,
  toggleElement,
  showNotification,
  showStorageWarning,
  updateStorageStatusUI,
  updateHistoryCount,
  renderHistoryItems,
  downloadCSV
} from './uiUtils'

class QRScannerApp {
  private scanner: QrScanner | null = null
  private videoElement: HTMLVideoElement | null = null
  private isScanning = false
  private deferredPrompt: any = null
  private visualZoom = 1
  private storageManager: StorageManager
  private historyManager: HistoryManager

  constructor() {
    this.storageManager = new StorageManager()
    this.historyManager = new HistoryManager(this.storageManager)
    this.init()
    this.setupPWA()
  }

  private init() {
    this.render()
    this.setupEventListeners()
    this.initializeAsync()
  }

  private async initializeAsync() {
    const storageStatus = await this.storageManager.initialize()

    if (!storageStatus.available) {
      showStorageWarning()
    }

    this.historyManager.setOnUpdateCallback(() => this.updateHistoryUI())
    await this.historyManager.initialize()

    updateStorageStatusUI(storageStatus)
  }

  private render() {
    const app = document.querySelector<HTMLDivElement>('#app')!
    app.innerHTML = getMainTemplate()
  }

  private setupEventListeners() {
    const startButton = document.getElementById('start-scan')!
    const stopButton = document.getElementById('stop-scan')!
    const copyButton = document.getElementById('copy-result')!
    const privacyToggle = document.getElementById('privacy-toggle')!

    // デスクトップ用履歴ボタン
    const historyToggle = document.getElementById('history-toggle')!
    const clearHistory = document.getElementById('clear-history')!
    const exportHistory = document.getElementById('export-history')!

    // モバイル用履歴ボタン
    const historyToggleMobile = document.getElementById('history-toggle-mobile')!
    const clearHistoryMobile = document.getElementById('clear-history-mobile')!
    const exportHistoryMobile = document.getElementById('export-history-mobile')!

    startButton.addEventListener('click', () => this.startScanning())
    stopButton.addEventListener('click', () => this.stopScanning())
    copyButton.addEventListener('click', () => this.copyResult())
    privacyToggle.addEventListener('click', () => toggleElement('privacy-content', 'privacy-arrow'))

    // デスクトップ用履歴イベント
    historyToggle.addEventListener('click', () => toggleElement('history-content', 'history-arrow'))
    clearHistory.addEventListener('click', () => this.clearHistory())
    exportHistory.addEventListener('click', () => this.exportHistory())

    // モバイル用履歴イベント
    historyToggleMobile.addEventListener('click', () => toggleElement('history-content-mobile', 'history-arrow-mobile'))
    clearHistoryMobile.addEventListener('click', () => this.clearHistory())
    exportHistoryMobile.addEventListener('click', () => this.exportHistory())

    // PWAインストールボタン
    const installButton = document.getElementById('install-button')
    if (installButton) {
      installButton.addEventListener('click', () => this.installPWA())
    }

    // ズームコントロール
    const zoomInButton = document.getElementById('zoom-in')
    const zoomOutButton = document.getElementById('zoom-out')
    if (zoomInButton && zoomOutButton) {
      zoomInButton.addEventListener('click', () => this.zoomIn())
      zoomOutButton.addEventListener('click', () => this.zoomOut())
    }
  }

  private async startScanning() {
    try {
      this.clearCurrentResult()

      this.videoElement = document.getElementById('qr-video') as HTMLVideoElement

      this.scanner = new QrScanner(
        this.videoElement,
        (result) => this.onScanSuccess(result.data),
        {
          returnDetailedScanResult: true,
          highlightScanRegion: true,
          highlightCodeOutline: true,
          maxScansPerSecond: 5,
          preferredCamera: 'environment',
          calculateScanRegion: (video) => {
            const smallerDimension = Math.min(video.videoWidth, video.videoHeight)
            const scanRegionSize = Math.round(0.9 * smallerDimension)
            return {
              x: Math.round((video.videoWidth - scanRegionSize) / 2),
              y: Math.round((video.videoHeight - scanRegionSize) / 2),
              width: scanRegionSize,
              height: scanRegionSize,
            }
          }
        }
      )

      this.isScanning = true
      this.updateScanningUI()

      await this.scanner.start()

      this.visualZoom = 1
      this.hideError()

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error)
      if (errorMessage.includes('Camera not found') || errorMessage.includes('getUserMedia')) {
        this.showError('カメラが見つかりません。デバイスにカメラが接続されているか確認してください。')
      } else if (errorMessage.includes('Permission denied') || errorMessage.includes('NotAllowedError')) {
        this.showError('カメラの使用が許可されていません。ブラウザの設定でカメラアクセスを許可してください。')
      } else {
        this.showError('カメラの起動に失敗しました。ページを再読み込みして再度お試しください。')
      }
      console.error('スキャン開始エラー:', error)
    }
  }

  private stopScanning() {
    if (this.scanner) {
      this.scanner.stop()
      this.scanner.destroy()
      this.scanner = null
    }
    this.visualZoom = 1
    this.isScanning = false
    this.updateScanningUI()
  }

  private async onScanSuccess(result: string) {
    const resultElement = document.getElementById('result-text')!
    const qrType = this.historyManager.findItem(result)?.type || this.detectQRType(result)

    resultElement.innerHTML = ''

    if (qrType === 'URL' && isValidHttpUrl(result)) {
      const link = document.createElement('a')
      link.href = result
      link.target = '_blank'
      link.rel = 'noopener noreferrer'
      link.className = 'text-blue-600 hover:text-blue-800 underline'
      link.textContent = result
      resultElement.appendChild(link)
    } else {
      resultElement.textContent = result
    }

    document.getElementById('result-container')!.classList.remove('hidden')
    this.hideError()

    const added = await this.historyManager.addItem(result)
    if (added) {
      showNotification('履歴に自動保存されました', 'success', 3000)
    }
  }

  private detectQRType(data: string): string {
    if (data.startsWith('http://') || data.startsWith('https://')) return 'URL'
    if (data.startsWith('mailto:')) return 'Email'
    if (data.startsWith('tel:')) return 'Phone'
    if (data.startsWith('wifi:')) return 'WiFi'
    if (data.includes('@') && data.includes('.')) return 'Email'
    return 'Text'
  }

  private async copyResult() {
    const resultElement = document.getElementById('result-text')!
    const resultText = resultElement.textContent || resultElement.innerText
    if (resultText) {
      try {
        await navigator.clipboard.writeText(resultText)
        const button = document.getElementById('copy-result')!
        const originalText = button.textContent
        button.textContent = 'コピー完了!'
        setTimeout(() => {
          button.textContent = originalText
        }, 2000)
      } catch (error) {
        console.error('コピーエラー:', error)
      }
    }
  }

  private updateScanningUI() {
    const startButton = document.getElementById('start-scan')!
    const stopButton = document.getElementById('stop-scan')!
    const videoContainer = document.getElementById('video-container')!
    const placeholder = document.getElementById('camera-placeholder')!
    const zoomControls = document.getElementById('zoom-controls')!

    if (this.isScanning) {
      startButton.classList.add('hidden')
      stopButton.classList.remove('hidden')
      videoContainer.classList.remove('hidden')
      placeholder.classList.add('hidden')
      zoomControls.classList.remove('hidden')
      this.updateZoomLevel()
      this.setupTouchEvents()
    } else {
      startButton.classList.remove('hidden')
      stopButton.classList.add('hidden')
      videoContainer.classList.add('hidden')
      placeholder.classList.remove('hidden')
      zoomControls.classList.add('hidden')
    }
  }

  private showError(message: string) {
    document.getElementById('error-text')!.textContent = message
    document.getElementById('error-container')!.classList.remove('hidden')
  }

  private hideError() {
    document.getElementById('error-container')!.classList.add('hidden')
  }

  private clearCurrentResult() {
    const resultContainer = document.getElementById('result-container')
    const resultText = document.getElementById('result-text')

    if (resultContainer) resultContainer.classList.add('hidden')
    if (resultText) resultText.textContent = ''
  }

  private updateHistoryUI() {
    const history = this.historyManager.getHistory()
    updateHistoryCount(history.length)
    renderHistoryItems(
      history,
      (type) => this.historyManager.getTypeIcon(type),
      (id) => this.copyHistoryItem(id),
      (id) => this.deleteHistoryItem(id)
    )
  }

  private async copyHistoryItem(id: string) {
    const item = this.historyManager.findItem(id)
    if (!item) return

    try {
      await navigator.clipboard.writeText(item.data)
      showNotification('コピーしました', 'success', 2000)
    } catch (error) {
      console.error('Copy failed:', error)
      showNotification('コピーに失敗しました', 'error', 2000)
    }
  }

  private async deleteHistoryItem(id: string) {
    await this.historyManager.deleteItem(id)
  }

  private async clearHistory() {
    if (confirm('すべての履歴を削除しますか？この操作は取り消せません。')) {
      try {
        await this.historyManager.clear()
        showNotification('履歴をクリアしました', 'success', 2000)
      } catch (error) {
        console.error('Failed to clear history:', error)
        showNotification('履歴のクリアに失敗しました', 'error', 3000)
      }
    }
  }

  private exportHistory() {
    const history = this.historyManager.getHistory()
    if (history.length === 0) {
      alert('履歴がありません')
      return
    }

    const csvContent = this.historyManager.exportToCSV()
    const filename = `qr-scan-history-${new Date().toISOString().split('T')[0]}.csv`
    downloadCSV(csvContent, filename)
  }

  // PWA関連メソッド
  private setupPWA() {
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault()
      this.deferredPrompt = e
      this.showInstallPrompt()
    })

    window.addEventListener('appinstalled', () => {
      this.hideInstallPrompt()
      console.log('PWA was installed')
    })

    if (window.matchMedia('(display-mode: standalone)').matches) {
      this.hideInstallPrompt()
    }
  }

  private showInstallPrompt() {
    const installPrompt = document.getElementById('pwa-install')
    if (installPrompt) {
      installPrompt.classList.remove('hidden')
    }
  }

  private hideInstallPrompt() {
    const installPrompt = document.getElementById('pwa-install')
    if (installPrompt) {
      installPrompt.classList.add('hidden')
    }
  }

  private async installPWA() {
    if (!this.deferredPrompt) return

    this.deferredPrompt.prompt()
    const choiceResult = await this.deferredPrompt.userChoice

    if (choiceResult.outcome === 'accepted') {
      console.log('User accepted the install prompt')
    } else {
      console.log('User dismissed the install prompt')
    }

    this.deferredPrompt = null
    this.hideInstallPrompt()
  }

  // ズーム機能
  private zoomIn() {
    if (this.visualZoom < 3) {
      this.visualZoom += 0.5
      this.applyVisualZoom()
    }
  }

  private zoomOut() {
    if (this.visualZoom > 1) {
      this.visualZoom -= 0.5
      this.applyVisualZoom()
    }
  }

  private applyVisualZoom() {
    const videoElement = document.getElementById('qr-video') as HTMLVideoElement
    if (videoElement) {
      videoElement.style.transform = `scale(${this.visualZoom})`
    }
    this.updateZoomLevel()
  }

  private updateZoomLevel() {
    const zoomLevelElement = document.getElementById('zoom-level')
    if (zoomLevelElement) {
      zoomLevelElement.textContent = `${this.visualZoom.toFixed(1)}x`
    }
  }

  // タッチイベント（ピンチズーム）
  private setupTouchEvents() {
    const videoContainer = document.getElementById('video-container')
    if (!videoContainer) return

    let initialDistance = 0
    let initialZoom = this.visualZoom

    const getTouchDistance = (touches: TouchList) => {
      if (touches.length < 2) return 0
      const touch1 = touches[0]
      const touch2 = touches[1]
      return Math.sqrt(
        Math.pow(touch2.clientX - touch1.clientX, 2) +
        Math.pow(touch2.clientY - touch1.clientY, 2)
      )
    }

    videoContainer.addEventListener('touchstart', (e) => {
      if (e.touches.length === 2) {
        e.preventDefault()
        initialDistance = getTouchDistance(e.touches)
        initialZoom = this.visualZoom
      }
    })

    videoContainer.addEventListener('touchmove', (e) => {
      if (e.touches.length === 2) {
        e.preventDefault()
        const currentDistance = getTouchDistance(e.touches)
        if (initialDistance > 0) {
          const scale = currentDistance / initialDistance
          let newZoom = initialZoom * scale

          // ズーム範囲を制限
          newZoom = Math.max(1, Math.min(3, newZoom))

          this.visualZoom = Math.round(newZoom * 2) / 2 // 0.5刻みに丸める
          this.applyVisualZoom()
        }
      }
    })

    videoContainer.addEventListener('touchend', (e) => {
      if (e.touches.length < 2) {
        initialDistance = 0
      }
    })
  }
}

// グローバルアクセス用
declare global {
  interface Window {
    qrApp: QRScannerApp
  }
}

const app = new QRScannerApp()
window.qrApp = app
