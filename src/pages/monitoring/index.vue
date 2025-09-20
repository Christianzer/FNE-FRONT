<script setup lang="ts">
import { 
  AlertCircle, 
  CheckCircle, 
  RefreshCw, 
  ShieldCheck, 
  Wifi, 
  Database,
  Activity,
  Settings,
  BarChart3,
  Clock,
  AlertTriangle,
  Server
} from 'lucide-vue-next'
import { format } from 'date-fns'
import { fr } from 'date-fns/locale'

import Page from '@/components/global-layout/basic-page.vue'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Progress } from '@/components/ui/progress'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'

import { useConnectionStatus } from '@/composables/use-connection-status'
import { useFneStatsQuery, useFneConfigurationQuery, useFneInfoQuery } from '@/services/api/fne.api'
import { useFileWatcherStatusQuery } from '@/services/api/file-watcher.api'
import { useInvoiceStatisticsQuery } from '@/services/api/invoices.api'

const activeTab = ref('overview')

// Use the connection status composable
const {
  sandboxMode,
  connectionTest,
  tokenValidation,
  fneHealthStatus,
  apiHealth,
  isTestingConnection,
  isValidatingToken,
  isLoadingFneHealth,
  isLoadingApiHealth,
  overallStatus,
  statusSummary,
  connectionDetails,
  systemAlerts,
  testConnection,
  testToken,
  refreshAll,
  toggleSandboxMode
} = useConnectionStatus()

// Additional queries for enhanced monitoring
const { data: fileWatcherStatus, isLoading: isLoadingWatcher, refetch: refetchWatcher } = useFileWatcherStatusQuery()
const { data: fneStats, isLoading: isLoadingFneStats, refetch: refetchFneStats } = useFneStatsQuery()
const { data: invoiceStats, isLoading: isLoadingInvoiceStats, refetch: refetchInvoiceStats } = useInvoiceStatisticsQuery()
const { data: fneConfiguration, isLoading: isLoadingConfig, refetch: refetchConfig } = useFneConfigurationQuery()
const { data: fneInfo, isLoading: isLoadingFneInfo, refetch: refetchFneInfo } = useFneInfoQuery()

// Auto-refresh functionality
let refreshInterval: NodeJS.Timeout | null = null

const handleRefreshAll = async () => {
  await Promise.all([
    refreshAll(),
    refetchWatcher(),
    refetchFneStats(),
    refetchInvoiceStats(),
    refetchConfig(),
    refetchFneInfo()
  ])
}

onMounted(() => {
  // Auto-refresh every 60 seconds for overview tab
  refreshInterval = setInterval(() => {
    if (activeTab.value === 'overview') {
      refreshAll()
      refetchFneStats()
      refetchInvoiceStats()
    }
  }, 60000)
})

onUnmounted(() => {
  if (refreshInterval) {
    clearInterval(refreshInterval)
  }
})
</script>

