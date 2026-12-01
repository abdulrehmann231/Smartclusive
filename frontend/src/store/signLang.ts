import { useSyncExternalStore } from 'react'

export type SignLang = 'bisindo' | 'asl'

const KEY = 'sc.sign'
const listeners = new Set<() => void>()

function read(): SignLang {
  try { return localStorage.getItem(KEY) === 'asl' ? 'asl' : 'bisindo' } catch { return 'bisindo' }
}
let current: SignLang = read()

export function setSignLang(next: SignLang) {
  current = next
  try { localStorage.setItem(KEY, next) } catch { /* the choice just won't persist */ }
  listeners.forEach(l => l())
}

export function useSignLang(): SignLang {
  return useSyncExternalStore(l => { listeners.add(l); return () => { listeners.delete(l) } }, () => current)
}

/** Full English name, used in the tagline. */
export const SIGN_NAME: Record<SignLang, string> = {
  bisindo: 'Indonesian Sign Language (BISINDO)',
  asl: 'American Sign Language (ASL)',
}
