import { useSettingsStore } from '../stores/useSettingsStore.ts'
import { useStockListStore } from '../stores/useStockListStore.ts'
import { resetSettingsFile } from './file.ts'

export async function resetAll(): Promise<void> {
  await resetSettingsFile()
  useSettingsStore.getState().resetSettings()
  await useStockListStore.getState().refreshQuotes()
}
