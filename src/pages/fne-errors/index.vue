<script setup lang="ts">
import { AlertTriangle, RefreshCw, Search, RotateCcw, Clock, Eye, MoreHorizontal } from 'lucide-vue-next'
import { format } from 'date-fns'
import { fr } from 'date-fns/locale'

import Page from '@/components/global-layout/basic-page.vue'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { 
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Skeleton } from '@/components/ui/skeleton'
import { Textarea } from '@/components/ui/textarea'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'

import { useErrorManagement } from '@/composables/use-error-management'
import { getFneStatusColor, getFneStatusLabel } from '@/types/api'

const searchQuery = ref('')
const showRetryDialog = ref(false)
const selectedErrorInvoice = ref<string>('')

const {
  errorInvoices,
  invoiceLogs,
  isLoadingErrors,
  isLoadingLogs,
  isRetrying,
  errorsByType,
  errorStats,
  canRetryInvoice,
  retryReason,
  retryInvoice,
  retryMultiple,
  viewInvoiceLogs,
  selectInvoiceForRetry,
  clearSelection,
  refreshErrors,
  getErrorSeverity,
  formatLastAttempt
} = useErrorManagement()

const filteredErrors = computed(() => {
  if (!errorInvoices.value || !searchQuery.value) {
    return errorInvoices.value || []
  }
  
  const query = searchQuery.value.toLowerCase()
  return errorInvoices.value.filter(invoice => 
    invoice.DO_Piece.toLowerCase().includes(query) ||
    invoice.CT_Intitule?.toLowerCase().includes(query) ||
    invoice.DO_FNE_ErrorMessage.toLowerCase().includes(query)
  )
})

const handleRetryInvoice = async (doPiece: string) => {
  selectedErrorInvoice.value = doPiece
  selectInvoiceForRetry(doPiece)
  showRetryDialog.value = true
}

const confirmRetry = async () => {
  if (!selectedErrorInvoice.value) return
  
  try {
    await retryInvoice(selectedErrorInvoice.value, retryReason.value)
    showRetryDialog.value = false
    clearSelection()
    selectedErrorInvoice.value = ''
  } catch (error) {
    console.error('Erreur lors du retry:', error)
  }
}

const getSeverityVariant = (severity: string) => {
  switch (severity) {
    case 'high': return 'destructive'
    case 'medium': return 'secondary'
    case 'low': return 'outline'
    default: return 'outline'
  }
}

const getSeverityLabel = (severity: string) => {
  switch (severity) {
    case 'high': return 'Critique'
    case 'medium': return 'Modéré'
    case 'low': return 'Faible'
    default: return 'Inconnu'
  }
}

onMounted(() => {
  refreshErrors()
})
</script>

