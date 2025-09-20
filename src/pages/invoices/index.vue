<script setup lang="ts">
import {
  AlertTriangle,
  CheckCircle,
  Download,
  Play,
  RotateCcw,
  Search,
  TrendingUp,
} from 'lucide-vue-next'
import { toast } from 'vue-sonner'

import Page from '@/components/global-layout/basic-page.vue'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import InvoicePreviewDialog from '@/components/ui/invoice-preview-dialog.vue'
import { Progress } from '@/components/ui/progress'
import { useInvoiceProcessing } from '@/composables/use-fne-processing'
import { useInvoiceList } from '@/composables/use-invoice-list'
import { useInvoicePreview } from '@/composables/use-invoice-preview'
import { useFneStatsQuery } from '@/services/api/fne.api'
import { useDownloadInvoicePdfMutation } from '@/services/api/print.api'
import { FNE_STATUS, getFneStatusColor } from '@/types/api'

import InvoiceUpload from './components/invoice-upload.vue'
import InvoicesTable from './components/invoices-table.vue'

const searchTerm = ref('')
const showUploadDialog = ref(false)

// Use composables for enhanced functionality
const {
  invoices,
  pagination,
  loading: isLoadingInvoices,
  filters,
  fetchInvoices,
  resetFilters,
  goToPage,
  searchByPiece,
  filterByStatus,
  filterByDateRange,
} = useInvoiceList()

const {
  processInvoice,
  retryInvoice,
  processPendingInvoices,
  isProcessing,
  processingProgress,
  currentProcessingPiece,
  getProcessingStatus,
} = useInvoiceProcessing()

const downloadPdfMutation = useDownloadInvoicePdfMutation()

const {
  isPreviewOpen,
  currentPreviewData,
  previewError,
  openInvoicePreview,
  closePreview,
  openPreviewInNewWindow,
} = useInvoicePreview()

const { data: fneStats, isLoading: isLoadingStats, refetch: refetchStats } = useFneStatsQuery()

const isLoadingPreview = ref(false)
const currentPreviewPiece = ref('')

// Quick stats computed
const quickStats = computed(() => {
  if (!invoices.value.length)
    return null

  const total = invoices.value.length
  const processed = invoices.value.filter(inv => inv.DO_FNE_Status !== FNE_STATUS.NOT_PROCESSED).length
  const certified = invoices.value.filter(inv => inv.DO_FNE_Status === FNE_STATUS.CERTIFIED).length
  const errors = invoices.value.filter(inv => inv.DO_FNE_Status === FNE_STATUS.ERROR).length
  const pending = invoices.value.filter(inv => inv.DO_FNE_Status === FNE_STATUS.PROCESSING).length

  return {
    total,
    processed,
    certified,
    errors,
    pending,
    processRate: total > 0 ? Math.round((processed / total) * 100) : 0,
    certificationRate: processed > 0 ? Math.round((certified / processed) * 100) : 0,
  }
})

// Actions
function handleSearch() {
  if (searchTerm.value.trim()) {
    searchByPiece(searchTerm.value.trim())
  }
  else {
    fetchInvoices()
  }
}

function handleStatusFilter(status: number | null) {
  if (status === null) {
    resetFilters()
  }
  else {
    filterByStatus(status)
  }
}

function handleDateFilter(dateFrom?: string, dateTo?: string) {
  filterByDateRange(dateFrom, dateTo)
}

async function handleProcessInvoice(doPiece: string, doType: number) {
  try {
    await processInvoice({ doPiece, doType })
    await fetchInvoices() // Refresh list
  }
  catch (error) {
    console.error('Erreur traitement facture:', error)
    // L'erreur est déjà gérée dans le composable avec toast
  }
}

async function handleRetryInvoice(doPiece: string) {
  try {
    await retryInvoice(doPiece, 'Relance manuelle depuis interface')
    await fetchInvoices() // Refresh list
  }
  catch (error) {
    console.error('Erreur retry facture:', error)
    // L'erreur est déjà gérée dans le composable avec toast
  }
}

async function handleBatchProcess() {
  try {
    const result = await processPendingInvoices({ limit: 50 })
    await fetchInvoices() // Refresh list
    console.log('Résultat traitement lot:', result)
  }
  catch (error) {
    console.error('Erreur traitement lot:', error)
  }
}

