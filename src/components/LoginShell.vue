<script setup lang="ts">
// Shared sign-in screen of all applications: e-mail and password, second factor (TOTP), forgotten password.
// Only the look: @supiik/pico-security does the sign-in and sets `step`, `busy` and `error`. Branding comes from
// configuration (`brand`), never from HTML. Errors are coarse on purpose (no hint whether an account exists).
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { Eye, EyeOff } from '@lucide/vue'
import { Button } from '../ui/button'
import { Input } from '../ui/input'
import { Label } from '../ui/label'
import { Alert, AlertDescription } from '../ui/alert'
import { cn } from '../utils.ts'
import { pt } from '../messages.ts'
import { errorForStep, loginErrorKey, normalizeTotp, safeLogoUrl, safeQrDataUrl } from '../login.ts'
import type { LoginBrand, LoginError, LoginStep } from '../login.ts'
import PrefsSwitch from './PrefsSwitch.vue'
import Spinner from './Spinner.vue'

const props = defineProps<{
  brand: LoginBrand
  step: LoginStep
  /** a request is running: the form is locked and a spinner is shown */
  busy?: boolean
  error?: LoginError | null
  /** QR code image data URL shown during first-time TOTP enrollment */
  totpQr?: string
  /** manual setup key shown during first-time TOTP enrollment */
  totpSecret?: string
  /** show the Google SSO button on the credentials step */
  google?: boolean
}>()

const emit = defineEmits<{
  credentials: [value: { email: string; password: string }]
  google: []
  totp: [code: string]
  reset: [email: string]
  /** back from the second factor or the forgotten password to e-mail and password */
  back: []
  /** the user wants the forgotten password form */
  forgot: []
}>()

const email = ref('')
const code = ref('')
const codeInvalid = ref(false)
const missing = ref(false)
const showPassword = ref(false)

// The password field is a native <input> without v-model on purpose: the shared Input component keeps its own copy of
// the value, and re-rendering it (type switch, disabled) would overwrite autofilled text or restore a cleared password.
// Same look as ui/input; Edge's own reveal icon is hidden because it would leave the password visible after release.
const passwordClass = cn(
  'border-input h-9 w-full min-w-0 rounded-md border bg-card px-3 py-1 pr-10 text-base shadow-xs transition-[color,box-shadow] outline-none',
  'placeholder:text-muted-foreground selection:bg-primary selection:text-primary-foreground dark:bg-input/30',
  'disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 md:text-sm',
  'focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-3',
  '[&::-ms-reveal]:hidden',
)
let assistivePinned = false
const hidePassword = () => {
  assistivePinned = false
  showPassword.value = false
}
const holdPassword = () => {
  assistivePinned = false
  showPassword.value = true
}
const onButtonBlur = () => {
  if (!assistivePinned) hidePassword()
}
/** only the primary mouse button / a touch / a pen reveals the password; a context menu must not leave it visible */
function revealPassword(e: PointerEvent) {
  if (e.button !== 0) return
  holdPassword()
}
/** screen readers in browse mode often dispatch only a synthetic click (detail === 0) without pointer/key events */
function togglePasswordFromAssistive(e: MouseEvent) {
  if (e.detail !== 0) return
  if (showPassword.value) hidePassword()
  else {
    assistivePinned = true
    showPassword.value = true
  }
}
// the password is hidden again when the window loses focus or the tab is hidden (the button's own blur is not
// reliable everywhere, e.g. Safari does not focus buttons on click)
const hideOnHidden = () => { if (document.hidden) hidePassword() }
onMounted(() => {
  window.addEventListener('blur', hidePassword)
  document.addEventListener('visibilitychange', hideOnHidden)
})
onUnmounted(() => {
  window.removeEventListener('blur', hidePassword)
  document.removeEventListener('visibilitychange', hideOnHidden)
})

const productLogo = computed(() => safeLogoUrl(props.brand.productLogo))
const orgLogo = computed(() => safeLogoUrl(props.brand.orgLogo))
const shownError = computed(() => errorForStep(props.step, props.error))
const errorText = computed(() => (shownError.value ? pt(loginErrorKey(shownError.value)) : ''))
const totpQrSrc = computed(() => safeQrDataUrl(props.totpQr))
const title = computed(() => pt(
  props.step === 'totp'
    ? 'loginTotpTitle'
    : props.step === 'totpEnroll'
      ? 'loginTotpEnrollTitle'
      : props.step === 'credentials'
        ? 'loginTitle'
        : 'loginResetTitle',
))
const busyLabel = computed(() => pt(props.step === 'reset' ? 'loginSending' : 'loginBusy'))

function focus(id: string) {
  void nextTick(() => document.getElementById(id)?.focus())
}
/** where focus goes when a step appears: the first field, or the confirmation text */
const stepFocus = (step: LoginStep) => (step === 'totp' || step === 'totpEnroll' ? 'login-code' : step === 'resetSent' ? 'login-sent' : 'login-email')

