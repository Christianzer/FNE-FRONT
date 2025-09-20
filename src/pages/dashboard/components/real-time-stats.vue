<script setup lang="ts">
import { Activity, Clock, TrendingUp, AlertCircle, CheckCircle } from 'lucide-vue-next'
import { format } from 'date-fns'
import { fr } from 'date-fns/locale'

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'

import type { FneStats, InvoiceStatistics } from '@/types/api'

interface Props {
  fneStats?: FneStats | null
  invoiceStats?: InvoiceStatistics | null
  loading?: boolean
  autoRefresh?: boolean
}

const props = defineProps<Props>()

const currentTime = ref(new Date())
const lastUpdateTime = ref<Date | null>(null)

// Update current time every second
let timeInterval: NodeJS.Timeout
onMounted(() => {
  timeInterval = setInterval(() => {
    currentTime.value = new Date()
  }, 1000)
  
  lastUpdateTime.value = new Date()
})

onUnmounted(() => {
  if (timeInterval) {
    clearInterval(timeInterval)
  }
})

// Watch for data changes to update last update time
watch([() => props.fneStats, () => props.invoiceStats], () => {
  if (!props.loading) {
    lastUpdateTime.value = new Date()
  }
})

const processingRate = computed(() => {
  if (!props.fneStats || !props.invoiceStats) return 0
  const total = props.invoiceStats.total
  return total > 0 ? Math.round((props.fneStats.processedInvoices / total) * 100) : 0
})

const certificationRate = computed(() => {
  if (!props.fneStats) return 0
  const processed = props.fneStats.processedInvoices
  return processed > 0 ? Math.round((props.fneStats.certifiedInvoices / processed) * 100) : 0
})

const errorRate = computed(() => {
  if (!props.fneStats) return 0
  const processed = props.fneStats.processedInvoices
  return processed > 0 ? Math.round((props.fneStats.errorInvoices / processed) * 100) : 0
})

const formatTime = (date: Date): string => {
  return format(date, 'HH:mm:ss', { locale: fr })
}

const formatDate = (date: Date): string => {
  return format(date, 'dd/MM/yyyy à HH:mm:ss', { locale: fr })
}

const getTimeSinceUpdate = (): string => {
  if (!lastUpdateTime.value) return ''
  
  const diffMs = currentTime.value.getTime() - lastUpdateTime.value.getTime()
  const diffSeconds = Math.floor(diffMs / 1000)
  const diffMinutes = Math.floor(diffSeconds / 60)
  
  if (diffMinutes > 0) {
    return `Il y a ${diffMinutes} min`
  } else {
    return `Il y a ${diffSeconds} sec`
  }
}
</script>

