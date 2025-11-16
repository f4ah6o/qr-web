export function getMainTemplate(): string {
  return `
    <div class="h-screen bg-gray-100 flex flex-col lg:flex-row items-center lg:items-start lg:justify-center p-2 sm:p-4 overflow-y-auto">
      <div class="max-w-md lg:max-w-6xl w-full lg:flex lg:gap-6">
        <!-- 左カラム: スキャン機能 -->
        <div class="lg:w-1/2 bg-white rounded-lg shadow-lg p-6">
        <h1 class="text-2xl font-bold text-gray-800 text-center mb-4">QRコードスキャナー</h1>
        <p class="text-sm text-gray-600 text-center mb-6">カメラでQRコードをかざしてください</p>

        <div class="mb-4">
          <!-- ビデオコンテナ（クロップ用） -->
          <div id="video-container" class="w-full h-64 landscape:h-40 bg-gray-200 rounded-lg overflow-hidden relative hidden">
            <video id="qr-video" class="w-full h-full object-cover transform-gpu transition-transform duration-200"></video>
          </div>
          <!-- ズームコントロール -->
          <div id="zoom-controls" class="mt-2 hidden">
            <div class="flex items-center justify-center space-x-4">
              <button id="zoom-out" class="bg-gray-500 hover:bg-gray-600 text-white px-3 py-1 rounded text-sm">
                🔍➖
              </button>
              <span id="zoom-level" class="text-sm text-gray-600 min-w-[60px] text-center">1.0x</span>
              <button id="zoom-in" class="bg-gray-500 hover:bg-gray-600 text-white px-3 py-1 rounded text-sm">
                🔍➕
              </button>
            </div>
            <div class="text-center mt-1">
              <span class="text-xs text-gray-500">画面拡大（ピンチで調整可能）</span>
            </div>
          </div>
          <div id="camera-placeholder" class="w-full h-64 landscape:h-40 bg-gradient-to-br from-blue-50 to-indigo-100 rounded-lg flex items-center justify-center border-2 border-dashed border-blue-300">
            <div class="text-center">
              <svg class="mx-auto h-8 w-8 sm:h-12 sm:w-12 text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
              <p class="mt-2 text-sm text-blue-600 font-medium">カメラを起動</p>
              <p class="text-xs text-gray-500">下のボタンをタップ</p>
            </div>
          </div>
        </div>

        <div class="space-y-3">
          <button id="start-scan" class="w-full bg-blue-500 hover:bg-blue-600 text-white font-semibold py-3 px-4 rounded-lg transition duration-200 shadow-md">
            📷 カメラを起動してスキャン
          </button>

          <button id="stop-scan" class="w-full bg-red-500 hover:bg-red-600 text-white font-semibold py-3 px-4 rounded-lg transition duration-200 shadow-md hidden">
            ⏹️ スキャンを停止
          </button>
        </div>

        <div id="result-container" class="mt-6 hidden">
          <h3 class="text-lg font-semibold text-gray-800 mb-2">スキャン結果:</h3>
          <div class="bg-green-50 border border-green-200 p-4 rounded-lg">
            <div class="flex items-start">
              <svg class="w-5 h-5 text-green-500 mt-0.5 mr-3 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clip-rule="evenodd"></path>
              </svg>
              <div class="flex-1">
                <p id="result-text" class="text-sm text-gray-700 break-all font-mono bg-white p-2 rounded border"></p>
                <div class="mt-2">
                  <button id="copy-result" class="bg-green-500 hover:bg-green-600 text-white text-sm py-1 px-3 rounded transition duration-200">
                    📋 コピー
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- モバイル・タブレット縦用の履歴 (lg以上では非表示) -->
        <div id="history-container" class="mt-6 lg:hidden">
          <div class="bg-white rounded-lg shadow">
            <button id="history-toggle-mobile" class="w-full p-4 text-left flex items-center justify-between hover:bg-gray-50 transition-colors">
              <div class="flex items-center">
                <svg class="w-5 h-5 text-purple-500 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                </svg>
                <span class="font-semibold text-gray-800">スキャン履歴</span>
                <span id="history-count-mobile" class="ml-2 text-xs bg-purple-100 text-purple-600 px-2 py-1 rounded-full">0</span>
              </div>
              <svg id="history-arrow-mobile" class="w-5 h-5 text-gray-400 transition-transform transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"></path>
              </svg>
            </button>
            <div id="history-content-mobile" class="hidden">
              <div class="px-4 pb-4">
                <div id="history-list-mobile" class="space-y-2 max-h-80 overflow-y-auto">
                  <!-- 履歴アイテムがここに表示される -->
                </div>
                <div class="mt-3 pt-3 border-t border-gray-200">
                  <div class="flex gap-2 mb-2">
                    <button id="clear-history-mobile" class="text-sm text-red-600 hover:text-red-800 font-medium">
                      🗑️ 履歴をクリア
                    </button>
                    <button id="export-history-mobile" class="text-sm text-blue-600 hover:text-blue-800 font-medium ml-auto">
                      📤 エクスポート
                    </button>
                  </div>
                  <div id="storage-status-mobile" class="text-xs text-gray-500">
                    ストレージ: 確認中...
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div id="error-container" class="mt-4 hidden">
          <div class="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
            <div class="flex items-start">
              <svg class="w-5 h-5 text-yellow-400 mt-0.5 mr-3 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                <path fill-rule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clip-rule="evenodd"></path>
              </svg>
              <div>
                <p id="error-text" class="text-sm text-yellow-800"></p>
                <p class="text-xs text-yellow-600 mt-1">HTTPSでアクセスし、ブラウザでカメラ使用を許可してください</p>
              </div>
            </div>
          </div>
        </div>
        </div>

        <!-- 右カラム: 履歴と情報 -->
        <div class="lg:w-1/2 mt-6 lg:mt-0 space-y-4">
          <!-- スキャン履歴 (デスクトップ専用・lg以下では非表示) -->
          <div class="hidden lg:block bg-white rounded-lg shadow-lg">
            <button id="history-toggle" class="w-full p-4 text-left flex items-center justify-between hover:bg-gray-50 transition-colors">
              <div class="flex items-center">
                <svg class="w-5 h-5 text-purple-500 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                </svg>
                <span class="font-semibold text-gray-800">スキャン履歴</span>
                <span id="history-count" class="ml-2 text-xs bg-purple-100 text-purple-600 px-2 py-1 rounded-full">0</span>
              </div>
              <svg id="history-arrow" class="w-5 h-5 text-gray-400 transition-transform transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"></path>
              </svg>
            </button>
            <div id="history-content" class="hidden">
              <div class="px-4 pb-4">
                <div id="history-list" class="space-y-2 max-h-80 lg:max-h-64 overflow-y-auto">
                  <!-- 履歴アイテムがここに表示される -->
                </div>
                <div class="mt-3 pt-3 border-t border-gray-200">
                  <div class="flex gap-2 mb-2">
                    <button id="clear-history" class="text-sm text-red-600 hover:text-red-800 font-medium">
                      🗑️ 履歴をクリア
                    </button>
                    <button id="export-history" class="text-sm text-blue-600 hover:text-blue-800 font-medium ml-auto">
                      📤 エクスポート
                    </button>
                  </div>
                  <div id="storage-status" class="text-xs text-gray-500">
                    ストレージ: 確認中...
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- PWAインストール -->
          <div id="pwa-install" class="bg-blue-50 border border-blue-200 rounded-lg p-4 hidden">
            <div class="flex items-start">
              <svg class="w-5 h-5 text-blue-500 mt-0.5 mr-3 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z"></path>
              </svg>
              <div class="flex-1">
                <h3 class="text-sm font-semibold text-blue-800 mb-2">アプリをインストール</h3>
                <p class="text-xs text-blue-700 mb-3">ホーム画面に追加してネイティブアプリのように使用できます</p>
                <button id="install-button" class="bg-blue-500 hover:bg-blue-600 text-white text-xs py-2 px-3 rounded transition duration-200">
                  📱 インストール
                </button>
              </div>
            </div>
          </div>

          <!-- 免責事項・プライバシー情報 -->
          <div class="space-y-4">
        <!-- 免責事項 -->
        <div class="bg-red-50 border border-red-200 rounded-lg p-4">
          <div class="flex items-start">
            <svg class="w-5 h-5 text-red-400 mt-0.5 mr-3 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
              <path fill-rule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clip-rule="evenodd"></path>
            </svg>
            <div>
              <h3 class="text-sm font-semibold text-red-800">免責事項</h3>
              <p class="text-xs text-red-700 mt-1">このアプリは<strong>現状有姿での提供</strong>であり、動作や精度について一切の保証はありません。利用は自己責任でお願いします。</p>
            </div>
          </div>
        </div>

        <!-- プライバシー情報（アコーディオン） -->
        <div class="bg-white rounded-lg shadow">
          <button id="privacy-toggle" class="w-full p-4 text-left flex items-center justify-between hover:bg-gray-50 transition-colors">
            <div class="flex items-center">
              <svg class="w-5 h-5 text-blue-500 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"></path>
              </svg>
              <span class="font-semibold text-gray-800">プライバシーと透明性</span>
            </div>
            <svg id="privacy-arrow" class="w-5 h-5 text-gray-400 transition-transform transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"></path>
            </svg>
          </button>
          <div id="privacy-content" class="hidden px-4 pb-4">
            <ul class="text-sm text-gray-600 space-y-2 mb-4">
              <li class="flex items-start">
                <span class="text-green-500 mr-2">✓</span>
                <span>すべての処理はブラウザ内で完結</span>
              </li>
              <li class="flex items-start">
                <span class="text-green-500 mr-2">✓</span>
                <span>データの外部送信は一切なし</span>
              </li>
              <li class="flex items-start">
                <span class="text-green-500 mr-2">✓</span>
                <span>カメラ映像はローカルでのみ処理</span>
              </li>
              <li class="flex items-start">
                <span class="text-green-500 mr-2">✓</span>
                <span>オープンソースで透明性を確保</span>
              </li>
            </ul>
            <a href="https://github.com/f4ah6o/qr-web" target="_blank" rel="noopener noreferrer" class="inline-flex items-center text-sm text-blue-600 hover:text-blue-800 font-medium">
              <svg class="w-4 h-4 mr-2" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z"/>
              </svg>
              ソースコードを確認
            </a>
          </div>
        </div>
        </div>
      </div>
    </div>
  `
}
