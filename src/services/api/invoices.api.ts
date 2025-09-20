import type { AxiosError } from 'axios'

import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query'
import { unref } from 'vue'

import type {
  BatchCertifyResult,
  CreateInvoiceDto,
  Invoice,
  InvoiceStatistics,
  InvoiceValidation,
  SageInvoiceDetails,
  SageInvoiceFilters,
  SageInvoicesResponse,
} from '@/types/api'

import { useAxios } from '@/composables/use-axios'

export function useSageInvoicesQuery(filters?: SageInvoiceFilters) {
  const { axiosInstance } = useAxios()

  return useQuery<SageInvoicesResponse, AxiosError>({
    queryKey: ['sage-invoices', filters],
    queryFn: async () => {
      const actualFilters = unref(filters)

      const params = new URLSearchParams()
      if (actualFilters?.limit)
        params.append('limit', actualFilters.limit.toString())
      if (actualFilters?.offset)
        params.append('offset', actualFilters.offset.toString())
      if (actualFilters?.dateFrom)
        params.append('dateFrom', actualFilters.dateFrom)
      if (actualFilters?.dateTo)
        params.append('dateTo', actualFilters.dateTo)
      if (actualFilters?.fneStatus !== undefined)
        params.append('fneStatus', actualFilters.fneStatus.toString())
      if (actualFilters?.doType !== undefined)
        params.append('doType', actualFilters.doType.toString())
      if (actualFilters?.clientCode)
        params.append('clientCode', actualFilters.clientCode)
      if (actualFilters?.doPiece)
        params.append('doPiece', actualFilters.doPiece)

      const { data } = await axiosInstance.get(`/api/sage/invoices?${params}`)
      return data.data
    },
  })
}

export function useInvoiceQuery(id: string) {
  const { axiosInstance } = useAxios()

  return useQuery<SageInvoiceDetails, AxiosError>({
    queryKey: ['sage-invoice', id],
    queryFn: async () => {
      const { data } = await axiosInstance.get(`/api/sage/invoice/${id}`)
      return data.data
    },
    enabled: !!id,
  })
}

export function useInvoiceByReferenceQuery(reference: string) {
  const { axiosInstance } = useAxios()

  return useQuery<Invoice, AxiosError>({
    queryKey: ['invoice', 'reference', reference],
    queryFn: async () => {
      const { data } = await axiosInstance.get(`/invoices/reference/${reference}`)
      return data
    },
    enabled: !!reference,
  })
}

export function useInvoiceStatisticsQuery() {
  const { axiosInstance } = useAxios()

  return useQuery<InvoiceStatistics, AxiosError>({
    queryKey: ['invoice-statistics'],
    queryFn: async () => {
      const { data } = await axiosInstance.get('/api/sage/invoices/statistics')
      return data.data
    },
  })
}

export function useSagePendingInvoicesQuery(limit = 50) {
  const { axiosInstance } = useAxios()

  return useQuery<SageInvoicesResponse, AxiosError>({
    queryKey: ['sage-pending-invoices', limit],
    queryFn: async () => {
      const params = new URLSearchParams()
      params.append('limit', limit.toString())
      params.append('fneStatus', '0') // Non traité

      const { data } = await axiosInstance.get(`/api/sage/invoices?${params}`)
      return data.data
    },
  })
}

export function useSageErrorInvoicesQuery(limit = 50) {
  const { axiosInstance } = useAxios()

  return useQuery<SageInvoicesResponse, AxiosError>({
    queryKey: ['sage-error-invoices', limit],
    queryFn: async () => {
      const params = new URLSearchParams()
      params.append('limit', limit.toString())
      params.append('fneStatus', '3') // Erreur

      const { data } = await axiosInstance.get(`/api/sage/invoices?${params}`)
      return data.data
    },
  })
}

