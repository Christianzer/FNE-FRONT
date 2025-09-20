<script setup lang="ts">
import { Download, Eye, FileText, Settings, Play, Zap } from 'lucide-vue-next'

import Page from '@/components/global-layout/basic-page.vue'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Progress } from '@/components/ui/progress'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'

import { useDownloadInvoicePdfMutation } from '@/services/api/print.api'
import { useInvoicePreviewQuery, useValidateInvoiceMutation, useProcessPendingMutation } from '@/services/api/fne.api'

const activeTab = ref('pdf')

// PDF Download
const downloadPdfMutation = useDownloadInvoicePdfMutation()

// Form states
const singleInvoice = ref('')
const multipleInvoices = ref('')
const previewInvoice = ref('')
const previewFormat = ref('html')
const validateInvoiceData = ref('')
const batchProcessConfig = ref({
  limit: 50,
  maxRetries: 3,
  sandbox: false
})

// Queries and mutations
const { data: previewData, isLoading: isLoadingPreview, refetch: refetchPreview } = useInvoicePreviewQuery(previewInvoice.value, previewFormat.value)
const validateMutation = useValidateInvoiceMutation()
const processPendingMutation = useProcessPendingMutation()

const handleSinglePdfDownload = async () => {
  if (!singleInvoice.value.trim()) return
  
  try {
    await downloadPdfMutation.mutateAsync(singleInvoice.value.trim())
  } catch (error) {
    console.error('Erreur téléchargement PDF:', error)
  }
}

const handleMultiplePdfDownload = async () => {
  const invoices = multipleInvoices.value
    .split('\n')
    .map(line => line.trim())
    .filter(line => line.length > 0)
    
  if (invoices.length === 0) return
  
  try {
    // Télécharger les PDFs un par un
    for (const invoice of invoices) {
      await downloadPdfMutation.mutateAsync(invoice)
    }
    console.log('Téléchargement multiple terminé')
  } catch (error) {
    console.error('Erreur téléchargement multiple:', error)
  }
}

const handlePreview = async () => {
  if (!previewInvoice.value.trim()) return
  await refetchPreview()
}

const handleValidateInvoice = async () => {
  if (!validateInvoiceData.value.trim()) return
  
  try {
    const invoiceData = JSON.parse(validateInvoiceData.value)
    const result = await validateMutation.mutateAsync(invoiceData)
    console.log('Résultat validation:', result)
  } catch (error) {
    console.error('Erreur validation:', error)
  }
}

const handleProcessPending = async () => {
  try {
    const result = await processPendingMutation.mutateAsync(batchProcessConfig.value)
    console.log('Résultat traitement lot:', result)
  } catch (error) {
    console.error('Erreur traitement lot:', error)
  }
}

const invoiceDataExample = `{
  "doPiece": "FAC001",
  "doType": 6
}`
</script>

