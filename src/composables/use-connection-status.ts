import { computed, readonly, ref } from 'vue'

import { useFneConnectionTestQuery, useFneHealthStatusQuery, useFneTokenValidationQuery } from '@/services/api/fne.api'
import { useHealthQuery } from '@/services/api/health.api'

export function useConnectionStatus() {
  const sandboxMode = ref(false)
  const lastTestTime = ref<Date | null>(null)

  // Queries
  const {
    data: connectionTest,
    isLoading: isTestingConnection,
    refetch: refetchConnection,
    error: connectionError,
  } = useFneConnectionTestQuery(sandboxMode.value)

  const {
    data: tokenValidation,
    isLoading: isValidatingToken,
    refetch: refetchToken,
    error: tokenError,
  } = useFneTokenValidationQuery()

  const {
    data: fneHealthStatus,
    isLoading: isLoadingFneHealth,
    refetch: refetchFneHealth,
    error: fneHealthError,
  } = useFneHealthStatusQuery()

  const {
    data: apiHealth,
    isLoading: isLoadingApiHealth,
    refetch: refetchApiHealth,
    error: apiHealthError,
  } = useHealthQuery()

  // Status consolidé
  const overallStatus = computed(() => {
    if (isTestingConnection.value || isValidatingToken.value || isLoadingFneHealth.value) {
      return 'checking'
    }

    const dbConnected = fneHealthStatus.value?.database.connected
    const fneConnected = fneHealthStatus.value?.fneApi.connected
    const tokenValid = tokenValidation.value?.valid
    const connectionOk = connectionTest.value?.success

    if (dbConnected && fneConnected && tokenValid && connectionOk) {
      return 'healthy'
    }
    else if (!dbConnected || !fneConnected) {
      return 'critical'
    }
    else {
      return 'warning'
    }
  })

  const statusSummary = computed(() => {
    const status = overallStatus.value

    const summaries = {
      healthy: {
        label: 'Système Opérationnel',
        color: 'green',
        description: 'Toutes les connexions sont fonctionnelles',
      },
      warning: {
        label: 'Attention Requise',
        color: 'orange',
        description: 'Certains services nécessitent une attention',
      },
      critical: {
        label: 'Problème Critique',
        color: 'red',
        description: 'Services essentiels non disponibles',
      },
      checking: {
        label: 'Vérification...',
        color: 'blue',
        description: 'Test des connexions en cours',
      },
    }

    return summaries[status as keyof typeof summaries] || summaries.checking
  })

  const connectionDetails = computed(() => ({
    api: {
      status: apiHealth.value?.status === 'OK' ? 'connected' : 'disconnected',
      version: apiHealth.value?.version,
      service: apiHealth.value?.service,
      error: apiHealthError.value?.message,
    },
    database: {
      status: fneHealthStatus.value?.database.connected ? 'connected' : 'disconnected',
      poolStats: fneHealthStatus.value?.database.poolStats,
      error: fneHealthError.value?.message,
    },
    fneApi: {
      status: fneHealthStatus.value?.fneApi.connected ? 'connected' : 'disconnected',
      environment: fneHealthStatus.value?.fneApi.environment,
      responseTime: fneHealthStatus.value?.fneApi.responseTime,
      error: connectionError.value?.message,
    },
    token: {
      status: tokenValidation.value?.valid ? 'valid' : 'invalid',
      message: tokenValidation.value?.message,
      error: tokenError.value?.message,
    },
  }))

  const systemAlerts = computed(() => {
    const alerts = []

    if (!fneHealthStatus.value?.database.connected) {
      alerts.push({
        type: 'critical',
        title: 'Base de données déconnectée',
        message: 'Impossible d\'accéder à la base de données Sage',
      })
    }

    if (!fneHealthStatus.value?.fneApi.connected) {
      alerts.push({
        type: 'critical',
        title: 'API FNE inaccessible',
        message: 'La connexion à l\'API FNE est interrompue',
      })
    }

    if (!tokenValidation.value?.valid) {
      alerts.push({
        type: 'warning',
        title: 'Token invalide',
        message: 'Le token d\'authentification FNE doit être renouvelé',
      })
    }

    if (fneHealthStatus.value?.fneApi.responseTime && fneHealthStatus.value.fneApi.responseTime > 3000) {
      alerts.push({
        type: 'warning',
        title: 'Performances dégradées',
        message: `Temps de réponse élevé: ${fneHealthStatus.value.fneApi.responseTime}ms`,
      })
    }

    return alerts
  })

  // Actions
  const testConnection = async (sandbox = false) => {
    sandboxMode.value = sandbox
    lastTestTime.value = new Date()
    return await refetchConnection()
  }

  const testToken = async () => {
    lastTestTime.value = new Date()
    return await refetchToken()
  }

  const refreshAll = async () => {
    lastTestTime.value = new Date()
    await Promise.all([
      refetchConnection(),
      refetchToken(),
      refetchFneHealth(),
      refetchApiHealth(),
    ])
  }

  const toggleSandboxMode = () => {
    sandboxMode.value = !sandboxMode.value
    return testConnection(sandboxMode.value)
  }

  return {
    // State
    sandboxMode: readonly(sandboxMode),
    lastTestTime: readonly(lastTestTime),

    // Data
    connectionTest: readonly(connectionTest),
    tokenValidation: readonly(tokenValidation),
    fneHealthStatus: readonly(fneHealthStatus),
    apiHealth: readonly(apiHealth),

    // Loading states
    isTestingConnection: readonly(isTestingConnection),
    isValidatingToken: readonly(isValidatingToken),
    isLoadingFneHealth: readonly(isLoadingFneHealth),
    isLoadingApiHealth: readonly(isLoadingApiHealth),

    // Computed status
    overallStatus,
    statusSummary,
    connectionDetails,
    systemAlerts,

    // Actions
    testConnection,
    testToken,
    refreshAll,
    toggleSandboxMode,
  }
}