<template>
  <div class="space-y-6">
    <!-- Header with real-time clock -->
    <div class="flex items-center justify-between">
      <div>
        <h2 class="text-2xl font-bold">Statistiques Temps Réel</h2>
        <p class="text-muted-foreground">Mise à jour automatique des métriques FNE</p>
      </div>
      
      <div class="text-right">
        <div class="text-2xl font-mono font-bold">
          {{ formatTime(currentTime) }}
        </div>
        <div class="text-sm text-muted-foreground">
          <span v-if="autoRefresh" class="flex items-center gap-1">
            <Activity class="w-3 h-3 text-green-500" />
            Actualisation automatique
          </span>
          <span v-else>Mode manuel</span>
        </div>
      </div>
    </div>

    <!-- Last update info -->
    <Card>
      <CardContent class="p-4">
        <div class="flex items-center justify-between">
          <div class="flex items-center gap-2">
            <Clock class="w-4 h-4 text-muted-foreground" />
            <span class="text-sm text-muted-foreground">Dernière mise à jour:</span>
          </div>
          <div class="text-sm font-medium">
            {{ lastUpdateTime ? getTimeSinceUpdate() : 'Jamais' }}
          </div>
        </div>
        <div v-if="lastUpdateTime" class="text-xs text-muted-foreground mt-1">
          {{ formatDate(lastUpdateTime) }}
        </div>
      </CardContent>
    </Card>

    <!-- Real-time metrics -->
    <div class="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
      <!-- Processing Progress -->
      <Card>
        <CardHeader class="pb-4">
          <div class="flex items-center justify-between">
            <CardTitle class="text-base">Progression Traitement</CardTitle>
            <TrendingUp class="w-4 h-4 text-blue-500" />
          </div>
        </CardHeader>
        <CardContent>
          <div v-if="loading" class="space-y-3">
            <Skeleton class="h-4 w-full" />
            <Skeleton class="h-2 w-full" />
          </div>
          <div v-else class="space-y-3">
            <div class="flex items-center justify-between">
              <span class="text-2xl font-bold">{{ processingRate }}%</span>
              <Badge variant="outline">
                {{ fneStats?.processedInvoices || 0 }}/{{ invoiceStats?.total || 0 }}
              </Badge>
            </div>
            <Progress :value="processingRate" class="h-2" />
            <div class="text-xs text-muted-foreground">
              Factures traitées sur le total
            </div>
          </div>
        </CardContent>
      </Card>

      <!-- Certification Rate -->
      <Card>
        <CardHeader class="pb-4">
          <div class="flex items-center justify-between">
            <CardTitle class="text-base">Taux Certification</CardTitle>
            <CheckCircle class="w-4 h-4 text-green-500" />
          </div>
        </CardHeader>
        <CardContent>
          <div v-if="loading" class="space-y-3">
            <Skeleton class="h-4 w-full" />
            <Skeleton class="h-2 w-full" />
          </div>
          <div v-else class="space-y-3">
            <div class="flex items-center justify-between">
              <span class="text-2xl font-bold text-green-600">{{ certificationRate }}%</span>
              <Badge variant="outline" class="text-green-600">
                {{ fneStats?.certifiedInvoices || 0 }} certifiées
              </Badge>
            </div>
            <Progress :value="certificationRate" class="h-2" />
            <div class="text-xs text-muted-foreground">
              Factures certifiées avec succès
            </div>
          </div>
        </CardContent>
      </Card>

      <!-- Error Rate -->
      <Card>
        <CardHeader class="pb-4">
          <div class="flex items-center justify-between">
            <CardTitle class="text-base">Taux d'Erreur</CardTitle>
            <AlertCircle 
              class="w-4 h-4"
              :class="errorRate > 5 ? 'text-red-500' : 'text-gray-400'"
            />
          </div>
        </CardHeader>
        <CardContent>
          <div v-if="loading" class="space-y-3">
            <Skeleton class="h-4 w-full" />
            <Skeleton class="h-2 w-full" />
          </div>
          <div v-else class="space-y-3">
            <div class="flex items-center justify-between">
              <span 
                class="text-2xl font-bold"
                :class="errorRate > 5 ? 'text-red-600' : ''"
              >
                {{ errorRate }}%
              </span>
              <Badge 
                :variant="errorRate > 5 ? 'destructive' : 'outline'"
                class="text-xs"
              >
                {{ fneStats?.errorInvoices || 0 }} erreurs
              </Badge>
            </div>
            <Progress 
              :value="errorRate" 
              class="h-2"
              :class="errorRate > 5 ? 'bg-red-100' : ''"
            />
            <div class="text-xs text-muted-foreground">
              Factures en erreur nécessitant une action
            </div>
          </div>
        </CardContent>
      </Card>
    </div>

    <!-- Detailed metrics -->
    <div class="grid gap-6 md:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle>Statut Détaillé</CardTitle>
          <CardDescription>Répartition complète des factures</CardDescription>
        </CardHeader>
        <CardContent>
          <div v-if="loading" class="space-y-4">
            <Skeleton class="h-4 w-full" />
            <Skeleton class="h-4 w-3/4" />
            <Skeleton class="h-4 w-1/2" />
          </div>
          <div v-else class="space-y-4">
            <div class="flex justify-between items-center">
              <span class="text-sm font-medium">Total factures</span>
              <span class="text-lg font-bold">{{ invoiceStats?.total || 0 }}</span>
            </div>
            <div class="flex justify-between items-center">
              <span class="text-sm text-muted-foreground">Non traitées</span>
              <span class="font-medium">{{ (invoiceStats?.total || 0) - (fneStats?.processedInvoices || 0) }}</span>
            </div>
            <div class="flex justify-between items-center">
              <span class="text-sm text-muted-foreground">En attente</span>
              <span class="font-medium text-orange-600">{{ fneStats?.pendingInvoices || 0 }}</span>
            </div>
            <div class="flex justify-between items-center">
              <span class="text-sm text-muted-foreground">Certifiées</span>
              <span class="font-medium text-green-600">{{ fneStats?.certifiedInvoices || 0 }}</span>
            </div>
            <div class="flex justify-between items-center">
              <span class="text-sm text-muted-foreground">En erreur</span>
              <span class="font-medium text-red-600">{{ fneStats?.errorInvoices || 0 }}</span>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Activité Récente</CardTitle>
          <CardDescription>Dernières opérations FNE</CardDescription>
        </CardHeader>
        <CardContent>
          <div v-if="loading" class="space-y-4">
            <Skeleton class="h-4 w-full" />
            <Skeleton class="h-4 w-2/3" />
          </div>
          <div v-else class="space-y-4">
            <div v-if="fneStats?.lastProcessed" class="flex justify-between items-center">
              <span class="text-sm font-medium">Dernière certification</span>
              <span class="text-sm text-muted-foreground">
                {{ format(new Date(fneStats.lastProcessed), 'dd/MM HH:mm', { locale: fr }) }}
              </span>
            </div>
            <div v-else class="text-center text-muted-foreground text-sm py-4">
              Aucune activité récente
            </div>
            
            <div class="text-xs text-muted-foreground">
              <div class="flex items-center gap-2">
                <div 
                  class="w-2 h-2 rounded-full"
                  :class="autoRefresh ? 'bg-green-500' : 'bg-gray-400'"
                />
                <span>
                  {{ autoRefresh ? 'Surveillance active' : 'Surveillance en pause' }}
                </span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  </div>
</template>