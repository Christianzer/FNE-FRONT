<script setup lang="ts">
import { Download, Eye, FileText, MoreHorizontal, RotateCcw, Play } from 'lucide-vue-next'
import { toast } from 'vue-sonner'
import { format } from 'date-fns'
import { fr } from 'date-fns/locale'

import type { Invoice, SageInvoicesResponse } from '@/types/api'
import { getFneStatusColor, getFneStatusLabel, FNE_STATUS } from '@/types/api'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Progress } from '@/components/ui/progress'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'

interface Props {
  data?: SageInvoicesResponse | null
  loading?: boolean
}

interface Emits {
  'update-filters': [filters: any]
  'process-invoice': [doPiece: string, doType: number]
  'retry-invoice': [doPiece: string]
  'download-pdf': [doPiece: string]
  'preview-invoice': [doPiece: string]
}

const props = defineProps<Props>()
const emit = defineEmits<Emits>()

const router = useRouter()

const invoices = computed(() => props.data?.invoices || [])
const pagination = computed(() => props.data?.pagination)
const isLoading = computed(() => props.loading || false)

// Document Type mapping
const docTypeLabels = {
  6: 'Facture',
  7: 'Avoir',
} as const

const docTypeVariants = {
  6: 'default',
  7: 'secondary',
} as const

// Status helpers
const getStatusVariant = (status: number | null) => {
  switch (status) {
    case FNE_STATUS.CERTIFIED: return 'default'
    case FNE_STATUS.PROCESSING: return 'secondary'
    case FNE_STATUS.ERROR: return 'destructive'
    case FNE_STATUS.NOT_PROCESSED:
    default: return 'outline'
  }
}

const formatDate = (dateString: string): string => {
  if (!dateString) return 'N/A'
  return format(new Date(dateString), 'dd/MM/yyyy', { locale: fr })
}

const formatCurrency = (amount: number): string => {
  return new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency: 'XOF'
  }).format(amount)
}

// Actions
const handleProcessInvoice = (invoice: Invoice) => {
  emit('process-invoice', invoice.DO_Piece, invoice.DO_Type)
}

const handleRetryInvoice = (invoice: Invoice) => {
  emit('retry-invoice', invoice.DO_Piece)
}

const handleDownloadPDF = (invoice: Invoice) => {
  emit('download-pdf', invoice.DO_Piece)
}

const handlePreviewInvoice = (invoice: Invoice) => {
  emit('preview-invoice', invoice.DO_Piece)
}

const canProcessInvoice = (invoice: Invoice): boolean => {
  return invoice.DO_FNE_Status === FNE_STATUS.NOT_PROCESSED || invoice.DO_FNE_Status === null
}

const canRetryInvoice = (invoice: Invoice): boolean => {
  return invoice.DO_FNE_Status === FNE_STATUS.ERROR
}

const getRetryCount = (invoice: Invoice): string => {
  if (!invoice.DO_FNE_RetryCount || invoice.DO_FNE_RetryCount === 0) return ''
  return `(${invoice.DO_FNE_RetryCount} tentative${invoice.DO_FNE_RetryCount > 1 ? 's' : ''})`
}

// Pagination handlers
const handlePreviousPage = () => {
  if (pagination.value && pagination.value.currentPage > 1) {
    const newOffset = Math.max(0, pagination.value.offset - pagination.value.limit)
    emit('update-filters', { offset: newOffset })
  }
}

const handleNextPage = () => {
  if (pagination.value && pagination.value.currentPage < pagination.value.totalPages) {
    const newOffset = pagination.value.offset + pagination.value.limit
    emit('update-filters', { offset: newOffset })
  }
}
</script>

