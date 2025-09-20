<script setup lang="ts">
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { useSageInvoicesQuery } from '@/services/api/invoices.api'

const { data: invoicesData, isLoading } = useSageInvoicesQuery({
  limit: 5,
})

// FNE Status mapping: NULL=pending, 0=not processed, 1=processing, 2=certified, 3=error
const statusVariants = {
  null: 'secondary',
  0: 'secondary', 
  1: 'default',
  2: 'default',
  3: 'destructive',
} as const

const statusLabels = {
  null: 'En attente',
  0: 'Non traité',
  1: 'En cours',
  2: 'Certifiée',  
  3: 'Erreur',
} as const
</script>

<template>
  <div class="space-y-4">
    <div v-if="isLoading" class="space-y-3">
      <div v-for="i in 5" :key="i" class="flex items-center space-x-4">
        <Skeleton class="h-12 w-12 rounded-full" />
        <div class="space-y-2">
          <Skeleton class="h-4 w-[200px]" />
          <Skeleton class="h-4 w-[150px]" />
        </div>
      </div>
    </div>

    <div v-else-if="invoicesData?.invoices?.length" class="space-y-4">
      <div
        v-for="invoice in invoicesData.invoices"
        :key="invoice.cbMarq"
        class="flex items-center justify-between p-3 border rounded-lg"
      >
        <div class="space-y-1">
          <p class="text-sm font-medium leading-none">
            {{ invoice.DO_Piece }}
          </p>
          <p class="text-xs text-muted-foreground">
            {{ invoice.CT_Intitule }}
          </p>
          <p class="text-xs text-muted-foreground">
            {{ new Date(invoice.DO_Date).toLocaleDateString() }}
          </p>
        </div>
        <div class="text-right space-y-1">
          <p class="text-sm font-medium">
            {{ invoice.DO_TotalTTC?.toLocaleString() || '0' }} FCFA
          </p>
          <Badge :variant="statusVariants[invoice.DO_FNE_Status ?? 'null']" class="text-xs">
            {{ statusLabels[invoice.DO_FNE_Status ?? 'null'] }}
          </Badge>
        </div>
      </div>
    </div>

    <div v-else class="text-center text-muted-foreground py-8">
      Aucune facture récente
    </div>
  </div>
</template>