async function handleDownloadPDF(doPiece: string) {
  try {
    await downloadPdfMutation.mutateAsync(doPiece)
    toast.success('PDF téléchargé avec succès')
  }
  catch (error) {
    console.error('Erreur téléchargement PDF:', error)
    toast.error(`Erreur téléchargement PDF: ${error.message}`)
  }
}

async function handlePreviewInvoice(doPiece: string) {
  try {
    currentPreviewPiece.value = doPiece
    isLoadingPreview.value = true
    await openInvoicePreview(doPiece)
  }
  catch (error) {
    console.error('Erreur aperçu facture:', error)
  }
  finally {
    isLoadingPreview.value = false
  }
}

async function handlePreviewDownloadPDF() {
  if (currentPreviewPiece.value) {
    await handleDownloadPDF(currentPreviewPiece.value)
  }
}

async function handlePreviewNewWindow() {
  if (currentPreviewPiece.value) {
    await openPreviewInNewWindow(currentPreviewPiece.value)
  }
}

async function handlePreviewRetry() {
  if (currentPreviewPiece.value) {
    await handlePreviewInvoice(currentPreviewPiece.value)
  }
}

function handlePreviewClose(value: boolean) {
  isPreviewOpen.value = value
  if (!value) {
    // Réinitialiser l'état quand on ferme le modal
    currentPreviewPiece.value = ''
    closePreview()
  }
}

async function handleRefresh() {
  await Promise.all([
    fetchInvoices(),
    refetchStats(),
  ])
}

// Filter change handler for compatibility
function handleFilterChange(newFilters: any) {
  if (newFilters.offset !== undefined) {
    const page = Math.floor(newFilters.offset / (filters.value.limit || 50)) + 1
    goToPage(page)
  }
  else {
    fetchInvoices(newFilters)
  }
}

onMounted(() => {
  fetchInvoices()
  refetchStats()
})
</script>

