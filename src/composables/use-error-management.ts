import { ref, computed, readonly } from 'vue'
import { useFneErrorInvoicesQuery, useRetryInvoiceMutation, useFneInvoiceLogsQuery } from '@/services/api/fne.api'
import type { FneErrorInvoice, FneInvoiceLogs } from '@/types/api'

export const useErrorManagement = () => {
  const selectedInvoice = ref<string | null>(null)
  const retryReason = ref('')
  const viewLogsFor = ref<string | null>(null)
  
  // Queries
  const { 
    data: errorInvoices, 
    isLoading: isLoadingErrors, 
    refetch: refetchErrors,
    error: errorQueryError 
  } = useFneErrorInvoicesQuery(100)

  const { 
    data: invoiceLogs, 
    isLoading: isLoadingLogs,
    refetch: refetchLogs
  } = useFneInvoiceLogsQuery(viewLogsFor.value || '')

  const retryMutation = useRetryInvoiceMutation()

  // Computed
  const errorsByType = computed(() => {
    if (!errorInvoices.value) return {}

    return errorInvoices.value.reduce((acc, invoice) => {
      const errorType = invoice.DO_FNE_ErrorMessage?.split(':')[0] || 'Unknown'
      if (!acc[errorType]) {
        acc[errorType] = []
      }
      acc[errorType].push(invoice)
      return acc
    }, {} as Record<string, FneErrorInvoice[]>)
  })

  const errorStats = computed(() => {
    if (!errorInvoices.value) return null

    const total = errorInvoices.value.length
    const highRetryCount = errorInvoices.value.filter(inv => inv.DO_FNE_RetryCount > 2).length
    const recentErrors = errorInvoices.value.filter(inv => {
      const lastAttempt = new Date(inv.DO_FNE_LastAttempt)
      const yesterday = new Date()
      yesterday.setDate(yesterday.getDate() - 1)
      return lastAttempt > yesterday
    }).length

    return {
      total,
      highRetryCount,
      recentErrors,
      errorTypes: Object.keys(errorsByType.value).length
    }
  })

  const canRetryInvoice = computed(() => {
    return selectedInvoice.value && !retryMutation.isPending
  })

  // Actions
  const retryInvoice = async (doPiece: string, reason?: string) => {
    try {
      const result = await retryMutation.mutateAsync({ 
        doPiece, 
        reason: reason || retryReason.value 
      })
      
      // Refresh error list after successful retry
      await refetchErrors()
      
      // Clear form if this was the selected invoice
      if (selectedInvoice.value === doPiece) {
        selectedInvoice.value = null
        retryReason.value = ''
      }

      return result
    } catch (error) {
      console.error('Erreur retry:', error)
      throw error
    }
  }

  const retryMultiple = async (doPieces: string[], reason?: string) => {
    const results = []
    
    for (const doPiece of doPieces) {
      try {
        const result = await retryInvoice(doPiece, reason)
        results.push({ doPiece, success: true, result })
      } catch (error) {
        results.push({ doPiece, success: false, error })
      }
    }

    return results
  }

  const viewInvoiceLogs = (doPiece: string) => {
    viewLogsFor.value = doPiece
    return refetchLogs()
  }

  const clearLogsView = () => {
    viewLogsFor.value = null
  }

  const selectInvoiceForRetry = (doPiece: string) => {
    selectedInvoice.value = doPiece
    retryReason.value = ''
  }

  const clearSelection = () => {
    selectedInvoice.value = null
    retryReason.value = ''
  }

  const refreshErrors = () => {
    return refetchErrors()
  }

  const getErrorSeverity = (invoice: FneErrorInvoice): 'low' | 'medium' | 'high' => {
    if (invoice.DO_FNE_RetryCount > 5) return 'high'
    if (invoice.DO_FNE_RetryCount > 2) return 'medium'
    return 'low'
  }

  const formatLastAttempt = (dateString: string): string => {
    const date = new Date(dateString)
    const now = new Date()
    const diffMs = now.getTime() - date.getTime()
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60))
    const diffDays = Math.floor(diffHours / 24)

    if (diffDays > 0) {
      return `Il y a ${diffDays} jour${diffDays > 1 ? 's' : ''}`
    } else if (diffHours > 0) {
      return `Il y a ${diffHours} heure${diffHours > 1 ? 's' : ''}`
    } else {
      return 'Récemment'
    }
  }

  return {
    // State
    selectedInvoice: readonly(selectedInvoice),
    retryReason,
    viewLogsFor: readonly(viewLogsFor),
    
    // Data
    errorInvoices: readonly(errorInvoices),
    invoiceLogs: readonly(invoiceLogs),
    
    // Loading states
    isLoadingErrors: readonly(isLoadingErrors),
    isLoadingLogs: readonly(isLoadingLogs),
    isRetrying: readonly(retryMutation.isPending),
    
    // Computed
    errorsByType,
    errorStats,
    canRetryInvoice,
    
    // Actions
    retryInvoice,
    retryMultiple,
    viewInvoiceLogs,
    clearLogsView,
    selectInvoiceForRetry,
    clearSelection,
    refreshErrors,
    
    // Utils
    getErrorSeverity,
    formatLastAttempt
  }
}