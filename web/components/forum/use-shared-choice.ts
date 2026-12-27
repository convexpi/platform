'use client'

import { useState, useSyncExternalStore } from 'react'

function subscribe(refresh: () => void) {
  window.addEventListener('popstate', refresh)
  return () => window.removeEventListener('popstate', refresh)
}

// Read only known choices on the client so static studies still build without a request.
export function useSharedChoice<T extends string | number | boolean>(key: string, fallback: T, choices: readonly T[]) {
  const query = useSyncExternalStore(subscribe, () => window.location.search, () => '')
  const [edit, setEdit] = useState<{ query: string; value: T }>()
  const input = new URLSearchParams(query).get(key)
  const initial = choices.find(value => String(value) === input) ?? fallback
  return [edit?.query === query ? edit.value : initial, (value: T) => setEdit({query,value})] as const
}
