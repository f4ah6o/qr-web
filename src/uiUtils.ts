import type { ScanHistoryItem, StorageStatus } from './types'

export function isValidHttpUrl(str: string): boolean {
  try {
    const url = new URL(str)
    return url.protocol === 'http:' || url.protocol === 'https:'
  } catch (_) {
    return false
  }
}

export function toggleElement(elementId: string, arrowId: string): void {
  const content = document.getElementById(elementId)
  const arrow = document.getElementById(arrowId)

  if (!content || !arrow) return

  const isHidden = content.classList.contains('hidden')

  if (isHidden) {
    content.classList.remove('hidden')
    arrow.classList.add('rotate-180')
  } else {
    content.classList.add('hidden')
    arrow.classList.remove('rotate-180')
  }
}

export function showNotification(
  message: string,
  type: 'success' | 'error' | 'warning' | 'info' = 'success',
  duration: number = 5000
): void {
  const colors = {
    success: { bg: 'bg-green-50', border: 'border-green-200', text: 'text-green-800', icon: 'text-green-400' },
    error: { bg: 'bg-red-50', border: 'border-red-200', text: 'text-red-800', icon: 'text-red-400' },
    warning: { bg: 'bg-yellow-50', border: 'border-yellow-200', text: 'text-yellow-800', icon: 'text-yellow-400' },
    info: { bg: 'bg-blue-50', border: 'border-blue-200', text: 'text-blue-800', icon: 'text-blue-400' }
  }

  const color = colors[type]

  const notification = document.createElement('div')
  notification.className = `fixed bottom-4 right-4 ${color.bg} border ${color.border} rounded-lg p-3 shadow-lg z-50 max-w-sm`
  notification.innerHTML = `
    <div class="flex items-start">
      <svg class="w-5 h-5 ${color.icon} mt-0.5 mr-3 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
        <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clip-rule="evenodd"></path>
      </svg>
      <div>
        <p class="text-sm ${color.text} font-medium">${message}</p>
      </div>
    </div>
  `

  document.body.appendChild(notification)

  setTimeout(() => {
    if (notification.parentNode) {
      notification.parentNode.removeChild(notification)
    }
  }, duration)
}

export function showStorageWarning(): void {
  const warningElement = document.createElement('div')
  warningElement.className = 'fixed top-4 left-1/2 transform -translate-x-1/2 bg-yellow-50 border border-yellow-200 rounded-lg p-3 shadow-lg z-50'
  warningElement.innerHTML = `
    <div class="flex items-center">
      <svg class="w-5 h-5 text-yellow-400 mr-3" fill="currentColor" viewBox="0 0 20 20">
        <path fill-rule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clip-rule="evenodd"></path>
      </svg>
      <div>
        <p class="text-sm text-yellow-800 font-medium">履歴機能が制限されています</p>
        <p class="text-xs text-yellow-600">ブラウザがファイルストレージをサポートしていません</p>
      </div>
    </div>
  `

  document.body.appendChild(warningElement)

  setTimeout(() => {
    if (warningElement.parentNode) {
      warningElement.parentNode.removeChild(warningElement)
    }
  }, 10000)
}

export function updateStorageStatusUI(storageStatus: StorageStatus): void {
  const statusElement = document.getElementById('storage-status')
  const statusElementMobile = document.getElementById('storage-status-mobile')

  let statusText = ''
  let statusClass = 'text-gray-500'

  if (storageStatus.available) {
    if (storageStatus.type === 'opfs') {
      statusText = 'ストレージ: OPFS (高性能)'
      statusClass = 'text-green-600'
    } else if (storageStatus.type === 'localStorage') {
      statusText = 'ストレージ: localStorage (互換性)'
      statusClass = 'text-blue-600'
    }
  } else {
    statusText = 'ストレージ: 利用不可'
    statusClass = 'text-red-600'
  }

  if (statusElement) {
    statusElement.textContent = statusText
    statusElement.className = `text-xs ${statusClass}`
  }

  if (statusElementMobile) {
    statusElementMobile.textContent = statusText
    statusElementMobile.className = `text-xs ${statusClass}`
  }
}