<template>
  <Page
    title="Gestion des Factures"
    description="Consultation, traitement et certification des factures électroniques FNE"
    sticky
  >
    <template #actions>
      <div class="flex items-center gap-2">
        <!-- Refresh -->
        <Button
          variant="outline"
          size="sm"
          :disabled="isLoadingInvoices"
          @click="handleRefresh"
        >
          <RotateCcw class="w-4 h-4 mr-2" :class="{ 'animate-spin': isLoadingInvoices }" />
          Actualiser
        </Button>
      </div>
    </template>

    <!-- Quick Stats Cards -->
    <div v-if="quickStats" class="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
      <Card>
        <CardContent class="p-4">
          <div class="flex items-center justify-between">
            <div class="text-sm font-medium text-muted-foreground">
              Total
            </div>
            <Search class="w-4 h-4 text-blue-500" />
          </div>
          <div class="text-2xl font-bold">
            {{ quickStats.total }}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent class="p-4">
          <div class="flex items-center justify-between">
            <div class="text-sm font-medium text-muted-foreground">
              Traitées
            </div>
            <TrendingUp class="w-4 h-4 text-blue-500" />
          </div>
          <div class="text-2xl font-bold">
            {{ quickStats.processed }}
          </div>
          <div class="text-xs text-muted-foreground">
            {{ quickStats.processRate }}%
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent class="p-4">
          <div class="flex items-center justify-between">
            <div class="text-sm font-medium text-muted-foreground">
              Certifiées
            </div>
            <CheckCircle class="w-4 h-4 text-green-500" />
          </div>
          <div class="text-2xl font-bold text-green-600">
            {{ quickStats.certified }}
          </div>
          <div class="text-xs text-muted-foreground">
            {{ quickStats.certificationRate }}%
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent class="p-4">
          <div class="flex items-center justify-between">
            <div class="text-sm font-medium text-muted-foreground">
              En attente
            </div>
            <Play class="w-4 h-4 text-orange-500" />
          </div>
          <div class="text-2xl font-bold text-orange-600">
            {{ quickStats.pending }}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent class="p-4">
          <div class="flex items-center justify-between">
            <div class="text-sm font-medium text-muted-foreground">
              Erreurs
            </div>
            <AlertTriangle class="w-4 h-4" :class="quickStats.errors > 0 ? 'text-red-500' : 'text-gray-400'" />
          </div>
          <div class="text-2xl font-bold" :class="quickStats.errors > 0 ? 'text-red-600' : ''">
            {{ quickStats.errors }}
          </div>
        </CardContent>
      </Card>
    </div>

    <!-- Processing Progress -->
    <Alert v-if="isProcessing" class="mb-6">
      <Play class="h-4 w-4" />
      <AlertTitle>Certification en cours</AlertTitle>
      <AlertDescription>
        <div class="space-y-2">
          <div class="flex items-center justify-between">
            <span>{{ getProcessingStatus() }}</span>
            <span class="text-sm">{{ currentProcessingPiece }}</span>
          </div>
          <Progress :value="processingProgress" class="h-2" />
          <div class="text-xs text-muted-foreground">
            {{ processingProgress }}% terminé
          </div>
        </div>
      </AlertDescription>
    </Alert>

    <!-- Download Progress -->
    <Alert v-if="downloadPdfMutation.isPending.value" class="mb-6">
      <Download class="h-4 w-4" />
      <AlertTitle>Téléchargement en cours</AlertTitle>
      <AlertDescription>
        <span>Génération et téléchargement du PDF...</span>
      </AlertDescription>
    </Alert>

    <div class="space-y-6">
      <!-- Search -->
      <div class="space-y-4">
        <div class="flex flex-col sm:flex-row gap-4">
          <div class="relative flex-1">
            <Search class="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
            <Input
              v-model="searchTerm"
              placeholder="Rechercher par référence, client..."
              class="pl-10"
              @keyup.enter="handleSearch"
            />
          </div>
          <Button :disabled="isLoadingInvoices" @click="handleSearch">
            <Search class="w-4 h-4 mr-2" />
            Rechercher
          </Button>
          <Button variant="outline" :disabled="isLoadingInvoices" @click="resetFilters">
            <RotateCcw class="w-4 h-4 mr-2" />
            Réinitialiser
          </Button>
        </div>

        <!-- Quick Status Filters -->
        <div class="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" @click="handleStatusFilter(null)">
            Toutes
          </Button>
          <Button variant="outline" size="sm" @click="handleStatusFilter(FNE_STATUS.NOT_PROCESSED)">
            <Badge :style="{ backgroundColor: getFneStatusColor(FNE_STATUS.NOT_PROCESSED) }" class="w-2 h-2 rounded-full mr-1" />
            Non traitées
          </Button>
          <Button variant="outline" size="sm" @click="handleStatusFilter(FNE_STATUS.PROCESSING)">
            <Badge :style="{ backgroundColor: getFneStatusColor(FNE_STATUS.PROCESSING) }" class="w-2 h-2 rounded-full mr-1" />
            En cours
          </Button>
          <Button variant="outline" size="sm" @click="handleStatusFilter(FNE_STATUS.CERTIFIED)">
            <Badge :style="{ backgroundColor: getFneStatusColor(FNE_STATUS.CERTIFIED) }" class="w-2 h-2 rounded-full mr-1" />
            Certifiées
          </Button>
          <Button variant="outline" size="sm" @click="handleStatusFilter(FNE_STATUS.ERROR)">
            <Badge :style="{ backgroundColor: getFneStatusColor(FNE_STATUS.ERROR) }" class="w-2 h-2 rounded-full mr-1" />
            Erreurs
          </Button>
        </div>
      </div>

      <!-- Invoices Table -->
      <InvoicesTable
        :data="{ invoices, pagination }"
        :loading="isLoadingInvoices"
        @update-filters="handleFilterChange"
        @process-invoice="handleProcessInvoice"
        @retry-invoice="handleRetryInvoice"
        @download-pdf="handleDownloadPDF"
        @preview-invoice="handlePreviewInvoice"
      />
    </div>

    <!-- Dialogs -->
    <InvoiceUpload v-model:open="showUploadDialog" />

    <!-- Preview Dialog -->
    <InvoicePreviewDialog
      :open="isPreviewOpen"
      :do-piece="currentPreviewPiece"
      :html-content="currentPreviewData?.content"
      :json-data="currentPreviewData"
      :loading="isLoadingPreview"
      :error="previewError"
      @update:open="handlePreviewClose"
      @download-pdf="handlePreviewDownloadPDF"
      @open-new-window="handlePreviewNewWindow"
      @retry="handlePreviewRetry"
    />
  </Page>
</template>
