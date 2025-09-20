<script setup lang="ts">
import { Eye, FolderOpen, RotateCcw } from 'lucide-vue-next'
import { toast } from 'vue-sonner'

import type { FileWatcherStatus } from '@/types/api'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { useRetryFileErrorsMutation } from '@/services/api/file-watcher.api'

interface Props {
  status?: FileWatcherStatus
  loading?: boolean
}

defineProps<Props>()

const retryErrorsMutation = useRetryFileErrorsMutation()

async function handleRetryErrors() {
  try {
    const result = await retryErrorsMutation.mutateAsync()
    toast.success(`${result.processedCount} fichier(s) retraité(s)`)
  }
  catch (error) {
    toast.error('Erreur lors du retraitement des fichiers')
  }
}
</script>

<template>
  <Card>
    <CardHeader>
      <div class="flex items-center justify-between">
        <div>
          <CardTitle class="text-lg">
            Surveillance de Fichiers
          </CardTitle>
          <CardDescription>
            Statut du monitoring des répertoires
          </CardDescription>
        </div>
        <Badge
          v-if="!loading"
          :variant="status?.isWatching ? 'default' : 'destructive'"
        >
          <Eye class="w-3 h-3 mr-1" />
          {{ status?.isWatching ? 'Actif' : 'Inactif' }}
        </Badge>
      </div>
    </CardHeader>

    <CardContent v-if="loading" class="space-y-3">
      <Skeleton class="h-4 w-full" />
      <Skeleton class="h-4 w-3/4" />
      <Skeleton class="h-4 w-1/2" />
    </CardContent>

    <CardContent v-else class="space-y-4">
      <div class="space-y-2">
        <div class="flex items-center text-sm">
          <FolderOpen class="w-4 h-4 mr-2 text-muted-foreground" />
          <span class="font-medium">Répertoire:</span>
          <code class="ml-2 bg-muted px-2 py-1 rounded text-xs">
            {{ status?.watchDirectory }}
          </code>
        </div>

        <div v-if="status?.processingFiles && status.processingFiles.length > 0">
          <span class="text-sm font-medium">Fichiers en cours:</span>
          <div class="mt-2 space-y-1">
            <Badge
              v-for="file in status.processingFiles"
              :key="file"
              variant="secondary"
              class="mr-2"
            >
              {{ file }}
            </Badge>
          </div>
        </div>

        <div v-else class="text-sm text-muted-foreground">
          Aucun fichier en cours de traitement
        </div>
      </div>

      <Button
        :loading="retryErrorsMutation.isPending"
        variant="outline"
        size="sm"
        class="w-full"
        @click="handleRetryErrors"
      >
        <RotateCcw class="w-4 h-4 mr-2" />
        Relancer les Erreurs
      </Button>
    </CardContent>
  </Card>
</template>