export function updateHistoryCount(count: number): void {
  const historyCount = document.getElementById('history-count')
  const historyCountMobile = document.getElementById('history-count-mobile')

  const countText = count.toString()

  if (historyCount) {
    historyCount.textContent = countText
  }

  if (historyCountMobile) {
    historyCountMobile.textContent = countText
  }
}

export function renderHistoryItems(
  history: ScanHistoryItem[],
  getTypeIcon: (type: string) => string,
  onCopy: (id: string) => void,
  onDelete: (id: string) => void
): void {
  const historyList = document.getElementById('history-list')
  const historyListMobile = document.getElementById('history-list-mobile')

  const generateHistoryElements = (container: HTMLElement) => {
    container.innerHTML = ''

    if (history.length === 0) {
      const emptyMessage = document.createElement('p')
      emptyMessage.className = 'text-sm text-gray-500 text-center py-4'
      emptyMessage.textContent = '履歴はありません'
      container.appendChild(emptyMessage)
      return
    }

    history.forEach(item => {
      const date = new Date(item.timestamp).toLocaleDateString('ja-JP', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      })

      const typeIcon = getTypeIcon(item.type)
      const preview = item.data.length > 50 ? item.data.substring(0, 50) + '...' : item.data
      const isUrl = item.type === 'URL' && isValidHttpUrl(item.data)

      // 履歴アイテムコンテナ作成
      const itemDiv = document.createElement('div')
      itemDiv.className = 'flex items-start p-3 bg-gray-50 rounded border hover:bg-gray-100 transition-colors cursor-pointer'
      itemDiv.addEventListener('click', () => onCopy(item.id))

      // アイコン
      const iconSpan = document.createElement('span')
      iconSpan.className = 'text-lg mr-3 flex-shrink-0'
      iconSpan.textContent = typeIcon

      // コンテンツエリア
      const contentDiv = document.createElement('div')
      contentDiv.className = 'flex-1 min-w-0'

      // 日付とタイプ
      const dateP = document.createElement('p')
      dateP.className = 'text-xs text-gray-500 mb-1'
      dateP.textContent = `${date} • ${item.type}`

      // データ表示
      if (isUrl) {
        const link = document.createElement('a')
        link.href = item.data
        link.target = '_blank'
        link.rel = 'noopener noreferrer'
        link.className = 'text-sm text-blue-600 hover:text-blue-800 underline break-all font-mono'
        link.textContent = preview
        link.addEventListener('click', (e) => e.stopPropagation())
        contentDiv.appendChild(dateP)
        contentDiv.appendChild(link)
      } else {
        const dataP = document.createElement('p')
        dataP.className = 'text-sm text-gray-700 break-all font-mono'
        dataP.textContent = preview
        contentDiv.appendChild(dateP)
        contentDiv.appendChild(dataP)
      }

      // 削除ボタン
      const deleteButton = document.createElement('button')
      deleteButton.className = 'ml-3 text-gray-400 hover:text-red-600 flex-shrink-0'
      deleteButton.textContent = '🗑️'
      deleteButton.addEventListener('click', (e) => {
        e.stopPropagation()
        onDelete(item.id)
      })

      // 要素を組み立て
      itemDiv.appendChild(iconSpan)
      itemDiv.appendChild(contentDiv)
      itemDiv.appendChild(deleteButton)
      container.appendChild(itemDiv)
    })
  }

  if (historyList) {
    generateHistoryElements(historyList)
  }

  if (historyListMobile) {
    generateHistoryElements(historyListMobile)
  }
}

export function downloadCSV(csvContent: string, filename: string): void {
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = filename
  link.click()
  URL.revokeObjectURL(link.href)
}
