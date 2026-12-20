<script setup lang="ts">
// Form field wrapper (UI standard for edit dialogs): Copy button on the left, the input in the middle, Paste button on the right.
// Put one <Input> / <Textarea> inside the default slot. Paste writes into it through input events, so v-model works.
import { onBeforeUnmount, ref } from 'vue'
import { ClipboardPaste, Copy, Check } from '@lucide/vue'
import { Button } from '../ui/button'
import { copyText, pasteText, setFieldValue } from '../clipboard.ts'
import { pt } from '../messages.ts'

defineProps<{ what?: string }>()
const root = ref<HTMLElement>()
const done = ref(false)
let timer: ReturnType<typeof setTimeout> | undefined
const field = () => root.value?.querySelector<HTMLInputElement | HTMLTextAreaElement>('input, textarea') ?? undefined
async function copy() {
  const text = field()?.value
  if (!text || !(await copyText(text))) return
  done.value = true
  clearTimeout(timer)
  timer = setTimeout(() => { done.value = false }, 1500)
}
async function paste() {
  const el = field()
  const text = await pasteText()
  if (el && text !== undefined && !el.readOnly && !el.disabled) { setFieldValue(el, text); el.focus() }
}
onBeforeUnmount(() => clearTimeout(timer))
</script>

<template>
  <div ref="root" class="flex items-start gap-1">
    <Button type="button" variant="ghost" size="icon-sm" class="text-muted-foreground" :title="what ? pt('copyOf', { what }) : pt('copy')"
      :aria-label="what ? pt('copyOf', { what }) : pt('copy')" @click="copy">
      <Check v-if="done" aria-hidden="true" class="text-success" />
      <Copy v-else aria-hidden="true" />
    </Button>
    <div class="min-w-0 flex-1"><slot /></div>
    <Button type="button" variant="ghost" size="icon-sm" class="text-muted-foreground" :title="what ? pt('pasteTo', { what }) : pt('paste')"
      :aria-label="what ? pt('pasteTo', { what }) : pt('paste')" @click="paste">
      <ClipboardPaste aria-hidden="true" />
    </Button>
    <span class="sr-only" role="status">{{ done ? pt('copied') : '' }}</span>
  </div>
</template>
