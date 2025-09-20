import type { AxiosError } from 'axios'

import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query'

import type { FileWatcherRetryResult, FileWatcherStatus } from '@/types/api'

import { useAxios } from '@/composables/use-axios'

export function useFileWatcherStatusQuery() {
  const { axiosInstance } = useAxios()

  return useQuery<FileWatcherStatus, AxiosError>({
    queryKey: ['file-watcher-status'],
    queryFn: async () => {
      const { data } = await axiosInstance.get('/file-watcher/status')
      return data
    },
    refetchInterval: 10000, // Refresh every 10 seconds
  })
}

export function useRetryFileErrorsMutation() {
  const { axiosInstance } = useAxios()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async () => {
      const { data } = await axiosInstance.post('/file-watcher/retry-errors')
      return data as FileWatcherRetryResult
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['file-watcher-status'] })
      queryClient.invalidateQueries({ queryKey: ['invoices'] })
      queryClient.invalidateQueries({ queryKey: ['invoice-statistics'] })
    },
  })
}