<template>
  <Page
    title="Gestion des Erreurs FNE"
    description="Consultation et gestion des factures en erreur de certification"
    sticky
  >
    <template #actions>
      <Button
        :disabled="isLoadingErrors"
        variant="outline"
        size="sm"
        @click="refreshErrors"
      >
        <RefreshCw class="w-4 h-4 mr-2" :class="{ 'animate-spin': isLoadingErrors }" />
        Actualiser
      </Button>
    </template>

    <!-- Statistics Cards -->
    <div v-if="errorStats" class="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
      <Card>
        <CardContent class="p-4">
          <div class="flex items-center justify-between">
            <div class="text-sm font-medium text-muted-foreground">Total Erreurs</div>
            <AlertTriangle class="w-4 h-4 text-red-500" />
          </div>
          <div class="text-2xl font-bold text-red-600">{{ errorStats.total }}</div>
        </CardContent>
      </Card>

      <Card>
        <CardContent class="p-4">
          <div class="flex items-center justify-between">
            <div class="text-sm font-medium text-muted-foreground">Erreurs Récentes</div>
            <Clock class="w-4 h-4 text-orange-500" />
          </div>
          <div class="text-2xl font-bold text-orange-600">{{ errorStats.recentErrors }}</div>
        </CardContent>
      </Card>

      <Card>
        <CardContent class="p-4">
          <div class="flex items-center justify-between">
            <div class="text-sm font-medium text-muted-foreground">Multi-tentatives</div>
            <RotateCcw class="w-4 h-4 text-purple-500" />
          </div>
          <div class="text-2xl font-bold text-purple-600">{{ errorStats.highRetryCount }}</div>
        </CardContent>
      </Card>

      <Card>
        <CardContent class="p-4">
          <div class="flex items-center justify-between">
            <div class="text-sm font-medium text-muted-foreground">Types d'erreurs</div>
            <AlertTriangle class="w-4 h-4 text-blue-500" />
          </div>
          <div class="text-2xl font-bold text-blue-600">{{ errorStats.errorTypes }}</div>
        </CardContent>
      </Card>
    </div>

    <!-- Search and Filter -->
    <div class="flex items-center gap-4 mb-6">
      <div class="relative flex-1">
        <Search class="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
        <Input
          v-model="searchQuery"
          placeholder="Rechercher par numéro de facture, client ou message d'erreur..."
          class="pl-8"
        />
      </div>
    </div>

    <!-- Error Types Summary -->
    <div v-if="Object.keys(errorsByType).length > 0" class="mb-6">
      <Card>
        <CardHeader>
          <CardTitle>Types d'erreurs</CardTitle>
          <CardDescription>Répartition des erreurs par catégorie</CardDescription>
        </CardHeader>
        <CardContent>
          <div class="grid gap-3 md:grid-cols-3">
            <div 
              v-for="(invoices, errorType) in errorsByType" 
              :key="errorType"
              class="flex items-center justify-between p-3 rounded-lg border"
            >
              <div>
                <div class="font-medium text-sm">{{ errorType }}</div>
                <div class="text-xs text-muted-foreground">{{ invoices.length }} facture(s)</div>
              </div>
              <Badge variant="destructive">{{ invoices.length }}</Badge>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>

    <!-- Errors Table -->
    <Card>
      <CardHeader>
        <CardTitle>Factures en Erreur</CardTitle>
        <CardDescription>
          Liste des factures nécessitant une intervention
          {{ filteredErrors.length !== errorInvoices?.length ? `(${filteredErrors.length} sur ${errorInvoices?.length})` : `(${filteredErrors.length} factures)` }}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div v-if="isLoadingErrors" class="space-y-4">
          <Skeleton class="h-12 w-full" />
          <Skeleton class="h-12 w-full" />
          <Skeleton class="h-12 w-full" />
        </div>
        
        <div v-else-if="filteredErrors.length === 0" class="text-center py-8">
          <AlertTriangle class="mx-auto h-12 w-12 text-muted-foreground mb-4" />
          <h3 class="text-lg font-semibold mb-2">Aucune erreur trouvée</h3>
          <p class="text-muted-foreground">
            {{ searchQuery ? 'Aucune erreur ne correspond à votre recherche' : 'Toutes les factures sont correctement traitées' }}
          </p>
        </div>

        <Table v-else>
          <TableHeader>
            <TableRow>
              <TableHead>Facture</TableHead>
              <TableHead>Client</TableHead>
              <TableHead>Montant</TableHead>
              <TableHead>Erreur</TableHead>
              <TableHead>Sévérité</TableHead>
              <TableHead>Tentatives</TableHead>
              <TableHead>Dernière tentative</TableHead>
              <TableHead class="w-[100px]">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow v-for="invoice in filteredErrors" :key="invoice.DO_Piece">
              <TableCell class="font-medium">{{ invoice.DO_Piece }}</TableCell>
              <TableCell>{{ invoice.CT_Intitule || 'N/A' }}</TableCell>
              <TableCell>{{ invoice.DO_TotalTTC.toLocaleString('fr-FR', { style: 'currency', currency: 'XOF' }) }}</TableCell>
              <TableCell>
                <div class="max-w-xs truncate" :title="invoice.DO_FNE_ErrorMessage">
                  {{ invoice.DO_FNE_ErrorMessage }}
                </div>
              </TableCell>
              <TableCell>
                <Badge :variant="getSeverityVariant(getErrorSeverity(invoice))">
                  {{ getSeverityLabel(getErrorSeverity(invoice)) }}
                </Badge>
              </TableCell>
              <TableCell>{{ invoice.DO_FNE_RetryCount }}</TableCell>
              <TableCell>{{ formatLastAttempt(invoice.DO_FNE_LastAttempt) }}</TableCell>
              <TableCell>
                <DropdownMenu>
                  <DropdownMenuTrigger as-child>
                    <Button variant="ghost" class="h-8 w-8 p-0">
                      <span class="sr-only">Ouvrir le menu</span>
                      <MoreHorizontal class="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem @click="handleRetryInvoice(invoice.DO_Piece)">
                      <RotateCcw class="mr-2 h-4 w-4" />
                      Relancer
                    </DropdownMenuItem>
                    <DropdownMenuItem @click="viewInvoiceLogs(invoice.DO_Piece)">
                      <Eye class="mr-2 h-4 w-4" />
                      Voir les logs
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </CardContent>
    </Card>

    <!-- Retry Dialog -->
    <Dialog v-model:open="showRetryDialog">
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Relancer la facture {{ selectedErrorInvoice }}</DialogTitle>
          <DialogDescription>
            Vous pouvez ajouter une raison pour cette nouvelle tentative (optionnel)
          </DialogDescription>
        </DialogHeader>
        <div class="space-y-4">
          <div>
            <label class="text-sm font-medium">Raison de la relance (optionnel)</label>
            <Textarea
              v-model="retryReason"
              placeholder="Ex: Correction du problème de réseau, mise à jour des données client..."
              class="mt-1"
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" @click="showRetryDialog = false">Annuler</Button>
          <Button @click="confirmRetry" :disabled="isRetrying">
            <RotateCcw class="w-4 h-4 mr-2" :class="{ 'animate-spin': isRetrying }" />
            {{ isRetrying ? 'Relance...' : 'Relancer' }}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  </Page>
</template>