<template>
  <Dialog :open="open" @update:open="handleClose">
    <DialogContent class="!max-w-6xl !w-[95vw] max-h-[95vh] overflow-hidden flex flex-col sm:!max-w-6xl">
      <DialogHeader>
        <DialogTitle>
          Aperçu de la facture {{ doPiece }}
        </DialogTitle>
        <DialogDescription>
          Prévisualisation de la facture avant impression
        </DialogDescription>
      </DialogHeader>

      <!-- Content Area -->
      <div class="flex-1 overflow-auto p-1">
        <!-- Loading State -->
        <div v-if="loading" class="flex items-center justify-center h-64">
          <div class="flex flex-col items-center gap-2">
            <div class="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            <p class="text-sm text-muted-foreground">Chargement de l'aperçu...</p>
          </div>
        </div>

        <!-- Error State -->
        <div v-else-if="error" class="flex items-center justify-center h-64">
          <div class="text-center">
            <div class="text-red-500 mb-2">
              <svg class="w-12 h-12 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" 
                      d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z"/>
              </svg>
            </div>
            <p class="text-sm text-muted-foreground">{{ error }}</p>
            <Button variant="outline" size="sm" class="mt-2" @click="$emit('retry')">
              Réessayer
            </Button>
          </div>
        </div>

        <!-- Preview Content -->
        <div v-else-if="htmlContent" class="invoice-preview-content">
          <div 
            class="prose prose-sm max-w-none min-h-[400px]"
            v-html="htmlContent"
          />
        </div>

        <!-- JSON Data View (if needed) -->
        <div v-else-if="jsonData" class="p-4">
          <pre class="text-xs bg-muted p-4 rounded-lg overflow-auto">{{ JSON.stringify(jsonData, null, 2) }}</pre>
        </div>
      </div>

      <!-- Footer Actions -->
      <div class="flex justify-between pt-4 border-t">
        <div class="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            @click="$emit('download-pdf')"
            :disabled="loading"
          >
            <Download class="w-4 h-4 mr-2" />
            Télécharger PDF
          </Button>
          <Button
            variant="outline"
            size="sm"
            @click="$emit('open-new-window')"
            :disabled="loading"
          >
            <ExternalLink class="w-4 h-4 mr-2" />
            Nouvelle fenêtre
          </Button>
        </div>
        <div class="flex gap-2">
          <Button variant="outline" @click="handleClose">
            Fermer
          </Button>
        </div>
      </div>
    </DialogContent>
  </Dialog>
</template>

<script setup lang="ts">
import { Download, ExternalLink } from 'lucide-vue-next'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

interface Props {
  open: boolean
  doPiece: string
  htmlContent?: string
  jsonData?: any
  loading?: boolean
  error?: string | null
}

interface Emits {
  'update:open': [value: boolean]
  'download-pdf': []
  'open-new-window': []
  'retry': []
}

const props = defineProps<Props>()
const emit = defineEmits<Emits>()

const handleClose = () => {
  emit('update:open', false)
}
</script>

<style scoped>
.invoice-preview-content {
  background: white;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  overflow: auto;
}

/* Style pour le contenu HTML de la facture */
:deep(.invoice-preview-content) {
  padding: 1rem;
}

:deep(.invoice-preview-content table) {
  width: 100%;
  border-collapse: collapse;
  margin: 1rem 0;
}

:deep(.invoice-preview-content th),
:deep(.invoice-preview-content td) {
  padding: 0.5rem;
  border: 1px solid #e2e8f0;
  text-align: left;
}

:deep(.invoice-preview-content th) {
  background-color: #f8fafc;
  font-weight: 600;
}
</style>