export function usePendingInvoicesQuery(limit = 50) {
  const { axiosInstance } = useAxios()

  return useQuery<Invoice[], AxiosError>({
    queryKey: ['pending-invoices', limit],
    queryFn: async () => {
      const { data } = await axiosInstance.get(`/invoices/pending?limit=${limit}`)
      return data
    },
  })
}

export function useErrorInvoicesQuery(limit = 50) {
  const { axiosInstance } = useAxios()

  return useQuery<Invoice[], AxiosError>({
    queryKey: ['error-invoices', limit],
    queryFn: async () => {
      const { data } = await axiosInstance.get(`/invoices/errors?limit=${limit}`)
      return data
    },
  })
}

export function useInvoiceSearchQuery(searchTerm: string, limit = 20) {
  const { axiosInstance } = useAxios()

  return useQuery<Invoice[], AxiosError>({
    queryKey: ['invoice-search', searchTerm, limit],
    queryFn: async () => {
      const { data } = await axiosInstance.get(`/invoices/search?q=${searchTerm}&limit=${limit}`)
      return data
    },
    enabled: searchTerm.length >= 2,
  })
}

export function useCreateInvoiceMutation() {
  const { axiosInstance } = useAxios()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (invoiceData: CreateInvoiceDto) => {
      const { data } = await axiosInstance.post('/invoices', invoiceData)
      return data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['invoices'] })
      queryClient.invalidateQueries({ queryKey: ['invoice-statistics'] })
    },
  })
}

export function useCertifyInvoiceMutation() {
  const { axiosInstance } = useAxios()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ id, sandbox = false }: { id: string, sandbox?: boolean }) => {
      const { data } = await axiosInstance.post(`/invoices/${id}/certify?sandbox=${sandbox}`)
      return data
    },
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: ['invoice', id] })
      queryClient.invalidateQueries({ queryKey: ['invoices'] })
      queryClient.invalidateQueries({ queryKey: ['invoice-statistics'] })
      queryClient.invalidateQueries({ queryKey: ['pending-invoices'] })
    },
  })
}

export function useRetryInvoiceMutation() {
  const { axiosInstance } = useAxios()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (id: string) => {
      const { data } = await axiosInstance.post(`/invoices/${id}/retry`)
      return data
    },
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: ['invoice', id] })
      queryClient.invalidateQueries({ queryKey: ['invoices'] })
      queryClient.invalidateQueries({ queryKey: ['error-invoices'] })
    },
  })
}

export function usePrintInvoiceMutation() {
  const { axiosInstance } = useAxios()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (id: string) => {
      const { data } = await axiosInstance.post(`/invoices/${id}/print`)
      return data
    },
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: ['invoice', id] })
      queryClient.invalidateQueries({ queryKey: ['invoices'] })
      queryClient.invalidateQueries({ queryKey: ['invoice-statistics'] })
    },
  })
}

export function useBatchCertifyMutation() {
  const { axiosInstance } = useAxios()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ maxBatch = 10, sandbox = false }: { maxBatch?: number, sandbox?: boolean }) => {
      const { data } = await axiosInstance.post(`/invoices/batch/certify?maxBatch=${maxBatch}&sandbox=${sandbox}`)
      return data as BatchCertifyResult
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['invoices'] })
      queryClient.invalidateQueries({ queryKey: ['invoice-statistics'] })
      queryClient.invalidateQueries({ queryKey: ['pending-invoices'] })
    },
  })
}

export function useValidateInvoiceQuery(id: string) {
  const { axiosInstance } = useAxios()

  return useQuery<InvoiceValidation, AxiosError>({
    queryKey: ['invoice-validation', id],
    queryFn: async () => {
      const { data } = await axiosInstance.get(`/invoices/${id}/validate`)
      return data
    },
    enabled: !!id,
  })
}

export function useUploadInvoicesMutation() {
  const { axiosInstance } = useAxios()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData()
      formData.append('file', file)

      const { data } = await axiosInstance.post('/invoices/upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      })
      return data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['invoices'] })
      queryClient.invalidateQueries({ queryKey: ['invoice-statistics'] })
    },
  })
}
