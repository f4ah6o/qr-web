export interface ScanHistoryItem {
  id: string
  data: string
  timestamp: number
  type: string
}

export type StorageType = 'opfs' | 'localStorage' | 'none'

export interface StorageStatus {
  type: StorageType
  available: boolean
  error?: string
}
