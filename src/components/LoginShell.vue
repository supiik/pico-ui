<script setup lang="ts">
// Shared sign-in screen of all applications: e-mail and password, second factor (TOTP), forgotten password.
// Only the look: @supiik/pico-security does the sign-in and sets `step`, `busy` and `error`. Branding comes from
// configuration (`brand`), never from HTML. Errors are coarse on purpose (no hint whether an account exists).
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { Eye, EyeOff } from '@lucide/vue'
import { Button } from '../ui/button'
import { Input } from '../ui/input'
import { Label } from '../ui/label'
import { Alert, AlertDescription } from '../ui/alert'
import { pt } from '../messages.ts'
import { errorForStep, loginErrorKey, normalizeTotp, safeLogoUrl } from '../login.ts'
import type { LoginBrand, LoginError, LoginStep } from '../login.ts'
import PrefsSwitch from './PrefsSwitch.vue'
import Spinner from './Spinner.vue'

const props = defineProps<{
  brand: LoginBrand
  step: LoginStep
  /** a request is running: the form is locked and a spinner is shown */
  busy?: boolean
  error?: LoginError | null
}>()

const emit = defineEmits<{
  credentials: [value: { email: string; password: string }]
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

const productLogo = computed(() => safeLogoUrl(props.brand.productLogo))
const orgLogo = computed(() => safeLogoUrl(props.brand.orgLogo))
const shownError = computed(() => errorForStep(props.step, props.error))
const errorText = computed(() => (shownError.value ? pt(loginErrorKey(shownError.value)) : ''))
const title = computed(() => pt(props.step === 'totp' ? 'loginTotpTitle' : props.step === 'credentials' ? 'loginTitle' : 'loginResetTitle'))
const busyLabel = computed(() => pt(props.step === 'reset' ? 'loginSending' : 'loginBusy'))

function focus(id: string) {
  void nextTick(() => document.getElementById(id)?.focus())
}
/** where focus goes when a step appears: the first field, or the confirmation text */
const stepFocus = (step: LoginStep) => (step === 'totp' ? 'login-code' : step === 'resetSent' ? 'login-sent' : 'login-email')

onMounted(() => focus(stepFocus(props.step)))

watch(() => props.step, (step) => {
  code.value = ''
  codeInvalid.value = false
  missing.value = false
  showPassword.value = false
  focus(stepFocus(step))
})

// fields are disabled while busy, so focus falls to <body>; when the request ends on the same step, put it back
watch(() => props.busy, (busy, wasBusy) => {
  if (busy) showPassword.value = false
  if (busy || !wasBusy) return
  if (props.step === 'totp' && shownError.value) {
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
  showPassword.value = false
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
          <img v-if="orgLogo" :src="orgLogo" :alt="brand.orgName ?? ''" class="h-10 max-w-[8rem] object-contain" referrerpolicy="no-referrer">
          <img v-if="productLogo" :src="productLogo" :alt="brand.productName" class="h-10 max-w-[8rem] object-contain" referrerpolicy="no-referrer">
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
            <Input
              id="login-password"
              :type="showPassword ? 'text' : 'password'"
              name="password"
              autocomplete="current-password"
              class="pr-10"
              required
              :disabled="busy"
            />
            <button
              type="button"
              class="absolute inset-y-0 right-0 flex select-none items-center rounded-r-md px-3 text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50"
              :aria-label="pt('loginShowPassword')"
              :aria-pressed="showPassword"
              :disabled="busy"
              @pointerdown="showPassword = true"
              @pointerup="showPassword = false"
              @pointerleave="showPassword = false"
              @pointercancel="showPassword = false"
              @blur="showPassword = false"
              @keydown.space.prevent="showPassword = true"
              @keydown.enter.prevent="showPassword = true"
              @keyup.space="showPassword = false"
              @keyup.enter="showPassword = false"
            >
              <EyeOff v-if="showPassword" class="h-4 w-4" aria-hidden="true" />
              <Eye v-else class="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
        <p v-if="missing" class="text-sm text-destructive" role="alert">{{ pt('loginMissing') }}</p>
        <Button type="submit" class="w-full" :disabled="busy">{{ pt('loginSubmit') }}</Button>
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
