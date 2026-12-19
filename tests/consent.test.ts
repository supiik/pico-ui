import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  CONSENT_STORAGE_KEY,
  cookieConsent,
  hasAnalyticsConsent,
  initGoogleConsentDefault,
  onConsentChange,
  resetCookieConsent,
  setCookieConsent,
} from '../src/consent.ts'

describe('cookie consent', () => {
  const storage = new Map<string, string>()

  beforeEach(() => {
    storage.clear()
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => storage.get(k) ?? null,
      setItem: (k: string, v: string) => void storage.set(k, v),
      removeItem: (k: string) => void storage.delete(k),
    })
    const dataLayer: unknown[] = []
    const gtag = vi.fn((...args: unknown[]) => dataLayer.push(args))
    vi.stubGlobal('window', { dataLayer, gtag })
    cookieConsent.value = null
  })

  it('defaults to denied in Consent Mode v2 when unset', () => {
    const effective = initGoogleConsentDefault()
    expect(effective).toBe('denied')
    expect(cookieConsent.value).toBeNull()
    expect(hasAnalyticsConsent()).toBe(false)

    const win = globalThis.window as unknown as { gtag: ReturnType<typeof vi.fn> }
    expect(win.gtag).toHaveBeenCalledWith('consent', 'default', {
      analytics_storage: 'denied',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
    })
  })

  it('persists granted/denied choices and notifies listeners', () => {
    const listener = vi.fn()
    const off = onConsentChange(listener)

    setCookieConsent('granted')
    expect(storage.get(CONSENT_STORAGE_KEY)).toBe('granted')
    expect(hasAnalyticsConsent()).toBe(true)
    expect(listener).toHaveBeenCalledWith('granted')

    setCookieConsent('denied')
    expect(storage.get(CONSENT_STORAGE_KEY)).toBe('denied')
    expect(hasAnalyticsConsent()).toBe(false)
    expect(listener).toHaveBeenCalledWith('denied')

    resetCookieConsent()
    expect(storage.has(CONSENT_STORAGE_KEY)).toBe(false)
    expect(cookieConsent.value).toBeNull()
    expect(listener).toHaveBeenCalledWith(null)
    off()
  })

  it('pushes Arguments objects (not plain Arrays) into window.dataLayer for gtag.js', () => {
    const win: { dataLayer?: unknown[]; gtag?: unknown } = {}
    vi.stubGlobal('window', win)

    initGoogleConsentDefault()
    expect(typeof win.gtag).toBe('function')
    expect(Array.isArray(win.dataLayer)).toBe(true)
    expect(win.dataLayer?.length).toBeGreaterThan(0)
    expect(Array.isArray(win.dataLayer?.[0])).toBe(false)
    expect(Object.prototype.toString.call(win.dataLayer?.[0])).toBe('[object Arguments]')
  })
})
