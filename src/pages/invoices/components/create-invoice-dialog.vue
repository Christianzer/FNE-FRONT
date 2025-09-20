<script setup lang="ts">
import { Plus, Trash2 } from 'lucide-vue-next'
import { toast } from 'vue-sonner'

import type { CreateInvoiceDto } from '@/types/api'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { useCreateInvoiceMutation } from '@/services/api/invoices.api'

interface Props {
  open: boolean
}

const props = defineProps<Props>()
const emit = defineEmits<{
  'update:open': [value: boolean]
}>()

const createMutation = useCreateInvoiceMutation()

const form = ref<CreateInvoiceDto>({
  reference: '',
  issueDate: new Date().toISOString().split('T')[0],
  clientName: '',
  clientNcc: '',
  establishment: '',
  pointOfSale: '',
  template: 'B2C',
  type: 'sale',
  paymentMethod: 'cash',
  items: [
    {
      name: '',
      description: '',
      quantity: 1,
      unitPrice: 0,
      vatType: 'TVA',
    },
  ],
})

const templateOptions = [
  { value: 'B2B', label: 'Business to Business' },
  { value: 'B2C', label: 'Business to Consumer' },
  { value: 'B2G', label: 'Business to Government' },
  { value: 'B2F', label: 'Business to Foreign' },
]

const typeOptions = [
  { value: 'sale', label: 'Vente' },
  { value: 'purchase', label: 'Achat' },
  { value: 'refund', label: 'Avoir' },
]

const paymentOptions = [
  { value: 'cash', label: 'Espèces' },
  { value: 'card', label: 'Carte' },
  { value: 'check', label: 'Chèque' },
  { value: 'mobile-money', label: 'Mobile Money' },
  { value: 'transfer', label: 'Virement' },
  { value: 'deferred', label: 'Différé' },
]

const vatOptions = [
  { value: 'TVA', label: 'TVA (18%)' },
  { value: 'TVAB', label: 'TVAB (9%)' },
  { value: 'TVAC', label: 'TVAC (0%)' },
]

function addItem() {
  form.value.items.push({
    name: '',
    description: '',
    quantity: 1,
    unitPrice: 0,
    vatType: 'TVA',
  })
}

function removeItem(index: number) {
  if (form.value.items.length > 1) {
    form.value.items.splice(index, 1)
  }
}

async function handleSubmit() {
  try {
    await createMutation.mutateAsync(form.value)
    toast.success('Facture créée avec succès')
    emit('update:open', false)

    // Reset form
    form.value = {
      reference: '',
      issueDate: new Date().toISOString().split('T')[0],
      clientName: '',
      clientNcc: '',
      establishment: '',
      pointOfSale: '',
      template: 'B2C',
      type: 'sale',
      paymentMethod: 'cash',
      items: [{
        name: '',
        description: '',
        quantity: 1,
        unitPrice: 0,
        vatType: 'TVA',
      }],
    }
  }
  catch (error) {
    toast.error('Erreur lors de la création')
  }
}
</script>

