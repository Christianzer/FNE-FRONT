import { ref, computed, readonly } from 'vue'
import { useFneStatsQuery } from '@/services/api/fne.api'
import { useInvoiceStatisticsQuery } from '@/services/api/invoices.api'
import type { FneStats, InvoiceStatistics } from '@/types/api'

export const useDashboardStats = () => {
  const dateFrom = ref<string>()
  const dateTo = ref<string>()
  const autoRefresh = ref(false)
  let refreshInterval: NodeJS.Timeout | null = null

  // Queries avec dates dynamiques
  const { 
    data: fneStats, 
    isLoading: isLoadingFne, 
    refetch: refetchFneStats, 
    error: fneError 
  } = useFneStatsQuery(dateFrom.value, dateTo.value)

  const { 
    data: invoiceStats, 
    isLoading: isLoadingInvoices, 
    refetch: refetchInvoiceStats, 
    error: invoiceError 
  } = useInvoiceStatisticsQuery()

  const stats = computed(() => ({
    fne: fneStats.value,
    invoices: invoiceStats.value
  }))

  const isLoading = computed(() => isLoadingFne.value || isLoadingInvoices.value)
  const hasError = computed(() => !!fneError.value || !!invoiceError.value)

  // Métriques calculées
  const overallMetrics = computed(() => {
    if (!fneStats.value || !invoiceStats.value) return null

    const totalInvoices = invoiceStats.value.total
    const processedRate = totalInvoices > 0 
      ? (fneStats.value.processedInvoices / totalInvoices * 100).toFixed(1)
      : '0'

    const certificationRate = fneStats.value.processedInvoices > 0
      ? (fneStats.value.certifiedInvoices / fneStats.value.processedInvoices * 100).toFixed(1)
      : '0'

    const errorRate = fneStats.value.processedInvoices > 0
      ? (fneStats.value.errorInvoices / fneStats.value.processedInvoices * 100).toFixed(1)
      : '0'

    return {
      totalInvoices,
      processedRate: Number(processedRate),
      certificationRate: Number(certificationRate),
      errorRate: Number(errorRate),
      hasActiveErrors: fneStats.value.errorInvoices > 0,
      pendingCount: fneStats.value.pendingInvoices
    }
  })

  const statusDistribution = computed(() => {
    if (!invoiceStats.value) return []

    return [
      { label: 'Non traités', value: invoiceStats.value.total - invoiceStats.value.pending, color: 'gray' },
      { label: 'En attente', value: invoiceStats.value.pending, color: 'orange' },
      { label: 'Certifiés', value: invoiceStats.value.certified, color: 'green' },
      { label: 'Erreurs', value: invoiceStats.value.error, color: 'red' }
    ]
  })

  const fetchStats = async () => {
    await Promise.all([
      refetchFneStats(),
      refetchInvoiceStats()
    ])
  }

  const setDateRange = (from?: string, to?: string) => {
    dateFrom.value = from
    dateTo.value = to
    return fetchStats()
  }

  const clearDateFilter = () => {
    dateFrom.value = undefined
    dateTo.value = undefined
    return fetchStats()
  }

  const startAutoRefresh = (intervalMs = 30000) => {
    if (refreshInterval) {
      clearInterval(refreshInterval)
    }
    
    autoRefresh.value = true
    refreshInterval = setInterval(() => {
      fetchStats()
    }, intervalMs)
  }

  const stopAutoRefresh = () => {
    if (refreshInterval) {
      clearInterval(refreshInterval)
      refreshInterval = null
    }
    autoRefresh.value = false
  }

  // Nettoyage
  const cleanup = () => {
    stopAutoRefresh()
  }

  return {
    // State
    stats: readonly(stats),
    isLoading,
    hasError,
    autoRefresh: readonly(autoRefresh),
    dateFrom: readonly(dateFrom),
    dateTo: readonly(dateTo),
    
    // Computed metrics
    overallMetrics,
    statusDistribution,
    
    // Actions
    fetchStats,
    setDateRange,
    clearDateFilter,
    startAutoRefresh,
    stopAutoRefresh,
    cleanup
  }
}