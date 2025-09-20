import type { AxiosError } from 'axios'

import { useQuery } from '@tanstack/vue-query'

import type { HealthCheck } from '@/types/api'

import { useAxios } from '@/composables/use-axios'

export function useHealthQuery() {
  const { axiosInstance } = useAxios()

  return useQuery<HealthCheck, AxiosError>({
    queryKey: ['health'],
    queryFn: async () => {
      const { data } = await axiosInstance.get('/health')
      return data
    },
    staleTime: 2 * 60 * 1000, // 2 minutes
    refetchInterval: 5 * 60 * 1000, // Refresh every 5 minutes
  })
}
