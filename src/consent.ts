// Cookie consent state and Google Consent Mode v2 helpers (GDPR opt-in, no ad tracking).
import { ref } from 'vue'

export type ConsentChoice = 'granted' | 'denied'
export type ConsentListener = (choice: ConsentChoice | null) => void

export const CONSENT_STORAGE_KEY = 'pico-cookie-consent'

interface GtagWindow extends Window {
  dataLayer?: unknown[]
  gtag?: (...args: unknown[]) => void
}

function readStoredConsent(): ConsentChoice | null {
  try {
    const raw = globalThis.localStorage?.getItem(CONSENT_STORAGE_KEY)
    return raw === 'granted' || raw === 'denied' ? raw : null
  } catch {
    return null
  }
}

function writeStoredConsent(choice: ConsentChoice | null): void {
  try {
    if (choice === null) globalThis.localStorage?.removeItem(CONSENT_STORAGE_KEY)
    else globalThis.localStorage?.setItem(CONSENT_STORAGE_KEY, choice)
  } catch {
    // Ignore storage errors in restricted contexts (e.g. private browsing).
  }
}

function callGtagConsent(action: 'default' | 'update', analyticsStorage: ConsentChoice): void {
  const win = globalThis.window as GtagWindow | undefined
  if (!win) return
  win.dataLayer = win.dataLayer ?? []
  if (typeof win.gtag !== 'function') {
    win.gtag = function gtag() {
      // gtag.js ignores plain Array entries in dataLayer; it requires Arguments objects.
      // eslint-disable-next-line prefer-rest-params
      win.dataLayer?.push(arguments)
    }
  }
  win.gtag('consent', action, {
    analytics_storage: analyticsStorage,
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
  })
}

export const cookieConsent = ref<ConsentChoice | null>(readStoredConsent())

const listeners = new Set<ConsentListener>()

/** Initialize Google Consent Mode v2 defaults before loading any analytics SDK. */
export function initGoogleConsentDefault(): ConsentChoice {
  const current = readStoredConsent()
  cookieConsent.value = current
  const effective: ConsentChoice = current ?? 'denied'
  callGtagConsent('default', effective)
  return effective
}

/** Persist user consent choice and update Google Consent Mode v2. */
export function setCookieConsent(choice: ConsentChoice): void {
  writeStoredConsent(choice)
  cookieConsent.value = choice
  callGtagConsent('update', choice)
  for (const listener of listeners) listener(choice)
}

/** Clear stored consent so the banner can be shown again (e.g. from footer settings). */
export function resetCookieConsent(): void {
  writeStoredConsent(null)
  cookieConsent.value = null
  callGtagConsent('update', 'denied')
  for (const listener of listeners) listener(null)
}

/** Return true only when the user explicitly granted analytics consent. */
export function hasAnalyticsConsent(): boolean {
  return cookieConsent.value === 'granted'
}

/** Subscribe to consent changes; returns an unsubscribe callback. */
export function onConsentChange(listener: ConsentListener): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}
