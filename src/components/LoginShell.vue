<script setup lang="ts">
// Shared sign-in screen of all applications: e-mail and password, second factor (TOTP), forgotten password.
// Only the look: @supiik/pico-security does the sign-in and sets `step`, `busy` and `error`. Branding comes from
// configuration (`brand`), never from HTML. Errors are coarse on purpose (no hint whether an account exists).
import { computed, nextTick, ref, watch } from 'vue'
import { Button } from '../ui/button'
import { Input } from '../ui/input'
import { Label } from '../ui/label'
import { Alert, AlertDescription } from '../ui/alert'
import { pt } from '../messages.ts'
import { loginErrorKey, normalizeTotp, safeLogoUrl } from '../login.ts'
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
const password = ref('')
const code = ref('')
const codeInvalid = ref(false)

const productLogo = computed(() => safeLogoUrl(props.brand.productLogo))
const orgLogo = computed(() => safeLogoUrl(props.brand.orgLogo))
const errorText = computed(() => (props.error ? pt(loginErrorKey(props.error)) : ''))
const title = computed(() => pt(props.step === 'totp' ? 'loginTotpTitle' : props.step === 'credentials' ? 'loginTitle' : 'loginResetTitle'))

// the password and the code never stay in memory longer than needed
watch(() => props.step, async (step) => {
  if (step !== 'credentials') password.value = ''
  code.value = ''
  codeInvalid.value = false
  await nextTick()
  document.getElementById(step === 'totp' ? 'login-code' : 'login-email')?.focus()
})

function submitCredentials() {
  if (props.busy) return
  emit('credentials', { email: email.value.trim(), password: password.value })
}
function submitTotp() {
  if (props.busy) return
  const c = normalizeTotp(code.value)
  codeInvalid.value = c === null
  if (c) emit('totp', c)
}
function submitReset() {
  if (props.busy) return
  emit('reset', email.value.trim())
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
          <Input id="login-password" v-model="password" type="password" name="password" autocomplete="current-password" required :disabled="busy" />
        </div>
        <Button type="submit" class="w-full" :disabled="busy || !email || !password">{{ pt('loginSubmit') }}</Button>
        <Button type="button" variant="link" class="w-full" :disabled="busy" @click="emit('forgot')">{{ pt('loginForgot') }}</Button>
      </form>

      <form v-else-if="step === 'totp'" class="space-y-4" novalidate :aria-busy="busy" @submit.prevent="submitTotp">
        <p class="text-sm text-muted-foreground" id="login-code-help">{{ pt('loginTotpHelp') }}</p>
        <div class="space-y-2">
          <Label for="login-code">{{ pt('loginTotpCode') }}</Label>
          <Input
            id="login-code" v-model="code" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="7"
            aria-describedby="login-code-help" :aria-invalid="codeInvalid || error === 'invalidCode'" required :disabled="busy"
          />
          <p v-if="codeInvalid" class="text-sm text-destructive">{{ pt('loginTotpFormat') }}</p>
        </div>
        <Button type="submit" class="w-full" :disabled="busy || !code">{{ pt('loginVerify') }}</Button>
        <Button type="button" variant="link" class="w-full" :disabled="busy" @click="emit('back')">{{ pt('loginBack') }}</Button>
      </form>

      <form v-else-if="step === 'reset'" class="space-y-4" novalidate :aria-busy="busy" @submit.prevent="submitReset">
        <p class="text-sm text-muted-foreground">{{ pt('loginResetHelp') }}</p>
        <div class="space-y-2">
          <Label for="login-email">{{ pt('loginEmail') }}</Label>
          <Input id="login-email" v-model="email" type="email" name="username" autocomplete="username" required :disabled="busy" />
        </div>
        <Button type="submit" class="w-full" :disabled="busy || !email">{{ pt('loginResetSubmit') }}</Button>
        <Button type="button" variant="link" class="w-full" :disabled="busy" @click="emit('back')">{{ pt('loginBack') }}</Button>
      </form>

      <div v-else class="space-y-4" role="status">
        <p class="text-sm">{{ pt('loginResetSent') }}</p>
        <Button type="button" variant="outline" class="w-full" @click="emit('back')">{{ pt('loginBack') }}</Button>
      </div>

      <div v-if="busy" class="flex justify-center"><Spinner :label="pt('loginBusy')" /></div>
      <PrefsSwitch class="mx-auto w-fit" />
    </div>
  </main>
</template>
