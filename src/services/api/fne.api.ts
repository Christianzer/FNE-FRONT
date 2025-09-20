import type { AxiosError } from 'axios'
import type { Ref } from 'vue'

import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query'

import type {
  FneBatchProcessConfig,
  FneBatchProcessResult,
  FneConfiguration,
  FneConnectionTest,
  FneErrorInvoice,
  FneHealthStatus,
  FneInvoiceLogs,
  FnePreviewResult,
  FneProcessResult,
  FneStats,
  FneTokenValidation,
  FneValidationResult,
  InvoiceDetails,
  SageInvoiceFilters,
  SageInvoicesResponse,
} from '@/types/api'

import { useAxios } from '@/composables/use-axios'

// === TESTS ET VALIDATION ===

export function useFneConnectionTestQuery(sandbox = false) {
  const { axiosInstance } = useAxios()

  return useQuery<FneConnectionTest, AxiosError>({
    queryKey: ['fne-connection-test', sandbox],
    queryFn: async () => {
      const params = sandbox ? '?sandbox=true' : ''
      const { data } = await axiosInstance.get(`/api/fne/test-connection${params}`)
      return data.data
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
  })
}

export function useFneTokenValidationQuery() {
  const { axiosInstance } = useAxios()

  return useQuery<FneTokenValidation, AxiosError>({
    queryKey: ['fne-token-validation'],
    queryFn: async () => {
      const { data } = await axiosInstance.get('/api/fne/validate-token')
      return data.data
    },
    staleTime: 10 * 60 * 1000, // 10 minutes
  })
}

// === TRAITEMENT DES FACTURES ===

export function useProcessInvoiceMutation() {
  const { axiosInstance } = useAxios()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ doPiece, doType }: { doPiece: string, doType: number }) => {
      const { data } = await axiosInstance.post('/api/fne/process-invoice', {
        doPiece,
        doType,
      })
      return data.data as FneProcessResult
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sage-invoices'] })
      queryClient.invalidateQueries({ queryKey: ['invoice-statistics'] })
      queryClient.invalidateQueries({ queryKey: ['fne-stats'] })
      queryClient.invalidateQueries({ queryKey: ['fne-error-invoices'] })
    },
  })
}

export function useRetryInvoiceMutation() {
  const { axiosInstance } = useAxios()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ doPiece, reason }: { doPiece: string, reason?: string }) => {
      const { data } = await axiosInstance.post(`/api/fne/retry/${doPiece}`, {
        reason,
      })
      return data.data as FneProcessResult
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sage-invoices'] })
      queryClient.invalidateQueries({ queryKey: ['fne-error-invoices'] })
      queryClient.invalidateQueries({ queryKey: ['fne-stats'] })
    },
  })
}

export function useProcessPendingMutation() {
  const { axiosInstance } = useAxios()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (config: FneBatchProcessConfig) => {
      const { data } = await axiosInstance.post('/api/fne/process-pending', config)
      return data.data as FneBatchProcessResult
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sage-invoices'] })
      queryClient.invalidateQueries({ queryKey: ['invoice-statistics'] })
      queryClient.invalidateQueries({ queryKey: ['fne-stats'] })
      queryClient.invalidateQueries({ queryKey: ['sage-pending-invoices'] })
    },
  })
}

// === CONSULTATION DES DONNÉES ===

export function useFneStatsQuery(dateFrom?: string, dateTo?: string) {
  const { axiosInstance } = useAxios()

  return useQuery<FneStats, AxiosError>({
    queryKey: ['fne-stats', dateFrom, dateTo],
    queryFn: async () => {
      const params = new URLSearchParams()
      if (dateFrom)
        params.append('dateFrom', dateFrom)
      if (dateTo)
        params.append('dateTo', dateTo)

      const { data } = await axiosInstance.get(`/api/fne/stats?${params}`)
      return data.data
    },
    staleTime: 2 * 60 * 1000, // 2 minutes
  })
}

export function useFneErrorInvoicesQuery(limit = 100) {
  const { axiosInstance } = useAxios()

  return useQuery<FneErrorInvoice[], AxiosError>({
    queryKey: ['fne-error-invoices', limit],
    queryFn: async () => {
      const { data } = await axiosInstance.get(`/api/fne/errors?limit=${limit}`)
      return data.data
    },
    staleTime: 1 * 60 * 1000, // 1 minute
  })
}

export function useFneInvoiceLogsQuery(doPiece: string) {
  const { axiosInstance } = useAxios()

  return useQuery<FneInvoiceLogs[], AxiosError>({
    queryKey: ['fne-invoice-logs', doPiece],
    queryFn: async () => {
      const { data } = await axiosInstance.get(`/api/fne/logs/${doPiece}`)
      return data.data
    },
    enabled: !!doPiece,
  })
}

