import { describe, expect, it } from 'vitest'
import { LOGIN_ERRORS, errorForStep, loginErrorKey, normalizeTotp, safeLogoUrl, safeQrDataUrl } from '../src/login.ts'
import { PICO_MESSAGES } from '../src/messages.ts'

describe('sign-in screen', () => {
  it('logo from the same site, an image data URI or https', () => {
    for (const ok of ['/brand/aquarium.svg', '/logo.svg?v=2', './logo.svg', '/logo.svg#mark',
      'data:image/svg+xml,%3csvg%3e%3c/svg%3e', 'data:image/png;base64,iVBORw0KGgo=']) {
      expect(safeLogoUrl(ok), ok).toBe(ok)
    }
    expect(safeLogoUrl('https://cdn.example.com/logo.png')).toBe('https://cdn.example.com/logo.png')
    for (const bad of ['javascript:alert(1)', 'data:text/html,<script>alert(1)</script>', 'http://example.com/logo.png',
      '//evil.example.com/logo.png', 'https://user:pw@example.com/logo.png', '/logo.svg" onerror="x', 'logo.png', '']) {
      expect(safeLogoUrl(bad), bad).toBeUndefined()
    }
    expect(safeLogoUrl(undefined)).toBeUndefined()
  })

  it('unknown errors become the generic one, never raw server text', () => {
    expect(loginErrorKey('invalidCredentials')).toBe('loginError_invalidCredentials')
    expect(loginErrorKey('EMAIL_NOT_FOUND')).toBe('loginError_unknown')
    expect(loginErrorKey(undefined)).toBe('loginError_unknown')
  })

  it('every error has a text in both languages', () => {
    for (const e of LOGIN_ERRORS) {
      expect(PICO_MESSAGES.sk[`loginError_${e}`]).toBeTruthy()
      expect(PICO_MESSAGES.en[`loginError_${e}`]).toBeTruthy()
    }
    expect(PICO_MESSAGES.sk.loginShowPassword).toBeTruthy()
    expect(PICO_MESSAGES.en.loginShowPassword).toBeTruthy()
    expect(PICO_MESSAGES.sk.loginHidePassword).toBeTruthy()
    expect(PICO_MESSAGES.en.loginHidePassword).toBeTruthy()
    for (const k of ['loginGoogle', 'loginOr', 'loginTotpEnrollTitle', 'loginTotpEnrollHelp', 'loginTotpEnrollSecret', 'loginTotpEnrollQrAlt', 'loginTotpEnrollSubmit'] as const) {
      expect(PICO_MESSAGES.sk[k]).toBeTruthy()
      expect(PICO_MESSAGES.en[k]).toBeTruthy()
    }
  })

  it('an error is shown only on the step it belongs to', () => {
    expect(errorForStep('credentials', 'invalidCredentials')).toBe('invalidCredentials')
    expect(errorForStep('reset', 'invalidCredentials')).toBeNull()
    expect(errorForStep('totp', 'invalidCredentials')).toBeNull()
    expect(errorForStep('totp', 'invalidCode')).toBe('invalidCode')
    expect(errorForStep('totpEnroll', 'invalidCode')).toBe('invalidCode')
    expect(errorForStep('totpEnroll', 'invalidCredentials')).toBeNull()
    expect(safeQrDataUrl('data:image/png;base64,iVBORw0KGgo=')).toBe('data:image/png;base64,iVBORw0KGgo=')
    expect(safeQrDataUrl('https://evil.example.com/qr.png')).toBeUndefined()
    expect(safeQrDataUrl('/qr.png')).toBeUndefined()
    expect(errorForStep('reset', 'network')).toBe('network')
    expect(errorForStep('resetSent', 'network')).toBeNull()
    expect(errorForStep('credentials', null)).toBeNull()
  })

  it('TOTP code: 6 digits, spaces removed', () => {
    expect(normalizeTotp('123 456')).toBe('123456')
    expect(normalizeTotp(' 123456 ')).toBe('123456')
    expect(normalizeTotp('12 34 56')).toBe('123456')
    expect(normalizeTotp('12345')).toBeNull()
    expect(normalizeTotp('12345a')).toBeNull()
    expect(normalizeTotp('1234567')).toBeNull()
  })
})