<template>
  <Page
    title="Monitoring FNE"
    description="Surveillance et test des connexions API FNE"
    sticky
  >
    <template #actions>
      <div class="flex items-center gap-3">
        <!-- Indicateur de statut global -->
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
              'bg-blue-500': statusSummary.color === 'blue'
            }"
          />
          {{ statusSummary.label }}
        </Badge>
        
        <Button
          :disabled="isTestingConnection || isValidatingToken || isLoadingFneHealth || isLoadingApiHealth"
          variant="outline"
          size="sm"
          @click="handleRefreshAll"
        >
          <RefreshCw class="w-4 h-4 mr-2" />
          Actualiser Tout
        </Button>
      </div>
    </template>

    <!-- Alertes système -->
    <div v-if="systemAlerts.length" class="space-y-2 mb-6">
      <Alert 
        v-for="alert in systemAlerts.slice(0, 3)" 
        :key="alert.title"
        :variant="alert.type === 'critical' ? 'destructive' : 'default'"
      >
        <AlertTriangle class="h-4 w-4" />
        <AlertTitle>{{ alert.title }}</AlertTitle>
        <AlertDescription>{{ alert.message }}</AlertDescription>
      </Alert>
    </div>

    <Tabs v-model="activeTab" class="w-full">
      <TabsList>
        <TabsTrigger value="overview">
          <Activity class="w-4 h-4 mr-2" />
          Vue d'ensemble
        </TabsTrigger>
        <TabsTrigger value="connections">
          <Wifi class="w-4 h-4 mr-2" />
          Connexions
        </TabsTrigger>
        <TabsTrigger value="performance">
          <BarChart3 class="w-4 h-4 mr-2" />
          Performance
        </TabsTrigger>
        <TabsTrigger value="configuration">
          <Settings class="w-4 h-4 mr-2" />
          Configuration
        </TabsTrigger>
      </TabsList>

      <!-- Vue d'ensemble -->
      <TabsContent value="overview" class="space-y-6">
        <!-- Métriques système principales -->
        <div class="grid gap-4 md:grid-cols-4">
          <Card>
            <CardHeader class="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle class="text-sm font-medium">Base de Données</CardTitle>
              <Database class="h-4 w-4" :class="connectionDetails.database.status === 'connected' ? 'text-green-500' : 'text-red-500'" />
            </CardHeader>
            <CardContent>
              <div class="text-2xl font-bold">
                {{ connectionDetails.database.status === 'connected' ? 'Connectée' : 'Déconnectée' }}
              </div>
              <div v-if="connectionDetails.database.poolStats" class="text-xs text-muted-foreground">
                {{ connectionDetails.database.poolStats.borrowed || 0 }}/{{ connectionDetails.database.poolStats.size || 0 }} actives
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader class="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle class="text-sm font-medium">API FNE</CardTitle>
              <Server class="h-4 w-4" :class="connectionDetails.fneApi.status === 'connected' ? 'text-green-500' : 'text-red-500'" />
            </CardHeader>
            <CardContent>
              <div class="text-2xl font-bold">
                {{ connectionDetails.fneApi.status === 'connected' ? 'En Ligne' : 'Hors Ligne' }}
              </div>
              <div v-if="connectionDetails.fneApi.responseTime" class="text-xs text-muted-foreground">
                {{ connectionDetails.fneApi.responseTime }}ms
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader class="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle class="text-sm font-medium">Factures Traitées</CardTitle>
              <CheckCircle class="h-4 w-4 text-blue-500" />
            </CardHeader>
            <CardContent>
              <div class="text-2xl font-bold">{{ fneStats?.processedInvoices || 0 }}</div>
              <div class="text-xs text-muted-foreground">
                {{ fneStats?.certifiedInvoices || 0 }} certifiées
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader class="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle class="text-sm font-medium">Erreurs Actives</CardTitle>
              <AlertTriangle class="h-4 w-4" :class="(fneStats?.errorInvoices || 0) > 0 ? 'text-red-500' : 'text-gray-400'" />
            </CardHeader>
            <CardContent>
              <div class="text-2xl font-bold" :class="(fneStats?.errorInvoices || 0) > 0 ? 'text-red-600' : ''">
                {{ fneStats?.errorInvoices || 0 }}
              </div>
              <div class="text-xs text-muted-foreground">
                {{ fneStats?.pendingInvoices || 0 }} en attente
              </div>
            </CardContent>
          </Card>
        </div>
      </TabsContent>

      <!-- Connexions -->
      <TabsContent value="connections" class="space-y-6">
        <div class="grid gap-6 md:grid-cols-2">
      <!-- API Health Status -->
      <Card>
        <CardHeader>
          <CardTitle class="flex items-center gap-2">
            <Wifi class="w-5 h-5" />
            Statut de l'API
          </CardTitle>
          <CardDescription>
            Vérification de la santé de l'API backend
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div v-if="isLoadingHealth" class="space-y-3">
            <Skeleton class="h-4 w-full" />
            <Skeleton class="h-4 w-3/4" />
          </div>
          <div v-else-if="health" class="space-y-3">
            <div class="flex items-center justify-between">
              <span class="text-sm font-medium">Service:</span>
              <Badge variant="default">
                {{ health.service }}
              </Badge>
            </div>
            <div class="flex items-center justify-between">
              <span class="text-sm font-medium">Version:</span>
              <code class="bg-muted px-2 py-1 rounded text-xs">{{ health.version }}</code>
            </div>
            <div class="flex items-center justify-between">
              <span class="text-sm font-medium">Status:</span>
              <Badge :variant="health.status === 'OK' ? 'default' : 'destructive'">
                <CheckCircle v-if="health.status === 'OK'" class="w-3 h-3 mr-1" />
                <AlertCircle v-else class="w-3 h-3 mr-1" />
                {{ health.status }}
              </Badge>
            </div>
          </div>
          <div v-else class="text-center text-muted-foreground py-4">
            Impossible de charger le statut
          </div>
        </CardContent>
      </Card>

      <!-- FNE Token Validation -->
      <Card>
        <CardHeader>
          <CardTitle class="flex items-center gap-2">
            <ShieldCheck class="w-5 h-5" />
            Validation Token FNE
          </CardTitle>
          <CardDescription>
            Vérification de la validité du token API FNE
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div v-if="isValidatingToken" class="space-y-3">
            <Skeleton class="h-4 w-full" />
            <Skeleton class="h-4 w-1/2" />
          </div>
          <div v-else-if="tokenValidation" class="space-y-3">
            <div class="flex items-center justify-between">
              <span class="text-sm font-medium">Token:</span>
              <Badge :variant="tokenValidation.valid ? 'default' : 'destructive'">
                <CheckCircle v-if="tokenValidation.valid" class="w-3 h-3 mr-1" />
                <AlertCircle v-else class="w-3 h-3 mr-1" />
                {{ tokenValidation.valid ? 'Valide' : 'Invalide' }}
              </Badge>
            </div>
            <p class="text-sm text-muted-foreground">
              {{ tokenValidation.message }}
            </p>
            <Button
              variant="outline"
              size="sm"
              :loading="isValidatingToken"
              class="w-full"
              @click="refetchToken"
            >
              Revalider
            </Button>
          </div>
        </CardContent>
      </Card>

      <!-- FNE Connection Test -->
      <Card>
        <CardHeader>
          <CardTitle class="flex items-center gap-2">
            <Wifi class="w-5 h-5" />
            Test Connexion FNE
          </CardTitle>
          <CardDescription>
            Test de connectivité avec l'API FNE
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div class="space-y-4">
            <div class="flex items-center gap-2">
              <label class="text-sm font-medium">Mode:</label>
              <Button
                :variant="sandboxMode ? 'default' : 'outline'"
                size="sm"
                @click="sandboxMode = !sandboxMode"
              >
                {{ sandboxMode ? 'Sandbox' : 'Production' }}
              </Button>
            </div>

            <div v-if="isTestingConnection" class="space-y-3">
              <Skeleton class="h-4 w-full" />
              <Skeleton class="h-4 w-1/2" />
            </div>
            <div v-else-if="connectionTest" class="space-y-3">
              <div class="flex items-center justify-between">
                <span class="text-sm font-medium">Connexion:</span>
                <Badge :variant="connectionTest.success ? 'default' : 'destructive'">
                  <CheckCircle v-if="connectionTest.success" class="w-3 h-3 mr-1" />
                  <AlertCircle v-else class="w-3 h-3 mr-1" />
                  {{ connectionTest.success ? 'OK' : 'Échec' }}
                </Badge>
              </div>
              <p class="text-sm text-muted-foreground">
                {{ connectionTest.message }}
              </p>
            </div>

            <Button
              :loading="isTestingConnection"
              size="sm"
              class="w-full"
              @click="refetchConnection"
            >
              Tester la Connexion
            </Button>
          </div>
        </CardContent>
      </Card>

      <!-- File Watcher Status -->
      <Card>
        <CardHeader>
          <CardTitle class="flex items-center gap-2">
            <Wifi class="w-5 h-5" />
            Surveillance Fichiers
          </CardTitle>
          <CardDescription>
            Statut du monitoring des répertoires
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div v-if="isLoadingWatcher" class="space-y-3">
            <Skeleton class="h-4 w-full" />
            <Skeleton class="h-4 w-3/4" />
          </div>
          <div v-else-if="fileWatcherStatus" class="space-y-3">
            <div class="flex items-center justify-between">
              <span class="text-sm font-medium">Status:</span>
              <Badge :variant="fileWatcherStatus.isWatching ? 'default' : 'destructive'">
                {{ fileWatcherStatus.isWatching ? 'Actif' : 'Inactif' }}
              </Badge>
            </div>
            <div class="space-y-1">
              <span class="text-sm font-medium">Répertoire:</span>
              <code class="block bg-muted px-2 py-1 rounded text-xs break-all">
                {{ fileWatcherStatus.watchDirectory }}
              </code>
            </div>
            <div v-if="fileWatcherStatus.processingFiles?.length">
              <span class="text-sm font-medium">Fichiers en cours:</span>
              <div class="mt-2 space-y-1">
                <Badge
                  v-for="file in fileWatcherStatus.processingFiles"
                  :key="file"
                  variant="secondary"
                  class="mr-1 mb-1"
                >
                  {{ file }}
                </Badge>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
        </div>
        </TabsContent>

        <!-- Performance -->
        <TabsContent value="performance" class="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Performances Système</CardTitle>
              <CardDescription>Métriques de performance de l'API FNE</CardDescription>
            </CardHeader>
            <CardContent>
              <div v-if="isLoadingFneHealth" class="space-y-3">
                <Skeleton class="h-4 w-full" />
                <Skeleton class="h-4 w-3/4" />
              </div>
              <div v-else class="space-y-4">
                <div class="grid gap-4 md:grid-cols-3">
                  <div class="text-center p-4 rounded-lg border">
                    <div class="text-2xl font-bold" :class="connectionDetails.fneApi.responseTime > 1000 ? 'text-red-600' : 'text-green-600'">
                      {{ connectionDetails.fneApi.responseTime || 0 }}ms
                    </div>
                    <div class="text-sm text-muted-foreground">Temps de réponse API</div>
                  </div>
                  <div class="text-center p-4 rounded-lg border">
                    <div class="text-2xl font-bold text-blue-600">
                      {{ connectionDetails.database.poolStats?.size || 0 }}
                    </div>
                    <div class="text-sm text-muted-foreground">Pool de connexions</div>
                  </div>
                  <div class="text-center p-4 rounded-lg border">
                    <div class="text-2xl font-bold text-purple-600">
                      {{ connectionDetails.fneApi.environment || 'N/A' }}
                    </div>
                    <div class="text-sm text-muted-foreground">Environnement</div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card v-if="fneStats">
            <CardHeader>
              <CardTitle>Statistiques de traitement</CardTitle>
              <CardDescription>Performance du traitement des factures FNE</CardDescription>
            </CardHeader>
            <CardContent>
              <div class="grid gap-4 md:grid-cols-2">
                <div>
                  <div class="text-sm font-medium text-muted-foreground mb-2">Taux de succès</div>
                  <Progress 
                    :value="fneStats.processedInvoices > 0 ? (fneStats.certifiedInvoices / fneStats.processedInvoices * 100) : 0" 
                    class="h-3"
                  />
                  <div class="text-xs text-muted-foreground mt-1">
                    {{ fneStats.certifiedInvoices }}/{{ fneStats.processedInvoices }} factures certifiées
                  </div>
                </div>
                <div>
                  <div class="text-sm font-medium text-muted-foreground mb-2">Taux d'erreur</div>
                  <Progress 
                    :value="fneStats.processedInvoices > 0 ? (fneStats.errorInvoices / fneStats.processedInvoices * 100) : 0" 
                    class="h-3 bg-red-100"
                  />
                  <div class="text-xs text-muted-foreground mt-1">
                    {{ fneStats.errorInvoices }}/{{ fneStats.processedInvoices }} factures en erreur
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <!-- Configuration -->
        <TabsContent value="configuration" class="space-y-6">
          <div class="grid gap-6 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Configuration API</CardTitle>
                <CardDescription>Paramètres de l'API FNE</CardDescription>
              </CardHeader>
              <CardContent>
                <div v-if="isLoadingConfig" class="space-y-3">
                  <Skeleton class="h-4 w-full" />
                  <Skeleton class="h-4 w-2/3" />
                </div>
                <div v-else-if="fneConfiguration" class="space-y-3">
                  <div class="flex justify-between items-center">
                    <span class="text-sm font-medium">URL API:</span>
                    <code class="text-xs bg-muted px-2 py-1 rounded">{{ fneConfiguration.api_url || 'Non configuré' }}</code>
                  </div>
                  <div class="flex justify-between items-center">
                    <span class="text-sm font-medium">Environnement:</span>
                    <Badge :variant="fneConfiguration.sandbox ? 'secondary' : 'default'">
                      {{ fneConfiguration.environment || (fneConfiguration.sandbox ? 'Sandbox' : 'Production') }}
                    </Badge>
                  </div>
                </div>
                <div v-else class="text-center text-muted-foreground py-4">
                  Configuration non disponible
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Informations Système</CardTitle>
                <CardDescription>Version et informations de l'API</CardDescription>
              </CardHeader>
              <CardContent>
                <div v-if="isLoadingFneInfo" class="space-y-3">
                  <Skeleton class="h-4 w-full" />
                  <Skeleton class="h-4 w-1/2" />
                </div>
                <div v-else-if="fneInfo" class="space-y-3">
                  <div class="flex justify-between items-center">
                    <span class="text-sm font-medium">Version:</span>
                    <span class="text-sm">{{ fneInfo.version || 'N/A' }}</span>
                  </div>
                  <div class="flex justify-between items-center">
                    <span class="text-sm font-medium">Service:</span>
                    <span class="text-sm">{{ fneInfo.service || 'FNE API' }}</span>
                  </div>
                </div>
                <div v-else class="text-center text-muted-foreground py-4">
                  Informations non disponibles
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
  </Page>
</template>
