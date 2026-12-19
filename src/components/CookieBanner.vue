<script setup lang="ts">
// GDPR opt-in banner for analytics cookies (Google Consent Mode v2).
import { cookieConsent, setCookieConsent } from '../consent.ts'
import { pt } from '../messages.ts'
</script>

<template>
  <aside
    v-if="cookieConsent === null"
    role="region"
    :aria-label="pt('cookieTitle')"
    class="fixed inset-x-0 bottom-0 z-50 border-t bg-background/95 px-4 py-3 text-sm text-foreground shadow-lg backdrop-blur md:px-6"
  >
    <div class="mx-auto flex max-w-6xl flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div class="min-w-0 flex-1 space-y-0.5">
        <p class="font-medium">{{ pt('cookieTitle') }}</p>
        <p class="text-xs text-muted-foreground">{{ pt('cookieDescription') }}</p>
      </div>
      <div class="flex shrink-0 flex-wrap items-center gap-2">
        <button
          type="button"
          class="cursor-pointer rounded-md border bg-background px-3 py-1.5 text-xs font-medium text-foreground hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          @click="setCookieConsent('denied')"
        >
          {{ pt('cookieReject') }}
        </button>
        <button
          type="button"
          class="cursor-pointer rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          @click="setCookieConsent('granted')"
        >
          {{ pt('cookieAccept') }}
        </button>
      </div>
    </div>
  </aside>
</template>
