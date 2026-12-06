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

/** credentials → second factor (TOTP) → signed in; reset = forgotten password */
export type LoginStep = 'credentials' | 'totp' | 'reset' | 'resetSent'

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

/**
 * A logo URL that is safe to put into <img src>: a path on the same site or https. Everything else (javascript:,
 * data:, http:, protocol-relative //host) is refused and the logo is not shown. Images loaded through <img> do not
 * run scripts, this check keeps the screen from loading content from unexpected places (and from mixed content).
 */
export function safeLogoUrl(url: string | undefined): string | undefined {
  if (!url) return undefined
  const u = url.trim()
  if (/^\/(?!\/)[\w\-./%]*$/.test(u)) return u
  try {
    const parsed = new URL(u)
    return parsed.protocol === 'https:' && !parsed.username && !parsed.password ? parsed.href : undefined
  } catch {
    return undefined
  }
}

/** a TOTP code is exactly 6 digits; spaces from copying are removed */
export function normalizeTotp(code: string): string | null {
  const c = code.replace(/\s+/g, '')
  return /^\d{6}$/.test(c) ? c : null
}