onMounted(() => focus(stepFocus(props.step)))

watch(() => props.step, (step) => {
  code.value = ''
  codeInvalid.value = false
  missing.value = false
  hidePassword()
  focus(stepFocus(step))
})

// fields are disabled while busy, so focus falls to <body>; when the request ends on the same step, put it back
watch(() => props.busy, (busy, wasBusy) => {
  if (busy) hidePassword()
  if (busy || !wasBusy) return
  if ((props.step === 'totp' || props.step === 'totpEnroll') && shownError.value) {
    code.value = '' // a rejected code is useless, a new one is needed
    focus('login-code')
  } else if (props.step === 'credentials' && shownError.value) {
    focus('login-password')
  } else {
    focus(stepFocus(props.step))
  }
})

watch(code, () => { codeInvalid.value = false })

// Values are read from the form, not only from v-model: Chrome autofill fills fields without an input event
// until the user interacts with the page, so the buttons are never disabled just because a field looks empty.
function submitCredentials(e: Event) {
  if (props.busy) return
  hidePassword()
  const form = new FormData(e.target as HTMLFormElement)
  const mail = String(form.get('username') ?? '').trim()
  const password = String(form.get('password') ?? '')
  missing.value = !mail || !password
  if (missing.value) {
    focus(mail ? 'login-password' : 'login-email')
    return
  }
  emit('credentials', { email: mail, password })
  ;(e.target as HTMLFormElement).reset() // the password does not stay in the form
}
function submitGoogle() {
  if (props.busy) return
  missing.value = false
  hidePassword()
  emit('google')
}
function submitTotp() {
  if (props.busy) return
  const c = normalizeTotp(code.value)
  codeInvalid.value = c === null
  if (c) emit('totp', c)
  else focus('login-code')
}
function submitReset(e: Event) {
  if (props.busy) return
  const mail = String(new FormData(e.target as HTMLFormElement).get('username') ?? '').trim()
  missing.value = !mail
  if (missing.value) return focus('login-email')
  emit('reset', mail)
}
</script>

