import { ref, readonly, watch } from 'vue'
import { useSageInvoicesQuery } from '@/services/api/fne.api'
import type { SageInvoiceFilters, Invoice, PaginationInfo } from '@/types/api'

export const useInvoiceList = () => {
  const invoices = ref<Invoice[]>([])
  const pagination = ref<PaginationInfo | null>(null)
  const filters = ref<SageInvoiceFilters>({
    limit: 50,
    offset: 0
  })

  const { data, isLoading, refetch, error } = useSageInvoicesQuery(filters)

  // Watch data changes and update local state
  watch(data, (newData) => {
    if (newData) {
      invoices.value = newData.invoices
      pagination.value = newData.pagination
    }
  }, { immediate: true })

  const fetchInvoices = async (newFilters: SageInvoiceFilters = {}) => {
    try {
      filters.value = {
        limit: 50,
        offset: 0,
        ...newFilters
      }
      
      await refetch()
    } catch (err) {
      console.error('Erreur chargement factures:', err)
      throw err
    }
  }

  const resetFilters = () => {
    filters.value = {
      limit: 50,
      offset: 0
    }
    return fetchInvoices()
  }

  const goToPage = (page: number) => {
    if (!pagination.value) return
    
    const offset = (page - 1) * (filters.value.limit || 50)
    return fetchInvoices({
      ...filters.value,
      offset
    })
  }

  const changePageSize = (newLimit: number) => {
    return fetchInvoices({
      ...filters.value,
      limit: newLimit,
      offset: 0
    })
  }

  const searchByPiece = (doPiece: string) => {
    return fetchInvoices({
      ...filters.value,
      doPiece,
      offset: 0
    })
  }

  const filterByStatus = (fneStatus: number) => {
    return fetchInvoices({
      ...filters.value,
      fneStatus,
      offset: 0
    })
  }

  const filterByDateRange = (dateFrom?: string, dateTo?: string) => {
    return fetchInvoices({
      ...filters.value,
      dateFrom,
      dateTo,
      offset: 0
    })
  }

  return {
    // State
    invoices: readonly(invoices),
    pagination: readonly(pagination),
    filters: readonly(filters),
    loading: readonly(isLoading),
    isLoading: readonly(isLoading),
    error: readonly(error),
    
    // Actions
    fetchInvoices,
    resetFilters,
    goToPage,
    changePageSize,
    searchByPiece,
    filterByStatus,
    filterByDateRange
  }
}