<template>
  <Dialog :open="open" @update:open="emit('update:open', $event)">
    <DialogContent class="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
      <DialogHeader>
        <DialogTitle>Nouvelle Facture</DialogTitle>
        <DialogDescription>
          Créer une nouvelle facture manuellement
        </DialogDescription>
      </DialogHeader>

      <form class="space-y-6" @submit.prevent="handleSubmit">
        <!-- Basic Info -->
        <div class="grid grid-cols-2 gap-4">
          <div class="space-y-2">
            <Label for="reference">Référence *</Label>
            <Input
              id="reference"
              v-model="form.reference"
              required
              placeholder="FAC-2024-001"
            />
          </div>
          <div class="space-y-2">
            <Label for="issue-date">Date d'émission *</Label>
            <Input
              id="issue-date"
              v-model="form.issueDate"
              type="date"
              required
            />
          </div>
        </div>

        <!-- Client Info -->
        <div class="space-y-4">
          <h3 class="text-lg font-medium">
            Informations Client
          </h3>
          <div class="grid grid-cols-2 gap-4">
            <div class="space-y-2">
              <Label for="client-name">Nom Client *</Label>
              <Input
                id="client-name"
                v-model="form.clientName"
                required
                placeholder="Nom du client"
              />
            </div>
            <div class="space-y-2">
              <Label for="client-ncc">NCC Client</Label>
              <Input
                id="client-ncc"
                v-model="form.clientNcc"
                placeholder="Numéro de compte contribuable"
              />
            </div>
          </div>
        </div>

        <!-- Business Info -->
        <div class="space-y-4">
          <h3 class="text-lg font-medium">
            Informations Établissement
          </h3>
          <div class="grid grid-cols-2 gap-4">
            <div class="space-y-2">
              <Label for="establishment">Établissement *</Label>
              <Input
                id="establishment"
                v-model="form.establishment"
                required
                placeholder="Code établissement"
              />
            </div>
            <div class="space-y-2">
              <Label for="pos">Point de Vente *</Label>
              <Input
                id="pos"
                v-model="form.pointOfSale"
                required
                placeholder="Code point de vente"
              />
            </div>
          </div>

          <div class="grid grid-cols-3 gap-4">
            <div class="space-y-2">
              <Label for="template">Template *</Label>
              <Select v-model="form.template">
                <SelectTrigger id="template">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem
                    v-for="option in templateOptions"
                    :key="option.value"
                    :value="option.value"
                  >
                    {{ option.label }}
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div class="space-y-2">
              <Label for="type">Type *</Label>
              <Select v-model="form.type">
                <SelectTrigger id="type">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem
                    v-for="option in typeOptions"
                    :key="option.value"
                    :value="option.value"
                  >
                    {{ option.label }}
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div class="space-y-2">
              <Label for="payment">Paiement *</Label>
              <Select v-model="form.paymentMethod">
                <SelectTrigger id="payment">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem
                    v-for="option in paymentOptions"
                    :key="option.value"
                    :value="option.value"
                  >
                    {{ option.label }}
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        <!-- Items -->
        <div class="space-y-4">
          <div class="flex items-center justify-between">
            <h3 class="text-lg font-medium">
              Articles
            </h3>
            <Button type="button" variant="outline" size="sm" @click="addItem">
              <Plus class="w-4 h-4 mr-2" />
              Ajouter
            </Button>
          </div>

          <div class="space-y-4">
            <div
              v-for="(item, index) in form.items"
              :key="index"
              class="p-4 border rounded-lg space-y-3"
            >
              <div class="flex items-center justify-between">
                <span class="font-medium">Article {{ index + 1 }}</span>
                <Button
                  v-if="form.items.length > 1"
                  type="button"
                  variant="ghost"
                  size="sm"
                  @click="removeItem(index)"
                >
                  <Trash2 class="w-4 h-4" />
                </Button>
              </div>

              <div class="grid grid-cols-2 gap-3">
                <div class="space-y-2">
                  <Label>Nom *</Label>
                  <Input v-model="item.name" required placeholder="Nom de l'article" />
                </div>
                <div class="space-y-2">
                  <Label>TVA</Label>
                  <Select v-model="item.vatType">
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem
                        v-for="option in vatOptions"
                        :key="option.value"
                        :value="option.value"
                      >
                        {{ option.label }}
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div class="grid grid-cols-2 gap-3">
                <div class="space-y-2">
                  <Label>Quantité *</Label>
                  <Input
                    v-model.number="item.quantity"
                    type="number"
                    min="1"
                    required
                  />
                </div>
                <div class="space-y-2">
                  <Label>Prix Unitaire (FCFA) *</Label>
                  <Input
                    v-model.number="item.unitPrice"
                    type="number"
                    min="0"
                    step="0.01"
                    required
                  />
                </div>
              </div>

              <div class="space-y-2">
                <Label>Description</Label>
                <Textarea
                  v-model="item.description"
                  placeholder="Description optionnelle"
                  rows="2"
                />
              </div>
            </div>
          </div>
        </div>

        <div class="flex gap-2">
          <Button
            type="button"
            variant="outline"
            class="flex-1"
            @click="emit('update:open', false)"
          >
            Annuler
          </Button>
          <Button
            type="submit"
            :loading="createMutation.isPending"
            class="flex-1"
          >
            Créer Facture
          </Button>
        </div>
      </form>
    </DialogContent>
  </Dialog>
</template>
