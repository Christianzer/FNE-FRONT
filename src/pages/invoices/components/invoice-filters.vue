<script setup lang="ts">
import { Filter } from 'lucide-vue-next'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

const emit = defineEmits<{
  change: [filters: typeof filters.value]
}>()

const filters = ref({
  fneStatus: 'all',
  doType: 'all',
  clientCode: '',
  dateFrom: '',
  dateTo: '',
})

const fneStatusOptions = [
  { value: 'all', label: 'Tous les statuts FNE' },
  { value: '0', label: 'Non traité' },
  { value: '1', label: 'En cours de traitement' },
  { value: '2', label: 'Certifié avec succès' },
  { value: '3', label: 'Erreur de traitement' },
]

const doTypeOptions = [
  { value: 'all', label: 'Tous les types' },
  { value: '6', label: 'Facture de vente' },
  { value: '7', label: 'Avoir/Remboursement' },
]

function applyFilters() {
  const cleanFilters = Object.entries(filters.value).reduce((acc, [key, value]) => {
    if (value && value !== 'all') {
      // Convert numeric strings to numbers for fneStatus and doType
      if (key === 'fneStatus' || key === 'doType') {
        acc[key] = Number(value)
      } else {
        acc[key] = value
      }
    }
    return acc
  }, {} as Record<string, any>)

  emit('change', cleanFilters)
}

function clearFilters() {
  filters.value = {
    fneStatus: 'all',
    doType: 'all',
    clientCode: '',
    dateFrom: '',
    dateTo: '',
  }
  emit('change', {})
}

const hasActiveFilters = computed(() =>
  Object.values(filters.value).some(value => value !== '' && value !== 'all'),
)
</script>

<template>
  <Popover>
    <PopoverTrigger as-child>
      <Button variant="outline" size="sm" class="h-10">
        <Filter class="w-4 h-4 mr-2" />
        Filtres
        <Badge v-if="hasActiveFilters" variant="secondary" class="ml-2">
          •
        </Badge>
      </Button>
    </PopoverTrigger>
    <PopoverContent class="w-80">
      <div class="space-y-4">
        <h4 class="font-medium leading-none">
          Filtres
        </h4>

        <div class="grid gap-4">
          <div class="space-y-2">
            <Label for="fne-status-filter">Statut FNE</Label>
            <Select v-model="filters.fneStatus">
              <SelectTrigger id="fne-status-filter">
                <SelectValue placeholder="Sélectionner un statut FNE" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem
                  v-for="option in fneStatusOptions"
                  :key="option.value"
                  :value="option.value"
                >
                  {{ option.label }}
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div class="space-y-2">
            <Label for="do-type-filter">Type de Document</Label>
            <Select v-model="filters.doType">
              <SelectTrigger id="do-type-filter">
                <SelectValue placeholder="Sélectionner un type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem
                  v-for="option in doTypeOptions"
                  :key="option.value"
                  :value="option.value"
                >
                  {{ option.label }}
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div class="space-y-2">
            <Label for="client-code-filter">Code Client</Label>
            <Input
              id="client-code-filter"
              v-model="filters.clientCode"
              placeholder="Code client Sage"
            />
          </div>

          <div class="grid grid-cols-2 gap-2">
            <div class="space-y-2">
              <Label for="date-from">Date de</Label>
              <Input
                id="date-from"
                v-model="filters.dateFrom"
                type="date"
              />
            </div>
            <div class="space-y-2">
              <Label for="date-to">Date à</Label>
              <Input
                id="date-to"
                v-model="filters.dateTo"
                type="date"
              />
            </div>
          </div>
        </div>

        <div class="flex gap-2">
          <Button size="sm" class="flex-1" @click="applyFilters">
            Appliquer
          </Button>
          <Button
            variant="outline"
            size="sm"
            :disabled="!hasActiveFilters"
            @click="clearFilters"
          >
            Effacer
          </Button>
        </div>
      </div>
    </PopoverContent>
  </Popover>
</template>
