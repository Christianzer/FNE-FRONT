<script lang="ts" setup>
import { AlertTriangle, Pause, Play, RefreshCw, TrendingUp } from 'lucide-vue-next'

import Page from '@/components/global-layout/basic-page.vue'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Switch } from '@/components/ui/switch'
import { useConnectionStatus } from '@/composables/use-connection-status'
import { useDashboardStats } from '@/composables/use-dashboard-stats'

import OverviewContent from './components/overview-content.vue'
import RealTimeStats from './components/real-time-stats.vue'
import StatisticsCards from './components/statistics-cards.vue'

const {
  stats,
  isLoading: isLoadingStats,
  overallMetrics,
  statusDistribution,
  autoRefresh,
  fetchStats,
  startAutoRefresh,
  stopAutoRefresh,
} = useDashboardStats()

const { overallStatus, statusSummary, systemAlerts } = useConnectionStatus()

const tabs = ref([
  { name: 'Vue d\'ensemble', value: 'overview' },
  { name: 'Statistiques', value: 'statistics' },
  { name: 'Temps Réel', value: 'realtime' },
])

const activeTab = ref(tabs.value[0].value)

async function handleRefresh() {
  await fetchStats()
}

function toggleAutoRefresh() {
  if (autoRefresh.value) {
    stopAutoRefresh()
  }
  else {
    startAutoRefresh(5 * 60 * 1000) // Refresh every 30 seconds
  }
}

onMounted(() => {
  fetchStats()
})

onUnmounted(() => {
  stopAutoRefresh()
})
</script>

<template>
  <Page
    title="Vue d'ensemble"
    description="Vue d'ensemble de la certification des factures électroniques"
    sticky
  >
    <template #actions>
      <div class="flex items-center gap-3">
        <!-- Status global -->
        <Badge
          :variant="statusSummary.color === 'green' ? 'default' : statusSummary.color === 'red' ? 'destructive' : 'secondary'"
          class="flex items-center gap-1"
        >
          <div
            class="w-2 h-2 rounded-full"
            :class="{
              'bg-green-500': statusSummary.color === 'green',
              'bg-red-500': statusSummary.color === 'red',
              'bg-orange-500': statusSummary.color === 'orange',
              'bg-blue-500': statusSummary.color === 'blue',
            }"
          />
          {{ statusSummary.label }}
        </Badge>

        <!-- Auto-refresh toggle -->
        <div class="flex items-center gap-2">
          <component
            :is="autoRefresh ? Pause : Play"
            class="w-4 h-4"
            :class="autoRefresh ? 'text-orange-500' : 'text-green-500'"
          />
          <Switch
            :checked="autoRefresh"
            aria-label="Actualisation automatique"
            @update:checked="toggleAutoRefresh"
          />
          <span class="text-sm text-muted-foreground">Auto</span>
        </div>

        <Button
          :disabled="isLoadingStats"
          variant="outline"
          size="sm"
          @click="handleRefresh"
        >
          <RefreshCw class="w-4 h-4 mr-2" :class="{ 'animate-spin': isLoadingStats }" />
          Actualiser
        </Button>
      </div>
    </template>

    <!-- System Alerts -->
    <div v-if="systemAlerts.length" class="space-y-2 mb-6">
      <div
        v-for="alert in systemAlerts.slice(0, 3)"
        :key="alert.title"
        class="flex items-start gap-3 p-3 rounded-lg border"
        :class="{
          'bg-red-50 border-red-200 text-red-800': alert.type === 'critical',
          'bg-orange-50 border-orange-200 text-orange-800': alert.type === 'warning',
        }"
      >
        <AlertTriangle class="w-4 h-4 mt-0.5 flex-shrink-0" />
        <div>
          <div class="font-medium">
            {{ alert.title }}
          </div>
          <div class="text-sm opacity-90">
            {{ alert.message }}
          </div>
        </div>
      </div>
    </div>

    <!-- Quick Metrics -->
    <div v-if="overallMetrics" class="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
      <Card>
        <CardContent class="p-4">
          <div class="flex items-center justify-between">
            <div class="text-sm font-medium text-muted-foreground">
              Taux de traitement
            </div>
            <TrendingUp class="w-4 h-4 text-blue-500" />
          </div>
          <div class="text-2xl font-bold">
            {{ overallMetrics.processedRate }}%
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent class="p-4">
          <div class="flex items-center justify-between">
            <div class="text-sm font-medium text-muted-foreground">
              Taux de certification
            </div>
            <TrendingUp class="w-4 h-4 text-green-500" />
          </div>
          <div class="text-2xl font-bold">
            {{ overallMetrics.certificationRate }}%
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent class="p-4">
          <div class="flex items-center justify-between">
            <div class="text-sm font-medium text-muted-foreground">
              Taux d'erreur
            </div>
            <TrendingUp
              class="w-4 h-4"
              :class="overallMetrics.errorRate > 5 ? 'text-red-500' : 'text-gray-400'"
            />
          </div>
          <div
            class="text-2xl font-bold"
            :class="overallMetrics.errorRate > 5 ? 'text-red-600' : ''"
          >
            {{ overallMetrics.errorRate }}%
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent class="p-4">
          <div class="flex items-center justify-between">
            <div class="text-sm font-medium text-muted-foreground">
              En attente
            </div>
            <AlertTriangle
              class="w-4 h-4"
              :class="overallMetrics.pendingCount > 0 ? 'text-orange-500' : 'text-gray-400'"
            />
          </div>
          <div
            class="text-2xl font-bold"
            :class="overallMetrics.pendingCount > 0 ? 'text-orange-600' : ''"
          >
            {{ overallMetrics.pendingCount }}
          </div>
        </CardContent>
      </Card>
    </div>

    <UiTabs v-model="activeTab" class="w-full">
      <UiTabsList>
        <UiTabsTrigger
          v-for="tab in tabs" :key="tab.value"
          :value="tab.value"
        >
          {{ tab.name }}
        </UiTabsTrigger>
      </UiTabsList>

      <UiTabsContent value="overview" class="space-y-6">
        <StatisticsCards :statistics="stats?.invoices" :loading="isLoadingStats" />
        <div class="grid gap-6 md:grid-cols-2">
          <OverviewContent :statistics="stats?.invoices" />
        </div>
      </UiTabsContent>

      <UiTabsContent value="statistics" class="space-y-6">
        <StatisticsCards :statistics="stats?.invoices" :loading="isLoadingStats" />

        <!-- Distribution des statuts -->
        <Card>
          <CardHeader>
            <CardTitle>Distribution des statuts</CardTitle>
            <CardDescription>Répartition des factures par statut FNE</CardDescription>
          </CardHeader>
          <CardContent>
            <div class="space-y-3">
              <div
                v-for="status in statusDistribution"
                :key="status.label"
                class="flex items-center justify-between p-3 rounded-lg border"
              >
                <div class="flex items-center gap-3">
                  <div
                    class="w-3 h-3 rounded-full"
                    :class="`bg-${status.color}-500`"
                  />
                  <span class="font-medium">{{ status.label }}</span>
                </div>
                <span class="text-lg font-semibold">{{ status.value }}</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </UiTabsContent>

      <UiTabsContent value="realtime" class="space-y-6">
        <RealTimeStats
          :fne-stats="stats?.fne"
          :invoice-stats="stats?.invoices"
          :loading="isLoadingStats"
          :auto-refresh="autoRefresh"
        />
      </UiTabsContent>
    </UiTabs>
  </Page>
</template>

<style>

</style>
