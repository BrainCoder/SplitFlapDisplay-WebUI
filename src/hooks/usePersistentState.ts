import { useEffect, useState } from 'react'

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key)
    return raw !== null ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

/**
 * React state mirrored to localStorage: it survives reloads and stays in
 * sync across every open tab of the app on the same origin. The `storage`
 * event only fires in *other* tabs than the one that wrote the value, so
 * there's no local echo loop to guard against.
 */
export function usePersistentState<T>(key: string, initial: T | (() => T)) {
  const [state, setState] = useState<T>(() =>
    readStorage(key, typeof initial === 'function' ? (initial as () => T)() : initial),
  )

  useEffect(() => {
    try {
      window.localStorage.setItem(key, JSON.stringify(state))
    } catch {
      // storage full or unavailable (e.g. private browsing) — state stays in-memory only
    }
  }, [key, state])

  useEffect(() => {
    function onStorage(e: StorageEvent) {
      if (e.key !== key || e.storageArea !== window.localStorage || e.newValue === null) return
      try {
        setState(JSON.parse(e.newValue) as T)
      } catch {
        // ignore malformed payload from another tab/app version
      }
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [key])

  return [state, setState] as const
}