<template>
  <main id="obsah" class="grid min-h-dvh place-items-center bg-background p-6 text-foreground">
    <div class="w-full max-w-sm space-y-6 rounded-xl border bg-card p-8 shadow-sm">
      <header class="space-y-3 text-center">
        <div class="flex items-center justify-center gap-3">
          <img v-if="orgLogo" :src="orgLogo" :alt="brand.orgName ?? ''" class="h-16 max-w-[10rem] object-contain" referrerpolicy="no-referrer">
          <img v-if="productLogo" :src="productLogo" :alt="brand.productName" class="h-24 max-w-[12rem] object-contain" referrerpolicy="no-referrer">
        </div>
        <p class="text-sm font-medium text-muted-foreground">
          <span v-if="brand.orgName">{{ brand.orgName }} · </span>{{ brand.productName }}
        </p>
        <h1 class="text-xl font-semibold">{{ title }}</h1>
      </header>

      <Alert v-if="errorText" variant="destructive" role="alert">
        <AlertDescription>{{ errorText }}</AlertDescription>
      </Alert>

      <form v-if="step === 'credentials'" class="space-y-4" novalidate :aria-busy="busy" @submit.prevent="submitCredentials">
        <div class="space-y-2">
          <Label for="login-email">{{ pt('loginEmail') }}</Label>
          <Input id="login-email" v-model="email" type="email" name="username" autocomplete="username" required :disabled="busy" />
        </div>
        <div class="space-y-2">
          <Label for="login-password">{{ pt('loginPassword') }}</Label>
          <div class="relative">
            <input
              id="login-password"
              :type="showPassword ? 'text' : 'password'"
              name="password"
              autocomplete="current-password"
              :class="passwordClass"
              required
              :disabled="busy"
            >
            <button
              type="button"
              class="absolute inset-y-0 right-0 flex cursor-pointer touch-none select-none items-center rounded-r-md px-3 text-muted-foreground [-webkit-touch-callout:none] hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50"
              :aria-label="pt(showPassword ? 'loginHidePassword' : 'loginShowPassword')"
              :disabled="busy"
              @mousedown.prevent
              @contextmenu.prevent
              @click="togglePasswordFromAssistive"
              @pointerdown="revealPassword"
              @pointerup="hidePassword"
              @pointerleave="hidePassword"
              @pointercancel="hidePassword"
              @blur="onButtonBlur"
              @keydown.space.prevent="holdPassword"
              @keydown.enter.prevent="holdPassword"
              @keyup.space="hidePassword"
              @keyup.enter="hidePassword"
            >
              <EyeOff v-if="showPassword" class="h-4 w-4" aria-hidden="true" />
              <Eye v-else class="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
        <p v-if="missing" class="text-sm text-destructive" role="alert">{{ pt('loginMissing') }}</p>
        <Button type="submit" class="w-full" :disabled="busy">{{ pt('loginSubmit') }}</Button>
        <template v-if="google">
          <div class="relative flex items-center py-1">
            <div class="flex-grow border-t border-border" />
            <span class="mx-3 shrink-0 text-xs text-muted-foreground">{{ pt('loginOr') }}</span>
            <div class="flex-grow border-t border-border" />
          </div>
          <Button type="button" variant="outline" class="w-full" :disabled="busy" @click="submitGoogle">
            <svg viewBox="0 0 24 24" class="size-4" aria-hidden="true">
              <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
              <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z" />
              <path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z" />
              <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z" />
            </svg>
            {{ pt('loginGoogle') }}
          </Button>
        </template>
        <Button type="button" variant="link" class="w-full" :disabled="busy" @click="emit('forgot')">{{ pt('loginForgot') }}</Button>
      </form>

      <form v-else-if="step === 'totp'" class="space-y-4" novalidate :aria-busy="busy" @submit.prevent="submitTotp">
        <p id="login-code-help" class="text-sm text-muted-foreground">{{ pt('loginTotpHelp') }}</p>
        <div class="space-y-2">
          <Label for="login-code">{{ pt('loginTotpCode') }}</Label>
          <Input
            id="login-code" v-model="code" type="text" inputmode="numeric" autocomplete="one-time-code"
            aria-describedby="login-code-help" :aria-invalid="codeInvalid || shownError === 'invalidCode'" required :disabled="busy"
          />
          <p v-if="codeInvalid" class="text-sm text-destructive" role="alert">{{ pt('loginTotpFormat') }}</p>
        </div>
        <Button type="submit" class="w-full" :disabled="busy">{{ pt('loginVerify') }}</Button>
        <Button type="button" variant="link" class="w-full" :disabled="busy" @click="emit('back')">{{ pt('loginBack') }}</Button>
      </form>

      <form v-else-if="step === 'totpEnroll'" class="space-y-4" novalidate :aria-busy="busy" @submit.prevent="submitTotp">
        <p id="login-code-help" class="text-sm text-muted-foreground">{{ pt('loginTotpEnrollHelp') }}</p>
        <div v-if="totpQrSrc" class="flex justify-center rounded-md bg-white p-3">
          <img :src="totpQrSrc" :alt="pt('loginTotpEnrollQrAlt')" class="h-44 w-44" referrerpolicy="no-referrer">
        </div>
        <div v-if="totpSecret" class="space-y-1 text-center">
          <p id="login-totp-secret-label" class="text-xs text-muted-foreground">{{ pt('loginTotpEnrollSecret') }}</p>
          <code aria-labelledby="login-totp-secret-label" class="block select-all break-all rounded bg-muted px-2 py-1 text-xs">{{ totpSecret }}</code>
        </div>
        <div class="space-y-2">
          <Label for="login-code">{{ pt('loginTotpCode') }}</Label>
          <Input
            id="login-code" v-model="code" type="text" inputmode="numeric" autocomplete="one-time-code"
            aria-describedby="login-code-help" :aria-invalid="codeInvalid || shownError === 'invalidCode'" required :disabled="busy"
          />
          <p v-if="codeInvalid" class="text-sm text-destructive" role="alert">{{ pt('loginTotpFormat') }}</p>
        </div>
        <Button type="submit" class="w-full" :disabled="busy">{{ pt('loginTotpEnrollSubmit') }}</Button>
        <Button type="button" variant="link" class="w-full" :disabled="busy" @click="emit('back')">{{ pt('loginBack') }}</Button>
      </form>

      <form v-else-if="step === 'reset'" class="space-y-4" novalidate :aria-busy="busy" @submit.prevent="submitReset">
        <p class="text-sm text-muted-foreground">{{ pt('loginResetHelp') }}</p>
        <div class="space-y-2">
          <Label for="login-email">{{ pt('loginEmail') }}</Label>
          <Input id="login-email" v-model="email" type="email" name="username" autocomplete="username" required :disabled="busy" />
        </div>
        <p v-if="missing" class="text-sm text-destructive" role="alert">{{ pt('loginMissingEmail') }}</p>
        <Button type="submit" class="w-full" :disabled="busy">{{ pt('loginResetSubmit') }}</Button>
        <Button type="button" variant="link" class="w-full" :disabled="busy" @click="emit('back')">{{ pt('loginBack') }}</Button>
      </form>

      <div v-else class="space-y-4">
        <p id="login-sent" tabindex="-1" role="status" class="text-sm outline-none">{{ pt('loginResetSent') }}</p>
        <Button type="button" variant="outline" class="w-full" @click="emit('back')">{{ pt('loginBack') }}</Button>
      </div>

      <div v-if="busy" class="flex justify-center"><Spinner :label="busyLabel" /></div>
      <PrefsSwitch class="mx-auto w-fit" />
    </div>
  </main>
</template>
