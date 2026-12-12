// Branding and state of the shared sign-in screen (LoginShell.vue). No sign-in logic here: that lives in
// @supiik/pico-security, which drives the screen through `step`, `busy` and `error`.

/** what the sign-in screen shows above the form; configuration only, never HTML */
export interface LoginBrand {
  /** product name, e.g. "aquarium" */
  productName: string
  /** product logo: a path on the same site ("/logo.svg") or an https URL */
  productLogo?: string
  /** organization shown next to the product (e.g. Pico Aquatic or a customer in terrarium) */
  orgName?: string
  orgLogo?: string
}

/** credentials → second factor (TOTP or first-time enrollment) → signed in; reset = forgotten password */
export type LoginStep = 'credentials' | 'totp' | 'totpEnroll' | 'reset' | 'resetSent'

/**
 * Errors the screen may show. Deliberately coarse: a wrong e-mail and a wrong password are the same error, so the
 * screen never tells whether an account exists. The reset confirmation is also shown for unknown addresses.
 */
export type LoginError = 'invalidCredentials' | 'invalidCode' | 'tooManyAttempts' | 'network' | 'unknown'

export const LOGIN_ERRORS: readonly LoginError[] = ['invalidCredentials', 'invalidCode', 'tooManyAttempts', 'network', 'unknown']

/** message key of an error; anything unexpected maps to the generic error, never to raw server text */
export function loginErrorKey(error: unknown): `loginError_${LoginError}` {
  const e = LOGIN_ERRORS.includes(error as LoginError) ? (error as LoginError) : 'unknown'
  return `loginError_${e}`
}

/** errors that make sense on each step; any other error is not shown there (it belongs to a previous step) */
const STEP_ERRORS: Record<LoginStep, readonly LoginError[]> = {
  credentials: ['invalidCredentials', 'tooManyAttempts', 'network', 'unknown'],
  totp: ['invalidCode', 'tooManyAttempts', 'network', 'unknown'],
  totpEnroll: ['invalidCode', 'tooManyAttempts', 'network', 'unknown'],
  reset: ['tooManyAttempts', 'network', 'unknown'],
  resetSent: [],
}

/** the error to show on a step, or null when it belongs to another step */
export function errorForStep(step: LoginStep, error: LoginError | null | undefined): LoginError | null {
  if (!error) return null
  const known = LOGIN_ERRORS.includes(error) ? error : 'unknown'
  return STEP_ERRORS[step].includes(known) ? known : null
}

/**
 * A logo URL that is safe to put into <img src>:
 *   - a path on the same site, absolute or relative ("/logo.svg?v=2", "./logo.svg"),
 *   - an image data URI (Vite inlines small imported assets as data:),
 *   - https.
 * Everything else (javascript:, data:text/html, http:, protocol-relative //host, credentials in the URL) is refused
 * and the logo is not shown. An image loaded through <img> never runs scripts, SVG included; the value is bound as
 * an attribute by Vue, never put into HTML.
 */
export function safeLogoUrl(url: string | undefined): string | undefined {
  if (!url) return undefined
  const u = url.trim()
  if (/^\.?\/(?!\/)[\w\-./%]*(\?[\w\-.=&%]*)?(#[\w\-]*)?$/.test(u)) return u
  if (/^data:image\/(png|jpeg|webp|svg\+xml)[;,]/i.test(u)) return u
  try {
    const parsed = new URL(u)
    return parsed.protocol === 'https:' && !parsed.username && !parsed.password ? parsed.href : undefined
  } catch {
    return undefined
  }
}

/** a QR code data URL only (never an external https URL, so otpauth secrets cannot leak to third-party services) */
export function safeQrDataUrl(url: string | undefined): string | undefined {
  if (!url) return undefined
  const u = url.trim()
  return /^data:image\/(png|jpeg|webp|svg\+xml)[;,]/i.test(u) ? u : undefined
}

/** a TOTP code is exactly 6 digits; spaces from copying are removed */
export function normalizeTotp(code: string): string | null {
  const c = code.replace(/\s+/g, '')
  return /^\d{6}$/.test(c) ? c : null
}
