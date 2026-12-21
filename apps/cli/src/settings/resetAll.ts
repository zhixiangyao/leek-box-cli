import { useSettingsStore } from '../stores/useSettingsStore.ts'
import { useStockListStore } from '../stores/useStockListStore.ts'
import { useStockRemoveStore } from '../stores/useStockRemoveStore.ts'
import { resetSettingsFile } from './file.ts'

export async function resetAll(): Promise<void> {
  await resetSettingsFile()
  useSettingsStore.getState().resetSettings()
  await Promise.all([useStockListStore.getState().refreshQuotes(), useStockRemoveStore.getState().loadEntries()])
}
