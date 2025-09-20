import { useMutation, useQueryClient } from '@tanstack/vue-query'

import { useAxios } from '@/composables/use-axios'

export function useDownloadInvoicePdfMutation() {
  const { axiosInstance } = useAxios()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (id: string) => {
      const response = await axiosInstance.get(`/api/fne/print/${id}`, {
        params: { format: 'pdf' },
        responseType: 'blob',
        timeout: 30000, // 30 secondes pour la génération PDF
      })

      // Create download link
      const blob = new Blob([response.data], { type: 'application/pdf' })
      const url = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `FNE_${id}.pdf`
      link.click()
      window.URL.revokeObjectURL(url)

      return response.data
    },
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: ['invoice', id] })
      queryClient.invalidateQueries({ queryKey: ['invoices'] })
      queryClient.invalidateQueries({ queryKey: ['invoice-statistics'] })
    },
  })
}

export function usePreviewInvoiceMutation() {
  const { axiosInstance } = useAxios()

  return useMutation({
    mutationFn: async (id: string) => {
      const { data } = await axiosInstance.get(`/api/fne/print/${id}/preview`)
      return data
    },
  })
}
