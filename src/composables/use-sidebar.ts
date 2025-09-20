import {
  FileText,
  LayoutDashboard
} from 'lucide-vue-next'

import type { NavGroup } from '@/components/app-sidebar/types'

export function useSidebar() {
  const navData = ref<NavGroup[]>()

  navData.value = [
    {
      title: 'CertiFNE',
      items: [
        {
          title: 'Vue d\'ensemble',
          url: '/dashboard',
          icon: LayoutDashboard,
        },
        {
          title: 'Gestion Factures',
          url: '/invoices',
          icon: FileText,
        },
      ],
    },
  ]

  const otherPages = ref<NavGroup[]>([])

  return {
    navData,
    otherPages,
  }
}
