<script setup lang="ts">
import { AlertCircle, CheckCircle, Clock, FileText, Loader, Printer } from 'lucide-vue-next'

import type { InvoiceStatistics } from '@/types/api'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'

interface Props {
  statistics?: InvoiceStatistics
  loading?: boolean
}

defineProps<Props>()

const statCards = computed(() => [
  {
    title: 'Total Factures',
    value: 'total',
    icon: FileText,
    color: 'text-blue-600',
    bgColor: 'bg-blue-100',
  },
  {
    title: 'En Attente',
    value: 'pending',
    icon: Clock,
    color: 'text-orange-600',
    bgColor: 'bg-orange-100',
  },
  {
    title: 'Certifiées',
    value: 'certified',
    icon: CheckCircle,
    color: 'text-green-600',
    bgColor: 'bg-green-100',
  },
  {
    title: 'En Erreur',
    value: 'error',
    icon: AlertCircle,
    color: 'text-red-600',
    bgColor: 'bg-red-100',
  },
])
</script>

<template>
  <div class="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
    <Card v-for="card in statCards" :key="card.title">
      <CardHeader class="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle class="text-sm font-medium">
          {{ card.title }}
        </CardTitle>
        <div class="p-2 rounded-lg" :class="[card.bgColor]">
          <component :is="card.icon" class="h-4 w-4" :class="[card.color]" />
        </div>
      </CardHeader>
      <CardContent>
        <div v-if="loading" class="space-y-2">
          <Skeleton class="h-8 w-16" />
        </div>
        <div v-else class="text-2xl font-bold">
          {{ statistics?.[card.value as keyof InvoiceStatistics] || 0 }}
        </div>
      </CardContent>
    </Card>
  </div>
</template>