// === MONITORING ET CONFIGURATION ===

export function useFneHealthStatusQuery() {
  const { axiosInstance } = useAxios()

  return useQuery<FneHealthStatus, AxiosError>({
    queryKey: ['fne-health-status'],
    queryFn: async () => {
      const { data } = await axiosInstance.get('/health')
      return data
    },
    staleTime: 30 * 1000, // 30 secondes
    refetchInterval: 60 * 1000, // Actualise chaque minute
  })
}

export function useFneConfigurationQuery(key?: string) {
  const { axiosInstance } = useAxios()

  return useQuery<FneConfiguration, AxiosError>({
    queryKey: ['fne-configuration', key],
    queryFn: async () => {
      const params = key ? `?key=${key}` : ''
      const { data } = await axiosInstance.get(`/api/fne/config${params}`)
      return data.data
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
  })
}

// === IMPRESSION ET APERÇU ===

// usePrintInvoiceMutation.ts
export function usePrintInvoiceMutation() {
  const { axiosInstance } = useAxios()

  return useMutation({
    mutationFn: async ({ doPiece, format = 'pdf' }: { doPiece: string, format?: string }) => {
      const response = await axiosInstance.get(`/api/fne/print/${doPiece}`, {
        params: { format },
        responseType: 'blob', // ⬅️ important pour PDF
      })

      // Extraire le nom de fichier depuis l'entête Content-Disposition
      const contentDisposition = response.headers['content-disposition']
      let filename = `facture_${doPiece}.pdf`
      if (contentDisposition) {
        const match = contentDisposition.match(/filename="(.+)"/)
        if (match && match[1]) {
          filename = match[1]
        }
      }

      return {
        blob: response.data,
        filename,
      }
    },
  })
}

export function useBatchPrintMutation() {
  const { axiosInstance } = useAxios()

  return useMutation({
    mutationFn: async ({ doPieces, format = 'pdf' }: { doPieces: string[], format?: string }) => {
      const { data } = await axiosInstance.post('/api/fne/print/batch', {
        doPieces,
        format,
      })
      return data.data
    },
  })
}

export function useInvoicePreviewQuery(doPiece: string, format = 'html') {
  const { axiosInstance } = useAxios()

  return useQuery<FnePreviewResult, AxiosError>({
    queryKey: ['invoice-preview', doPiece, format],
    queryFn: async () => {
      const { data } = await axiosInstance.get(`/api/fne/preview/${doPiece}`, {
        params: { format },
      })
      return data.data
    },
    enabled: !!doPiece,
  })
}

// === RÉCUPÉRATION DES FACTURES SAGE ===

export function useSageInvoicesQuery(filters: Ref<SageInvoiceFilters>) {
  const { axiosInstance } = useAxios()

  return useQuery({
    queryKey: ['sage-invoices', filters],
    queryFn: async () => {
      const { data } = await axiosInstance.get('/api/sage/invoices', {
        params: filters.value,
      })
      return data.data as SageInvoicesResponse
    },
    staleTime: 2 * 60 * 1000, // 2 minutes
  })
}

export function useInvoiceDetailsQuery(doPiece: string) {
  const { axiosInstance } = useAxios()

  return useQuery({
    queryKey: ['invoice-details', doPiece],
    queryFn: async () => {
      const { data } = await axiosInstance.get(`/api/sage/invoice/${doPiece}`)
      return data.data as InvoiceDetails
    },
    enabled: !!doPiece,
    staleTime: 5 * 60 * 1000, // 5 minutes
  })
}

// === VALIDATION ===

export function useValidateInvoiceMutation() {
  const { axiosInstance } = useAxios()

  return useMutation({
    mutationFn: async (invoiceData: any) => {
      const { data } = await axiosInstance.post('/api/fne/validate/invoice', invoiceData)
      return data.data as FneValidationResult
    },
  })
}

export function useTestCertificationQuery(doPiece: string) {
  const { axiosInstance } = useAxios()

  return useQuery({
    queryKey: ['test-certification', doPiece],
    queryFn: async () => {
      const { data } = await axiosInstance.get(`/api/sage/invoices/${doPiece}/test-certification`)
      return data.data
    },
    enabled: !!doPiece,
  })
}

// === INFORMATIONS API ===

export function useFneInfoQuery() {
  const { axiosInstance } = useAxios()

  return useQuery({
    queryKey: ['fne-info'],
    queryFn: async () => {
      const { data } = await axiosInstance.get('/api/fne/info')
      return data.data
    },
    staleTime: 10 * 60 * 1000, // 10 minutes
  })
}
