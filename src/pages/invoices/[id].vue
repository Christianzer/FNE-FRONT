<script setup lang="ts">
import { ArrowLeft, Download, FileText, Eye, RotateCcw, Play, RefreshCw } from 'lucide-vue-next'
import { toast } from 'vue-sonner'
import { format } from 'date-fns'
import { fr } from 'date-fns/locale'

import Page from '@/components/global-layout/basic-page.vue'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { Separator } from '@/components/ui/separator'
import { Skeleton } from '@/components/ui/skeleton'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'

import { useInvoiceDetailsQuery, useProcessInvoiceMutation, useRetryInvoiceMutation, useInvoicePreviewQuery } from '@/services/api/fne.api'
import { useDownloadInvoicePdfMutation } from '@/services/api/print.api'
import { useInvoicePreview } from '@/composables/use-invoice-preview'
import { useInvoiceProcessing } from '@/composables/use-fne-processing'
import { getFneStatusColor, getFneStatusLabel, FNE_STATUS } from '@/types/api'
import type { InvoiceDetails } from '@/types/api'
import InvoicePreviewDialog from '@/components/ui/invoice-preview-dialog.vue'

const route = useRoute('/invoices/[id]')
const router = useRouter()

const invoiceId = computed(() => route.params.id as string)

// New API queries and mutations
const { data: invoice, isLoading, error, refetch } = useInvoiceDetailsQuery(invoiceId.value)

// Processing composable
const {
  processInvoice,
  retryInvoice,
  isProcessing,
  processingProgress,
  currentProcessingPiece,
  getProcessingStatus,
} = useInvoiceProcessing()

// PDF Download mutation
const downloadPdfMutation = useDownloadInvoicePdfMutation()

// Invoice Preview composable
const {
  isPreviewOpen,
  currentPreviewData,
  previewError,
  openInvoicePreview,
  closePreview,
  openPreviewInNewWindow
} = useInvoicePreview()

// Local state
const isLoadingPreview = ref(false)
const currentPreviewPiece = ref('')

// Status and document type helpers
const getStatusVariant = (status: number | null) => {
  switch (status) {
    case FNE_STATUS.CERTIFIED: return 'default'
    case FNE_STATUS.PROCESSING: return 'secondary'
    case FNE_STATUS.ERROR: return 'destructive'
    case FNE_STATUS.NOT_PROCESSED:
    default: return 'outline'
  }
}

const docTypeLabels = {
  6: 'Facture de vente',
  7: 'Avoir/Remboursement',
} as const

const docTypeVariants = {
  6: 'default',
  7: 'secondary',
} as const

const formatDate = (dateString: string | null): string => {
  if (!dateString) return 'N/A'
  return format(new Date(dateString), 'dd/MM/yyyy à HH:mm', { locale: fr })
}

const formatCurrency = (amount: number | null): string => {
  if (amount === null || amount === undefined) return '0 XOF'
  return new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency: 'XOF'
  }).format(amount)
}

// Computed properties
const canProcessInvoice = computed(() => {
  return invoice.value && (invoice.value.header.DO_FNE_Status === FNE_STATUS.NOT_PROCESSED || invoice.value.header.DO_FNE_Status === null)
})

const canRetryInvoice = computed(() => {
  return invoice.value && invoice.value.header.DO_FNE_Status === FNE_STATUS.ERROR
})

const canDownloadPDF = computed(() => {
  return invoice.value && invoice.value.header.DO_FNE_Status === FNE_STATUS.CERTIFIED
})

const getRetryCount = computed(() => {
  if (!invoice.value?.header.DO_FNE_RetryCount || invoice.value.header.DO_FNE_RetryCount === 0) return ''
  return `(${invoice.value.header.DO_FNE_RetryCount} tentative${invoice.value.header.DO_FNE_RetryCount > 1 ? 's' : ''})`
})

// Action handlers
const handleProcessInvoice = async () => {
  if (!invoice.value) return

  try {
    await processInvoice({ 
      doPiece: invoice.value.header.DO_Piece, 
      doType: invoice.value.header.DO_Type 
    })
    await refetch()
  } catch (error: any) {
    console.error('Erreur traitement facture:', error)
    // L'erreur est déjà gérée dans le composable avec toast
  }
}

