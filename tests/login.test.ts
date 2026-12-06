import { describe, expect, it } from 'vitest'
import { LOGIN_ERRORS, loginErrorKey, normalizeTotp, safeLogoUrl } from '../src/login.ts'
import { PICO_MESSAGES } from '../src/messages.ts'

describe('sign-in screen', () => {
  it('logo only from the same site or https', () => {
    expect(safeLogoUrl('/brand/aquarium.svg')).toBe('/brand/aquarium.svg')
    expect(safeLogoUrl('https://cdn.example.com/logo.png')).toBe('https://cdn.example.com/logo.png')
    for (const bad of ['javascript:alert(1)', 'data:image/svg+xml,<svg onload=alert(1)>', 'http://example.com/logo.png',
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
  })

  it('TOTP code: 6 digits, spaces removed', () => {
    expect(normalizeTotp('123 456')).toBe('123456')
    expect(normalizeTotp(' 123456 ')).toBe('123456')
    expect(normalizeTotp('12345')).toBeNull()
    expect(normalizeTotp('12345a')).toBeNull()
    expect(normalizeTotp('1234567')).toBeNull()
  })
})