<template>
  <Page
    title="Outils FNE"
    description="Outils avancés pour la gestion et l'impression des factures FNE"
    sticky
  >
    <Tabs v-model="activeTab" class="w-full">
      <TabsList class="grid w-full grid-cols-4">
        <TabsTrigger value="pdf">
          <Download class="w-4 h-4 mr-2" />
          Impression PDF
        </TabsTrigger>
        <TabsTrigger value="preview">
          <Eye class="w-4 h-4 mr-2" />
          Aperçu
        </TabsTrigger>
        <TabsTrigger value="validation">
          <Settings class="w-4 h-4 mr-2" />
          Validation
        </TabsTrigger>
        <TabsTrigger value="batch">
          <Zap class="w-4 h-4 mr-2" />
          Traitement Lot
        </TabsTrigger>
      </TabsList>

      <!-- Impression PDF -->
      <TabsContent value="pdf" class="space-y-6">
        <div class="grid gap-6 md:grid-cols-2">
          <!-- Single PDF Download -->
          <Card>
            <CardHeader>
              <CardTitle>Téléchargement Individuel</CardTitle>
              <CardDescription>Télécharger le PDF d'une facture spécifique</CardDescription>
            </CardHeader>
            <CardContent class="space-y-4">
              <div>
                <Label htmlFor="singleInvoice">Numéro de facture</Label>
                <Input
                  id="singleInvoice"
                  v-model="singleInvoice"
                  placeholder="Ex: FAC001"
                  class="mt-1"
                />
              </div>
              
              <Button 
                @click="handleSinglePdfDownload" 
                :disabled="downloadPdfMutation.isPending.value || !singleInvoice.trim()"
                class="w-full"
              >
                <Download class="w-4 h-4 mr-2" />
                Télécharger PDF
              </Button>
            </CardContent>
          </Card>

          <!-- Multiple PDF Download -->
          <Card>
            <CardHeader>
              <CardTitle>Téléchargement Multiple</CardTitle>
              <CardDescription>Télécharger les PDFs de plusieurs factures</CardDescription>
            </CardHeader>
            <CardContent class="space-y-4">
              <div>
                <Label htmlFor="multipleInvoices">Numéros de factures (un par ligne)</Label>
                <Textarea
                  id="multipleInvoices"
                  v-model="multipleInvoices"
                  placeholder="FAC001&#10;FAC002&#10;FAC003"
                  rows="4"
                  class="mt-1"
                />
              </div>
              
              <Button 
                @click="handleMultiplePdfDownload" 
                :disabled="downloadPdfMutation.isPending.value || !multipleInvoices.trim()"
                class="w-full"
              >
                <Download class="w-4 h-4 mr-2" />
                Télécharger Tous
              </Button>
            </CardContent>
          </Card>
        </div>

        <!-- Download Progress -->
        <Card v-if="downloadPdfMutation.isPending.value">
          <CardContent class="p-6">
            <div class="space-y-3">
              <div class="flex items-center justify-between">
                <span class="text-sm font-medium">Téléchargement en cours...</span>
              </div>
              <Progress :value="50" class="h-2" />
            </div>
          </CardContent>
        </Card>
      </TabsContent>

      <!-- Aperçu -->
      <TabsContent value="preview" class="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Aperçu de Facture</CardTitle>
            <CardDescription>Prévisualiser une facture avant impression</CardDescription>
          </CardHeader>
          <CardContent class="space-y-4">
            <div class="flex gap-4">
              <div class="flex-1">
                <Label htmlFor="previewInvoice">Numéro de facture</Label>
                <Input
                  id="previewInvoice"
                  v-model="previewInvoice"
                  placeholder="Ex: FAC001"
                  class="mt-1"
                />
              </div>
              <div class="w-32">
                <Label htmlFor="previewFormat">Format</Label>
                <Select v-model="previewFormat">
                  <SelectTrigger class="mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="html">HTML</SelectItem>
                    <SelectItem value="json">JSON</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <Button 
              @click="handlePreview" 
              :disabled="isLoadingPreview || !previewInvoice.trim()"
            >
              <Eye class="w-4 h-4 mr-2" />
              {{ isLoadingPreview ? 'Chargement...' : 'Prévisualiser' }}
            </Button>
          </CardContent>
        </Card>

        <!-- Preview Result -->
        <Card v-if="previewData">
          <CardHeader>
            <CardTitle>Résultat de l'aperçu</CardTitle>
            <CardDescription>Format: {{ previewFormat.toUpperCase() }}</CardDescription>
          </CardHeader>
          <CardContent>
            <div v-if="previewFormat === 'html'" v-html="previewData.content" class="border rounded-lg p-4 bg-white"></div>
            <pre v-else class="bg-muted p-4 rounded-lg overflow-auto text-sm">{{ JSON.stringify(JSON.parse(previewData.content), null, 2) }}</pre>
          </CardContent>
        </Card>
      </TabsContent>

      <!-- Validation -->
      <TabsContent value="validation" class="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Validation de Facture</CardTitle>
            <CardDescription>Valider les données d'une facture avant traitement FNE</CardDescription>
          </CardHeader>
          <CardContent class="space-y-4">
            <div>
              <Label htmlFor="validateData">Données de facture (JSON)</Label>
              <Textarea
                id="validateData"
                v-model="validateInvoiceData"
                :placeholder="invoiceDataExample"
                rows="8"
                class="mt-1 font-mono text-sm"
              />
              <div class="text-xs text-muted-foreground mt-1">
                Format attendu: objet JSON avec doPiece et doType
              </div>
            </div>

            <Button 
              @click="handleValidateInvoice" 
              :disabled="validateMutation.isPending || !validateInvoiceData.trim()"
            >
              <Settings class="w-4 h-4 mr-2" />
              {{ validateMutation.isPending ? 'Validation...' : 'Valider' }}
            </Button>
          </CardContent>
        </Card>

        <!-- Validation Result -->
        <Card v-if="validateMutation.data">
          <CardHeader>
            <CardTitle>Résultat de Validation</CardTitle>
            <CardDescription>
              <Badge :variant="validateMutation.data.isValid ? 'default' : 'destructive'">
                {{ validateMutation.data.isValid ? 'Valide' : 'Invalide' }}
              </Badge>
            </CardDescription>
          </CardHeader>
          <CardContent class="space-y-4">
            <div v-if="validateMutation.data.errors.length > 0">
              <h4 class="font-medium text-destructive mb-2">Erreurs:</h4>
              <ul class="space-y-1">
                <li v-for="error in validateMutation.data.errors" :key="error" class="text-sm text-destructive">
                  • {{ error }}
                </li>
              </ul>
            </div>
            
            <div v-if="validateMutation.data.warnings.length > 0">
              <h4 class="font-medium text-yellow-600 mb-2">Avertissements:</h4>
              <ul class="space-y-1">
                <li v-for="warning in validateMutation.data.warnings" :key="warning" class="text-sm text-yellow-600">
                  • {{ warning }}
                </li>
              </ul>
            </div>

            <div v-if="validateMutation.data.recommendations?.length > 0">
              <h4 class="font-medium text-blue-600 mb-2">Recommandations:</h4>
              <ul class="space-y-1">
                <li v-for="rec in validateMutation.data.recommendations" :key="rec" class="text-sm text-blue-600">
                  • {{ rec }}
                </li>
              </ul>
            </div>
          </CardContent>
        </Card>
      </TabsContent>

      <!-- Traitement par lot -->
      <TabsContent value="batch" class="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Traitement par Lot</CardTitle>
            <CardDescription>Traiter toutes les factures en attente</CardDescription>
          </CardHeader>
          <CardContent class="space-y-6">
            <Alert>
              <Zap class="h-4 w-4" />
              <AlertTitle>Attention</AlertTitle>
              <AlertDescription>
                Cette action va traiter toutes les factures en attente selon les paramètres configurés. 
                Assurez-vous que les paramètres sont corrects avant de continuer.
              </AlertDescription>
            </Alert>

            <div class="grid gap-6 md:grid-cols-2">
              <div class="space-y-4">
                <div>
                  <Label htmlFor="batchLimit">Limite de traitement</Label>
                  <Input
                    id="batchLimit"
                    v-model.number="batchProcessConfig.limit"
                    type="number"
                    min="1"
                    max="200"
                    class="mt-1"
                  />
                  <div class="text-xs text-muted-foreground mt-1">
                    Nombre maximum de factures à traiter (1-200)
                  </div>
                </div>

                <div>
                  <Label htmlFor="maxRetries">Tentatives maximum</Label>
                  <Input
                    id="maxRetries"
                    v-model.number="batchProcessConfig.maxRetries"
                    type="number"
                    min="1"
                    max="10"
                    class="mt-1"
                  />
                  <div class="text-xs text-muted-foreground mt-1">
                    Nombre de tentatives en cas d'échec (1-10)
                  </div>
                </div>
              </div>

              <div class="space-y-4">
                <div class="flex items-center justify-between p-4 border rounded-lg">
                  <div>
                    <div class="font-medium">Mode Sandbox</div>
                    <div class="text-sm text-muted-foreground">
                      Traitement en mode test
                    </div>
                  </div>
                  <Switch v-model:checked="batchProcessConfig.sandbox" />
                </div>
              </div>
            </div>

            <Button 
              @click="handleProcessPending" 
              :disabled="processPendingMutation.isPending"
              class="w-full"
            >
              <Play class="w-4 h-4 mr-2" />
              {{ processPendingMutation.isPending ? 'Traitement en cours...' : 'Lancer le Traitement' }}
            </Button>
          </CardContent>
        </Card>

        <!-- Batch Result -->
        <Card v-if="processPendingMutation.data">
          <CardHeader>
            <CardTitle>Résultat du Traitement</CardTitle>
          </CardHeader>
          <CardContent class="space-y-4">
            <div class="grid gap-4 md:grid-cols-3">
              <div class="text-center p-4 border rounded-lg">
                <div class="text-2xl font-bold text-blue-600">{{ processPendingMutation.data.processed }}</div>
                <div class="text-sm text-muted-foreground">Traitées</div>
              </div>
              <div class="text-center p-4 border rounded-lg">
                <div class="text-2xl font-bold text-green-600">{{ processPendingMutation.data.successful }}</div>
                <div class="text-sm text-muted-foreground">Réussies</div>
              </div>
              <div class="text-center p-4 border rounded-lg">
                <div class="text-2xl font-bold text-red-600">{{ processPendingMutation.data.errors }}</div>
                <div class="text-sm text-muted-foreground">Erreurs</div>
              </div>
            </div>

            <div v-if="processPendingMutation.data.results?.length > 0" class="space-y-2">
              <h4 class="font-medium">Détails des résultats:</h4>
              <div class="max-h-64 overflow-auto space-y-1">
                <div 
                  v-for="result in processPendingMutation.data.results" 
                  :key="result.doPiece"
                  class="flex items-center justify-between p-2 text-sm border rounded"
                >
                  <span>{{ result.doPiece }}</span>
                  <Badge :variant="result.success ? 'default' : 'destructive'">
                    {{ result.success ? 'OK' : 'Erreur' }}
                  </Badge>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </TabsContent>
    </Tabs>
  </Page>
</template>