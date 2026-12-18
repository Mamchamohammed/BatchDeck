import type { BatchApi } from '../shared/batch'

declare global {
  interface Window {
    batch: BatchApi
  }
}