const handleRetryInvoice = async () => {
  if (!invoice.value) return

  try {
    await retryInvoice(
      invoice.value.header.DO_Piece,
      'Retry depuis la page détail'
    )
    await refetch()
  } catch (error: any) {
    console.error('Erreur retry facture:', error)
    // L'erreur est déjà gérée dans le composable avec toast
  }
}

const handleDownloadPDF = async () => {
  if (!invoice.value) return

  try {
    await downloadPdfMutation.mutateAsync(invoice.value.header.DO_Piece)
    toast.success('PDF téléchargé avec succès')
  } catch (error: any) {
    console.error('Erreur téléchargement PDF:', error)
    toast.error(`Erreur téléchargement PDF: ${error.message}`)
  }
}

const handlePreview = async () => {
  if (!invoice.value) return
  
  try {
    currentPreviewPiece.value = invoice.value.header.DO_Piece
    isLoadingPreview.value = true
    await openInvoicePreview(invoice.value.header.DO_Piece)
  } catch (error: any) {
    console.error('Erreur aperçu:', error)
    toast.error(`Erreur aperçu: ${error.message}`)
  } finally {
    isLoadingPreview.value = false
  }
}

const handlePreviewDownloadPDF = async () => {
  if (currentPreviewPiece.value) {
    await handleDownloadPDF()
  }
}

const handlePreviewNewWindow = async () => {
  if (currentPreviewPiece.value) {
    await openPreviewInNewWindow(currentPreviewPiece.value)
  }
}

const handlePreviewRetry = async () => {
  if (currentPreviewPiece.value) {
    await handlePreview()
  }
}

const handlePreviewClose = (value: boolean) => {
  isPreviewOpen.value = value
  if (!value) {
    currentPreviewPiece.value = ''
    closePreview()
  }
}

const handleRefresh = async () => {
  try {
    await refetch()
    toast.success('Données actualisées')
  } catch (error) {
    toast.error('Erreur lors de l\'actualisation')
  }
}

onMounted(() => {
  refetch()
})
</script>

