import type { SignKind } from '../api/types'
import type { SignLang } from '../store/signLang'
import { aslSignService } from './aslSession'
import { bisindoSignService } from './bisindoSession'

export interface SignProgress {
  matched: string[]
  expected: string | null
  complete: boolean
  target: string
  feedback?: 'ready' | 'no_hand' | 'uncertain' | 'different_sign' | 'hold' | 'accepted' | 'release_hand' | 'complete' | 'model_unavailable'
  luma?: number
  needsSecondHand?: boolean
  hands?: { x: number; y: number }[][]
  frameWidth?: number
  frameHeight?: number
  candidates?: { label: string; score: number }[]
  timingsMs?: { landmarks: number; classification: number }
}

export interface SignSession {
  state(): SignProgress
  sendFrame(imageDataUrl: string): Promise<SignProgress>
  stop(): void
}

function inferApiBase(): string {
  const env = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '')
  if (env) return env
  const host = window.location.hostname
  if (host.endsWith('.daytonaproxy01.net') && host.startsWith('5173-')) {
    return `https://5000-${host.slice(5)}`
  }
  return ''
}

const API_BASE = inferApiBase()

function token() {
  return localStorage.getItem('sc.token') || ''
}

export async function signRequest<T>(method: string, path: string, body?: unknown, signal?: AbortSignal): Promise<T> {
  const url = `${API_BASE}${path}`
  const headers: Record<string, string> = {
    Authorization: `Bearer ${token()}`,
    'Content-Type': 'application/json',
    // Skip ngrok's free-tier browser-warning interstitial, which is returned
    // without CORS headers and otherwise surfaces as a "CORS error" in the browser.
    'ngrok-skip-browser-warning': 'true',
  }
  const res = await fetch(url, {
    method,
    headers,
    signal,
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    throw { status: res.status, error: data.error || 'unknown' }
  }
  return data as T
}

// Both sign languages are recognized in the browser; signing frames never leave the device.
export const signService = {
  start: (target: string, kind: SignKind, lang: SignLang): Promise<SignSession> =>
    (lang === 'asl' ? aslSignService : bisindoSignService).start(target, kind),
}
