<script setup lang="ts">
import { FileSpreadsheet, Upload, X } from 'lucide-vue-next'
import { toast } from 'vue-sonner'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Progress } from '@/components/ui/progress'
import { useUploadInvoicesMutation } from '@/services/api/invoices.api'

interface Props {
  open: boolean
}

const props = defineProps<Props>()
const emit = defineEmits<{
  'update:open': [value: boolean]
}>()

const uploadMutation = useUploadInvoicesMutation()
const selectedFile = ref<File | null>(null)
const dragOver = ref(false)

const acceptedTypes = [
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.ms-excel',
  'text/csv',
]

function handleFileSelect(event: Event) {
  const target = event.target as HTMLInputElement
  if (target.files?.length) {
    selectedFile.value = target.files[0]
  }
}

function handleDrop(event: DragEvent) {
  event.preventDefault()
  dragOver.value = false

  const files = event.dataTransfer?.files
  if (files?.length) {
    const file = files[0]
    if (acceptedTypes.includes(file.type)) {
      selectedFile.value = file
    }
    else {
      toast.error('Type de fichier non supporté')
    }
  }
}

function removeFile() {
  selectedFile.value = null
}

async function handleUpload() {
  if (!selectedFile.value)
    return

  try {
    const result = await uploadMutation.mutateAsync(selectedFile.value)
    toast.success(`Import réussi: ${result.created || 0} facture(s) créée(s)`)
    selectedFile.value = null
    emit('update:open', false)
  }
  catch (error) {
    toast.error('Erreur lors de l\'import')
  }
}

function formatFileSize(bytes: number) {
  if (bytes === 0)
    return '0 Bytes'
  const k = 1024
  const sizes = ['Bytes', 'KB', 'MB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return `${Number.parseFloat((bytes / k ** i).toFixed(2))} ${sizes[i]}`
}
</script>

<template>
  <Dialog :open="open" @update:open="emit('update:open', $event)">
    <DialogContent class="sm:max-w-md">
      <DialogHeader>
        <DialogTitle>Import de Factures</DialogTitle>
        <DialogDescription>
          Uploadez un fichier Excel ou CSV contenant les factures
        </DialogDescription>
      </DialogHeader>

      <div class="space-y-4">
        <div
          class="border-2 border-dashed rounded-lg p-6 text-center transition-colors" :class="[
            dragOver ? 'border-primary bg-primary/5' : 'border-muted-foreground/25',
            selectedFile ? 'border-green-500 bg-green-50' : '',
          ]"
          @drop="handleDrop"
          @dragover.prevent="dragOver = true"
          @dragleave="dragOver = false"
        >
          <div v-if="!selectedFile" class="space-y-3">
            <FileSpreadsheet class="w-10 h-10 mx-auto text-muted-foreground" />
            <div>
              <p class="font-medium">
                Glissez votre fichier ici
              </p>
              <p class="text-sm text-muted-foreground">
                Excel (.xlsx, .xls) ou CSV
              </p>
            </div>
            <input
              id="file-upload-dialog"
              type="file"
              :accept="acceptedTypes.join(',')"
              class="hidden"
              @change="handleFileSelect"
            >
            <label for="file-upload-dialog">
              <Button as="span" variant="outline" size="sm">
                <Upload class="w-4 h-4 mr-2" />
                Sélectionner
              </Button>
            </label>
          </div>

          <div v-else class="space-y-3">
            <div class="flex items-center justify-center gap-3">
              <FileSpreadsheet class="w-6 h-6 text-green-600" />
              <div class="text-left">
                <p class="font-medium text-sm">
                  {{ selectedFile.name }}
                </p>
                <p class="text-xs text-muted-foreground">
                  {{ formatFileSize(selectedFile.size) }}
                </p>
              </div>
              <Button variant="ghost" size="sm" @click="removeFile">
                <X class="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>

        <div v-if="uploadMutation.isPending" class="space-y-2">
          <Progress :value="50" class="w-full" />
          <p class="text-sm text-center text-muted-foreground">
            Import en cours...
          </p>
        </div>

        <div class="flex gap-2">
          <Button
            variant="outline"
            class="flex-1"
            @click="emit('update:open', false)"
          >
            Annuler
          </Button>
          <Button
            :disabled="!selectedFile || uploadMutation.isPending"
            :loading="uploadMutation.isPending"
            class="flex-1"
            @click="handleUpload"
          >
            Importer
          </Button>
        </div>
      </div>
    </DialogContent>
  </Dialog>
</template>
