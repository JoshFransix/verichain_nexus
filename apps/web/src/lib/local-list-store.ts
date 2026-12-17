import { useSyncExternalStore } from 'react'

export interface LocalListStore<T> {
  read(): T[]
  write(items: T[]): void
  useItems(): T[]
}

export function createLocalListStore<T>(key: string, isFresh: (item: T) => boolean): LocalListStore<T> {
  const changeEvent = `${key}:change`
  const empty: T[] = []
  let cachedRaw: string | null = null
  let cachedItems: T[] = empty

  function read(): T[] {
    const raw = localStorage.getItem(key)
    if (raw === cachedRaw) return cachedItems
    cachedRaw = raw
    try {
      const parsed: T[] = raw ? JSON.parse(raw) : []
      cachedItems = parsed.filter(isFresh)
    } catch {
      cachedItems = empty
    }
    return cachedItems
  }

  function write(items: T[]) {
    if (items.length === 0) localStorage.removeItem(key)
    else localStorage.setItem(key, JSON.stringify(items))
    window.dispatchEvent(new Event(changeEvent))
  }

  function subscribe(onChange: () => void) {
    const onStorage = (event: StorageEvent) => {
      if (event.key === key) onChange()
    }
    window.addEventListener(changeEvent, onChange)
    window.addEventListener('storage', onStorage)
    return () => {
      window.removeEventListener(changeEvent, onChange)
      window.removeEventListener('storage', onStorage)
    }
  }

  return {
    read,
    write,
    useItems: () => useSyncExternalStore(subscribe, read, () => empty),
  }
}
