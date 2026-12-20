<script setup lang="ts">
// Small icon button that copies `value` to the clipboard (UI standard: left of the value in tables, overview and dialogs).
// Shows a check mark for ~1.5 s after a successful copy and announces it to screen readers.
import { onBeforeUnmount, ref } from 'vue'
import { Check, Copy } from '@lucide/vue'
import { Button } from '../ui/button'
import { copyText } from '../clipboard.ts'
import { pt } from '../messages.ts'

const props = defineProps<{
  value: string
  /** what is being copied, for the accessible name (e.g. column label) */
  what?: string
}>()
const done = ref(false)
let timer: ReturnType<typeof setTimeout> | undefined
async function copy() {
  if (!(await copyText(props.value))) return
  done.value = true
  clearTimeout(timer)
  timer = setTimeout(() => { done.value = false }, 1500)
}
onBeforeUnmount(() => clearTimeout(timer))
</script>

<template>
  <Button type="button" variant="ghost" size="icon-xs" class="text-muted-foreground" :title="what ? pt('copyOf', { what }) : pt('copy')"
    :aria-label="what ? pt('copyOf', { what }) : pt('copy')" @click.stop="copy">
    <Check v-if="done" aria-hidden="true" class="text-success" />
    <Copy v-else aria-hidden="true" />
    <span v-if="done" class="sr-only" role="status">{{ pt('copied') }}</span>
  </Button>
</template>
