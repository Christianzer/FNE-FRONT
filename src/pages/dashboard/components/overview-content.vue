<script lang="ts" setup>
import type { InvoiceStatistics } from '@/types/api'

import RecentInvoices from './recent-invoices.vue'

interface Props {
  statistics?: InvoiceStatistics
}

defineProps<Props>()
</script>

<template>
  <div class="w-full">
    <UiCard>
      <UiCardHeader>
        <UiCardTitle>Factures Récentes</UiCardTitle>
        <UiCardDescription>
          Dernières factures traitées
        </UiCardDescription>
      </UiCardHeader>
      <UiCardContent>
        <RecentInvoices />
      </UiCardContent>
    </UiCard>
  </div>
</template>