<template>
  <div class="space-y-4">
    <div class="border rounded-md">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Référence</TableHead>
            <TableHead>Type</TableHead>
            <TableHead>Client</TableHead>
            <TableHead>Date</TableHead>
            <TableHead>Montant HT</TableHead>
            <TableHead>Montant TTC</TableHead>
            <TableHead>Statut</TableHead>
            <TableHead>FNE Ref</TableHead>
            <TableHead class="w-10" />
          </TableRow>
        </TableHeader>
        <TableBody>
          <!-- Loading Skeleton -->
          <TableRow v-for="i in 5" v-if="isLoading" :key="`loading-${i}`">
            <TableCell><Skeleton class="h-4 w-24" /></TableCell>
            <TableCell><Skeleton class="h-6 w-16" /></TableCell>
            <TableCell><Skeleton class="h-4 w-32" /></TableCell>
            <TableCell><Skeleton class="h-4 w-20" /></TableCell>
            <TableCell><Skeleton class="h-4 w-24" /></TableCell>
            <TableCell><Skeleton class="h-4 w-24" /></TableCell>
            <TableCell><Skeleton class="h-6 w-20" /></TableCell>
            <TableCell><Skeleton class="h-4 w-16" /></TableCell>
            <TableCell><Skeleton class="h-8 w-20" /></TableCell>
          </TableRow>

          <!-- Invoice Rows -->
          <TableRow
            v-for="invoice in invoices"
            v-else-if="invoices?.length"
            :key="invoice.DO_Piece"
            class="hover:bg-muted/50"
          >
            <TableCell>
              <div class="font-medium">
                {{ invoice.DO_Piece }}
              </div>
              <div v-if="invoice.DO_Ref" class="text-xs text-muted-foreground">
                Ref: {{ invoice.DO_Ref }}
              </div>
              <div v-if="getRetryCount(invoice)" class="text-xs text-orange-500">
                {{ getRetryCount(invoice) }}
              </div>
            </TableCell>
            <TableCell>
              <Badge :variant="docTypeVariants[invoice.DO_Type] || 'outline'">
                {{ docTypeLabels[invoice.DO_Type] || 'Inconnu' }}
              </Badge>
            </TableCell>
            <TableCell>
              <div>
                <div class="font-medium">
                  {{ invoice.CT_Intitule }}
                </div>
                <div v-if="invoice.CT_Num" class="text-xs text-muted-foreground">
                  Code: {{ invoice.CT_Num }}
                </div>
              </div>
            </TableCell>
            <TableCell>
              {{ formatDate(invoice.DO_Date) }}
            </TableCell>
            <TableCell class="text-right">
              {{ formatCurrency(invoice.DO_TotalHTNet || 0) }}
            </TableCell>
            <TableCell class="text-right">
              {{ formatCurrency(invoice.DO_TotalTTC || 0) }}
            </TableCell>
            <TableCell>
              <Badge :variant="getStatusVariant(invoice.DO_FNE_Status)">
                {{ getFneStatusLabel(invoice.DO_FNE_Status) }}
              </Badge>
            </TableCell>
            <TableCell>
              <code v-if="invoice.DO_FNE_Reference" class="text-xs bg-muted px-1 py-0.5 rounded">
                {{ invoice.DO_FNE_Reference }}
              </code>
              <span v-else class="text-xs text-muted-foreground">-</span>
            </TableCell>

            <TableCell>
              <DropdownMenu>
                <DropdownMenuTrigger as-child>
                  <Button variant="ghost" size="sm">
                    <MoreHorizontal class="w-4 h-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem @click="router.push(`/invoices/${invoice.DO_Piece}`)">
                    <Eye class="w-4 h-4 mr-2" />
                    Voir Détail
                  </DropdownMenuItem>

                  <DropdownMenuSeparator />

                  <DropdownMenuItem
                    v-if="canProcessInvoice(invoice)"
                    @click="handleProcessInvoice(invoice)"
                  >
                    <Play class="w-4 h-4 mr-2" />
                    Traiter
                  </DropdownMenuItem>

                  <DropdownMenuItem
                    v-if="canRetryInvoice(invoice)"
                    @click="handleRetryInvoice(invoice)"
                  >
                    <RotateCcw class="w-4 h-4 mr-2" />
                    Relancer
                  </DropdownMenuItem>

                  <DropdownMenuItem
                    v-if="invoice.DO_FNE_Status === FNE_STATUS.CERTIFIED"
                    @click="handlePreviewInvoice(invoice)"
                  >
                    <Eye class="w-4 h-4 mr-2" />
                    Prévisualiser
                  </DropdownMenuItem>

                  <DropdownMenuItem
                    v-if="invoice.DO_FNE_Status === FNE_STATUS.CERTIFIED"
                    @click="handleDownloadPDF(invoice)"
                  >
                    <Download class="w-4 h-4 mr-2" />
                    Télécharger PDF
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </TableCell>
          </TableRow>

          <!-- Empty State -->
          <TableRow v-else>
            <TableCell colspan="9" class="text-center text-muted-foreground py-8">
              Aucune facture trouvée
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </div>

    <!-- Pagination -->
    <div v-if="pagination && pagination.totalPages > 1" class="flex items-center justify-between">
      <div class="text-sm text-muted-foreground">
        Page {{ pagination.currentPage }} sur {{ pagination.totalPages }}
        ({{ pagination.totalCount }} facture(s) au total)
      </div>
      <div class="flex gap-2">
        <Button
          variant="outline"
          size="sm"
          :disabled="pagination.currentPage === 1"
          @click="handlePreviousPage"
        >
          Précédent
        </Button>
        <Button
          variant="outline"
          size="sm"
          :disabled="pagination.currentPage === pagination.totalPages"
          @click="handleNextPage"
        >
          Suivant
        </Button>
      </div>
    </div>
  </div>
</template>