<template>
  <Page
    title="Détail de la Facture"
    description="Informations détaillées et actions sur la facture"
    sticky
  >
    <template #actions>
      <div class="flex gap-2">
        <Button variant="outline" size="sm" @click="router.back()">
          <ArrowLeft class="w-4 h-4 mr-2" />
          Retour
        </Button>

        <div v-if="invoice" class="flex gap-2">
          <Button
            v-if="canProcessInvoice"
            :disabled="isProcessing"
            size="sm"
            @click="handleProcessInvoice"
          >
            <Play class="w-4 h-4 mr-2" />
            {{ isProcessing ? 'Traitement...' : 'Traiter' }}
          </Button>

          <Button
            v-if="canRetryInvoice"
            variant="outline"
            size="sm"
            @click="handleRetryInvoice"
          >
            <RotateCcw class="w-4 h-4 mr-2" />
            Relancer
          </Button>

          <Button
            v-if="canDownloadPDF"
            variant="outline"
            size="sm"
            @click="handlePreview"
            :disabled="isLoadingPreview"
          >
            <Eye class="w-4 h-4 mr-2" />
            {{ isLoadingPreview ? 'Chargement...' : 'Prévisualiser' }}
          </Button>

          <Button
            v-if="canDownloadPDF"
            variant="outline"
            size="sm"
            @click="handleDownloadPDF"
            :disabled="downloadPdfMutation.isPending.value"
          >
            <Download class="w-4 h-4 mr-2" />
            {{ downloadPdfMutation.isPending.value ? 'Téléchargement...' : 'Télécharger PDF' }}
          </Button>

        </div>
      </div>
    </template>

    <div v-if="isLoading" class="space-y-6">
      <Skeleton class="h-8 w-64" />
      <div class="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <Skeleton class="h-6 w-48" />
          </CardHeader>
          <CardContent class="space-y-3">
            <Skeleton v-for="i in 5" :key="i" class="h-4 w-full" />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <Skeleton class="h-6 w-48" />
          </CardHeader>
          <CardContent class="space-y-3">
            <Skeleton v-for="i in 5" :key="i" class="h-4 w-full" />
          </CardContent>
        </Card>
      </div>
    </div>

    <div v-else-if="error" class="text-center py-8">
      <p class="text-lg font-medium text-red-600">
        Facture non trouvée
      </p>
      <p class="text-sm text-muted-foreground mt-2">
        La facture demandée n'existe pas ou n'est plus accessible.
      </p>
    </div>

    <div v-else-if="invoice" class="space-y-6">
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

      <!-- Header -->
      <div class="flex items-center justify-between">
        <div>
          <h1 class="text-2xl font-bold">
            {{ invoice.header.DO_Piece }}
          </h1>
          <p class="text-muted-foreground">
            {{ invoice.client.CT_Intitule }}
          </p>
          <div class="flex items-center gap-2 mt-2">
            <Badge :variant="docTypeVariants[invoice.header.DO_Type]">
              {{ docTypeLabels[invoice.header.DO_Type] || 'Inconnu' }}
            </Badge>
          </div>
        </div>
        <div v-if="isProcessing" class="space-y-2">
          <Badge variant="default" class="text-sm animate-pulse">
            Traitement en cours...
          </Badge>
          <Progress 
            :value="75" 
            class="h-2 w-48"
          />
        </div>
        <Badge v-else :variant="getStatusVariant(invoice.header.DO_FNE_Status)" class="text-sm">
          {{ getFneStatusLabel(invoice.header.DO_FNE_Status) }}
        </Badge>
      </div>

      <div class="grid gap-6 md:grid-cols-2">
        <!-- Invoice Details -->
        <Card>
          <CardHeader>
            <CardTitle>Informations Facture</CardTitle>
          </CardHeader>
          <CardContent class="space-y-3">
            <div class="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span class="font-medium">Référence:</span>
                <div class="text-muted-foreground">
                  {{ invoice.header.DO_Piece }}
                </div>
              </div>
              <div>
                <span class="font-medium">Date d'émission:</span>
                <div class="text-muted-foreground">
                  {{ new Date(invoice.header.DO_Date).toLocaleDateString() }}
                </div>
              </div>
              <div>
                <span class="font-medium">Référence client:</span>
                <div class="text-muted-foreground">
                  {{ invoice.header.DO_Ref || '-' }}
                </div>
              </div>
              <div>
                <span class="font-medium">Type:</span>
                <div class="text-muted-foreground">
                  {{ docTypeLabels[invoice.header.DO_Type] || 'Inconnu' }}
                </div>
              </div>
              <div>
                <span class="font-medium">Code Tiers:</span>
                <div class="text-muted-foreground">
                  {{ invoice.header.DO_Tiers }}
                </div>
              </div>
              <div>
                <span class="font-medium">Statut:</span>
                <div class="text-muted-foreground">
                  {{ invoice.header.DO_Statut }}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <!-- Client & Status -->
        <Card>
          <CardHeader>
            <CardTitle>Client & Statut FNE</CardTitle>
          </CardHeader>
          <CardContent class="space-y-3">
            <div class="space-y-2">
              <div class="text-sm">
                <span class="font-medium">Client:</span>
                <div class="text-muted-foreground">
                  {{ invoice.client.CT_Intitule }}
                </div>
              </div>
              <div class="text-sm">
                <span class="font-medium">Code Client:</span>
                <div class="text-muted-foreground">
                  {{ invoice.client.CT_Num }}
                </div>
              </div>
              <div v-if="invoice.client.CT_Contact" class="text-sm">
                <span class="font-medium">Contact:</span>
                <div class="text-muted-foreground">
                  {{ invoice.client.CT_Contact }}
                </div>
              </div>
              <div v-if="invoice.client.CT_Telephone" class="text-sm">
                <span class="font-medium">Téléphone:</span>
                <div class="text-muted-foreground">
                  {{ invoice.client.CT_Telephone }}
                </div>
              </div>
              <div v-if="invoice.client.CT_EMail" class="text-sm">
                <span class="font-medium">Email:</span>
                <div class="text-muted-foreground">
                  {{ invoice.client.CT_EMail }}
                </div>
              </div>
            </div>

            <Separator />

            <div class="space-y-2">
              <!-- Barre de progression dans la section statut -->
              <div v-if="isProcessing" class="text-sm">
                <span class="font-medium">Statut:</span>
                <div class="mt-2 space-y-2">
                  <Badge variant="default" class="text-xs animate-pulse">
                    Traitement en cours...
                  </Badge>
                  <Progress 
                    :value="75" 
                    class="h-1.5 w-full"
                  />
                  <div class="text-xs text-muted-foreground">
                    75% terminé
                  </div>
                </div>
              </div>

              <div v-if="invoice.header.DO_FNE_Reference" class="text-sm">
                <span class="font-medium">Référence FNE:</span>
                <code class="block bg-muted px-2 py-1 rounded text-xs mt-1">
                  {{ invoice.header.DO_FNE_Reference }}
                </code>
              </div>

              <div v-if="invoice.header.DO_FNE_DateCertif" class="text-sm">
                <span class="font-medium">Certifiée le:</span>
                <div class="text-muted-foreground">
                  {{ new Date(invoice.header.DO_FNE_DateCertif).toLocaleString() }}
                </div>
              </div>

              <div v-if="invoice.header.DO_FNE_LastAttempt" class="text-sm">
                <span class="font-medium">Dernière tentative:</span>
                <div class="text-muted-foreground">
                  {{ new Date(invoice.header.DO_FNE_LastAttempt).toLocaleString() }}
                </div>
              </div>

              <div v-if="invoice.header.DO_FNE_ErrorMessage" class="text-sm">
                <span class="font-medium text-red-600">Erreur:</span>
                <div class="text-red-600 bg-red-50 p-2 rounded text-xs mt-1">
                  {{ invoice.header.DO_FNE_ErrorMessage }}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <!-- Client Address Info -->
      <Card v-if="invoice.client.CT_Adresse || invoice.client.CT_Ville || invoice.client.CT_Siret">
        <CardHeader>
          <CardTitle>Informations Client</CardTitle>
        </CardHeader>
        <CardContent class="space-y-3">
          <div class="grid grid-cols-2 gap-4 text-sm">
            <div v-if="invoice.client.CT_Adresse">
              <span class="font-medium">Adresse:</span>
              <div class="text-muted-foreground">
                {{ invoice.client.CT_Adresse }}
              </div>
            </div>
            <div v-if="invoice.client.CT_Ville">
              <span class="font-medium">Ville:</span>
              <div class="text-muted-foreground">
                {{ invoice.client.CT_Ville }}
                {{ invoice.client.CT_CodePostal ? ` (${invoice.client.CT_CodePostal})` : '' }}
              </div>
            </div>
            <div v-if="invoice.client.CT_Pays">
              <span class="font-medium">Pays:</span>
              <div class="text-muted-foreground">
                {{ invoice.client.CT_Pays }}
              </div>
            </div>
            <div v-if="invoice.client.CT_Siret">
              <span class="font-medium">SIRET:</span>
              <div class="text-muted-foreground">
                {{ invoice.client.CT_Siret }}
              </div>
            </div>
            <div v-if="invoice.client.CT_Identifiant">
              <span class="font-medium">Identifiant:</span>
              <div class="text-muted-foreground">
                {{ invoice.client.CT_Identifiant }}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <!-- Lines -->
      <Card>
        <CardHeader>
          <CardTitle>Lignes de Facture</CardTitle>
          <CardDescription>
            {{ invoice.lines?.length || 0 }} ligne(s)
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div class="border rounded-md">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Référence & Désignation</TableHead>
                  <TableHead class="text-right">Qté</TableHead>
                  <TableHead class="text-right">P.U. HT</TableHead>
                  <TableHead class="text-right">TVA</TableHead>
                  <TableHead class="text-right">Total HT</TableHead>
                  <TableHead class="text-right">Total TTC</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableRow v-for="line in invoice.lines" :key="line.DL_Ligne">
                  <TableCell>
                    <div v-if="line.AR_Ref" class="font-medium">{{ line.AR_Ref }}</div>
                    <div class="text-sm text-muted-foreground">
                      {{ line.DL_Design || '-' }}
                    </div>
                    <div v-if="line.DL_Ligne" class="text-xs text-muted-foreground">
                      Ligne: {{ line.DL_Ligne }}
                    </div>
                  </TableCell>
                  <TableCell class="text-right">
                    {{ Number(line.DL_Qte)?.toLocaleString() || '0' }}
                  </TableCell>
                  <TableCell class="text-right">
                    {{ formatCurrency(line.DL_PrixUnitaire) }}
                  </TableCell>
                  <TableCell class="text-right">
                    <div class="text-sm">
                      <div v-if="line.DL_Taxe1 > 0" class="font-medium">
                        {{ Number(line.DL_Taxe1) || 0 }}%
                      </div>
                      <div v-if="line.DL_CodeTaxe1" class="text-xs text-muted-foreground">
                        {{ line.DL_CodeTaxe1 }}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell class="text-right">
                    {{ formatCurrency(line.DL_MontantHT) }}
                  </TableCell>
                  <TableCell class="text-right font-medium">
                    {{ formatCurrency(line.DL_MontantTTC) }}
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </div>

          <!-- Totals -->
          <div class="mt-4 space-y-2 border-t pt-4">
            <div class="flex justify-between text-sm">
              <span>Total HT:</span>
              <span class="font-medium">{{ formatCurrency(invoice.header.DO_TotalHTNet) }}</span>
            </div>
            <div class="flex justify-between text-sm">
              <span>Total TTC:</span>
              <span class="font-medium">{{ formatCurrency(invoice.header.DO_TotalTTC) }}</span>
            </div>
            <Separator />
            <div class="flex justify-between text-lg font-bold">
              <span>Net à Payer:</span>
              <span>{{ formatCurrency(invoice.header.DO_NetAPayer) }}</span>
            </div>
          </div>
        </CardContent>
      </Card>

      <!-- Actions rapides -->
      <Card v-if="canDownloadPDF">
        <CardHeader>
          <CardTitle>Actions de Facturation</CardTitle>
          <CardDescription>
            Prévisualiser et télécharger la facture certifiée
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div class="flex flex-col sm:flex-row gap-4">
            <Button
              variant="outline"
              @click="handlePreview"
              :disabled="isLoadingPreview"
              class="flex-1"
            >
              <Eye class="w-4 h-4 mr-2" />
              {{ isLoadingPreview ? 'Chargement aperçu...' : 'Aperçu Facture' }}
            </Button>
            
            <Button
              @click="handleDownloadPDF"
              :disabled="downloadPdfMutation.isPending.value"
              class="flex-1"
            >
              <Download class="w-4 h-4 mr-2" />
              {{ downloadPdfMutation.isPending.value ? 'Téléchargement...' : 'Télécharger PDF' }}
            </Button>
          </div>

          <div v-if="downloadPdfMutation.isPending.value" class="mt-4 space-y-2">
            <div class="flex items-center justify-between text-sm">
              <span>Génération du PDF...</span>
            </div>
          </div>
        </CardContent>
      </Card>

      <!-- QR Code -->
      <Card v-if="invoice.header.DO_FNE_QRCode">
        <CardHeader>
          <CardTitle>QR Code FNE</CardTitle>
          <CardDescription>
            Code QR généré par l'API FNE pour cette facture
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div class="flex items-center gap-4">
            <div class="w-32 h-32 bg-muted rounded-lg flex items-center justify-center">
              <!-- Ici on afficherait le QR code réel -->
              <div class="text-xs text-muted-foreground text-center">
                QR Code<br>{{ invoice.header.DO_FNE_Reference }}
              </div>
            </div>
            <div class="flex-1 space-y-2">
              <div class="text-sm text-muted-foreground">
                Ce QR code contient les informations de certification FNE.
                Il doit être présent sur la facture imprimée.
              </div>
              <div v-if="invoice.header.DO_FNE_Token" class="text-xs">
                <span class="font-medium">Token FNE:</span>
                <code class="bg-muted px-1 py-0.5 rounded ml-1">
                  {{ invoice.header.DO_FNE_Token?.substring(0, 20) }}...
                </code>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>

    <!-- Error State -->
    <div v-else class="text-center py-8">
      <p class="text-lg font-medium text-red-600">
        Erreur lors du chargement
      </p>
      <p class="text-sm text-muted-foreground mt-2">
        {{ error?.message || 'Une erreur inattendue s\'est produite' }}
      </p>
      <Button variant="outline" @click="handleRefresh" class="mt-4">
        <RefreshCw class="w-4 h-4 mr-2" />
        Réessayer
      </Button>
    </div>

    <!-- Preview Dialog -->
    <InvoicePreviewDialog
      :open="isPreviewOpen"
      @update:open="handlePreviewClose"
      :do-piece="currentPreviewPiece"
      :html-content="currentPreviewData?.content"
      :json-data="currentPreviewData"
      :loading="isLoadingPreview"
      :error="previewError"
      @download-pdf="handlePreviewDownloadPDF"
      @open-new-window="handlePreviewNewWindow"
      @retry="handlePreviewRetry"
    />
  </Page>
</template>
