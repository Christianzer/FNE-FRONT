<script setup lang="ts">
import { AlertCircle, Play, RotateCcw, ShieldCheck } from 'lucide-vue-next'
import { toast } from 'vue-sonner'

import Page from '@/components/global-layout/basic-page.vue'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Progress } from '@/components/ui/progress'
import { Skeleton } from '@/components/ui/skeleton'
import { Switch } from '@/components/ui/switch'
import { useBatchCertifyMutation, useSageErrorInvoicesQuery, useSagePendingInvoicesQuery } from '@/services/api/invoices.api'

const sandboxMode = ref(true)
const maxBatchSize = ref(10)

const { data: pendingInvoicesData, isLoading: isLoadingPending } = useSagePendingInvoicesQuery()
const { data: errorInvoicesData, isLoading: isLoadingErrors } = useSageErrorInvoicesQuery()

const pendingInvoices = computed(() => pendingInvoicesData.value?.invoices || [])
const errorInvoices = computed(() => errorInvoicesData.value?.invoices || [])
const batchCertifyMutation = useBatchCertifyMutation()

const progress = computed(() => {
  if (!batchCertifyMutation.data)
    return 0
  const { processed, successful } = batchCertifyMutation.data
  return processed > 0 ? (successful / processed) * 100 : 0
})

async function handleBatchCertify() {
  try {
    const result = await batchCertifyMutation.mutateAsync({
      maxBatch: maxBatchSize.value,
      sandbox: sandboxMode.value,
    })

    toast.success(
      `Certification terminée: ${result.successful}/${result.processed} réussies`,
      {
        description: result.failed > 0 ? `${result.failed} échec(s)` : undefined,
      },
    )
  }
  catch (error) {
    toast.error('Erreur lors de la certification en lot')
  }
}
</script>

<template>
  <Page
    title="Certification FNE"
    description="Certification en lot des factures électroniques"
    sticky
  >
    <div class="space-y-6">
      <!-- Configuration -->
      <Card>
        <CardHeader>
          <CardTitle class="flex items-center gap-2">
            <ShieldCheck class="w-5 h-5" />
            Configuration de Certification
          </CardTitle>
          <CardDescription>
            Paramètres pour la certification en lot
          </CardDescription>
        </CardHeader>
        <CardContent class="space-y-4">
          <div class="flex items-center space-x-2">
            <Switch
              id="sandbox-mode"
              v-model:checked="sandboxMode"
            />
            <Label for="sandbox-mode">Mode Sandbox</Label>
            <Badge :variant="sandboxMode ? 'secondary' : 'default'">
              {{ sandboxMode ? 'Test' : 'Production' }}
            </Badge>
          </div>

          <div class="space-y-2">
            <Label for="batch-size">Taille du lot (max 50)</Label>
            <Input
              id="batch-size"
              v-model.number="maxBatchSize"
              type="number"
              min="1"
              max="50"
              class="w-32"
            />
          </div>
        </CardContent>
      </Card>

      <!-- Batch Actions -->
      <div class="grid gap-6 md:grid-cols-2">
        <!-- Pending Invoices -->
        <Card>
          <CardHeader>
            <CardTitle class="flex items-center justify-between">
              <span class="flex items-center gap-2">
                <Play class="w-5 h-5" />
                Factures en Attente
              </span>
              <Badge variant="secondary">
                {{ pendingInvoices.length || 0 }}
              </Badge>
            </CardTitle>
            <CardDescription>
              Factures prêtes à être certifiées
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div v-if="isLoadingPending" class="space-y-2">
              <Skeleton class="h-4 w-full" />
              <Skeleton class="h-4 w-3/4" />
            </div>
            <div v-else class="space-y-4">
              <div v-if="pendingInvoices.length" class="text-sm text-muted-foreground">
                {{ pendingInvoices.length }} facture(s) en attente de certification
              </div>
              <div v-else class="text-sm text-muted-foreground">
                Aucune facture en attente
              </div>

              <Button
                :disabled="!pendingInvoices.length || batchCertifyMutation.isPending"
                :loading="batchCertifyMutation.isPending"
                class="w-full"
                @click="handleBatchCertify"
              >
                <ShieldCheck class="w-4 h-4 mr-2" />
                Certifier en Lot
              </Button>
            </div>
          </CardContent>
        </Card>

        <!-- Error Invoices -->
        <Card>
          <CardHeader>
            <CardTitle class="flex items-center justify-between">
              <span class="flex items-center gap-2">
                <RotateCcw class="w-5 h-5" />
                Factures en Erreur
              </span>
              <Badge variant="destructive">
                {{ errorInvoices.length || 0 }}
              </Badge>
            </CardTitle>
            <CardDescription>
              Factures ayant échoué lors de la certification
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div v-if="isLoadingErrors" class="space-y-2">
              <Skeleton class="h-4 w-full" />
              <Skeleton class="h-4 w-3/4" />
            </div>
            <div v-else class="space-y-4">
              <div v-if="errorInvoices.length" class="space-y-2">
                <div class="text-sm text-muted-foreground">
                  {{ errorInvoices.length }} facture(s) en erreur
                </div>
                <div class="max-h-32 overflow-y-auto space-y-1">
                  <div
                    v-for="invoice in errorInvoices.slice(0, 5)"
                    :key="invoice.cbMarq"
                    class="text-xs bg-red-50 p-2 rounded"
                  >
                    <div class="font-medium">
                      {{ invoice.DO_Piece }}
                    </div>
                    <div class="text-red-600 truncate">
                      {{ invoice.DO_FNE_ErrorMessage }}
                    </div>
                  </div>
                </div>
              </div>
              <div v-else class="text-sm text-muted-foreground">
                Aucune facture en erreur
              </div>

              <Button
                variant="outline"
                :disabled="!errorInvoices.length"
                class="w-full"
                @click="$router.push('/invoices?fneStatus=3')"
              >
                <AlertCircle class="w-4 h-4 mr-2" />
                Voir les Erreurs
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      <!-- Progress Status -->
      <Card v-if="batchCertifyMutation.data">
        <CardHeader>
          <CardTitle>Résultat de la Certification</CardTitle>
        </CardHeader>
        <CardContent>
          <div class="space-y-4">
            <Progress :value="progress" class="w-full" />

            <div class="grid grid-cols-3 gap-4 text-center">
              <div>
                <div class="text-2xl font-bold text-blue-600">
                  {{ batchCertifyMutation.data.processed }}
                </div>
                <div class="text-xs text-muted-foreground">
                  Traitées
                </div>
              </div>
              <div>
                <div class="text-2xl font-bold text-green-600">
                  {{ batchCertifyMutation.data.successful }}
                </div>
                <div class="text-xs text-muted-foreground">
                  Réussies
                </div>
              </div>
              <div>
                <div class="text-2xl font-bold text-red-600">
                  {{ batchCertifyMutation.data.failed }}
                </div>
                <div class="text-xs text-muted-foreground">
                  Échecs
                </div>
              </div>
            </div>

            <div v-if="batchCertifyMutation.data.errors?.length" class="space-y-2">
              <h4 class="text-sm font-medium">
                Erreurs détaillées:
              </h4>
              <div class="max-h-32 overflow-y-auto space-y-1">
                <div
                  v-for="error in batchCertifyMutation.data.errors"
                  :key="error.reference"
                  class="text-xs bg-red-50 p-2 rounded"
                >
                  <div class="font-medium">
                    {{ error.reference }}
                  </div>
                  <div class="text-red-600">
                    {{ error.error }}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  </Page>
</template>
