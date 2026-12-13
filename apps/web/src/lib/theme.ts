'use client'

import { useSyncExternalStore } from 'react'
import { THEME_STORAGE_KEY } from './theme-script'

export type Theme = 'light' | 'dark'

const listeners = new Set<() => void>()

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

const readTheme = (): Theme => (document.documentElement.classList.contains('dark') ? 'dark' : 'light')

export function useTheme(): Theme | null {
  return useSyncExternalStore(subscribe, readTheme, () => null)
}

export function setTheme(theme: Theme) {
  document.documentElement.classList.toggle('dark', theme === 'dark')
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme)
  } catch {}
  listeners.forEach((listener) => listener())
}
