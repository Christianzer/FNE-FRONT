<script setup lang="ts">
import { ProgressIndicator, ProgressRoot } from 'reka-ui'
import type { ProgressRootProps } from 'reka-ui'

import { cn } from '@/lib/utils'

export interface ProgressProps extends ProgressRootProps {
  class?: any
}

defineOptions({
  inheritAttrs: false,
})

const props = withDefaults(defineProps<ProgressProps>(), {
  modelValue: 0,
})
</script>

<template>
  <ProgressRoot
    :class="cn(
      'relative h-2 w-full overflow-hidden rounded-full bg-primary/20',
      props.class
    )"
    v-bind="$attrs"
    :model-value="modelValue"
  >
    <ProgressIndicator
      class="h-full w-full flex-1 bg-primary transition-all"
      :style="`transform: translateX(-${100 - (props.modelValue ?? 0)}%)`"
    />
  </ProgressRoot>
</template>