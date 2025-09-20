import { ref, computed, readonly } from 'vue'
import { toast } from 'vue-sonner'
import { useProcessInvoiceMutation, useRetryInvoiceMutation, useProcessPendingMutation } from '@/services/api/fne.api'
import type { FneProcessResult, FneBatchProcessConfig } from '@/types/api'

export const useInvoiceProcessing = () => {
  const processingResult = ref<FneProcessResult | null>(null)
  const isProcessing = ref(false)
  const processingProgress = ref(0)
  const currentProcessingPiece = ref<string>('')
  
  const processInvoiceMutation = useProcessInvoiceMutation()
  const retryInvoiceMutation = useRetryInvoiceMutation()
  const processPendingMutation = useProcessPendingMutation()

  const processInvoice = async (invoiceData: { doPiece: string, doType: number }) => {
    try {
      isProcessing.value = true
      processingProgress.value = 0
      currentProcessingPiece.value = invoiceData.doPiece

      // Simulation du progrès
      processingProgress.value = 20
      toast.info(`Certification de ${invoiceData.doPiece} en cours...`)

      processingProgress.value = 50
      const result = await processInvoiceMutation.mutateAsync(invoiceData)
      
      processingProgress.value = 100
      processingResult.value = result

      // Vérifier le succès
      if (result.status === 'certified') {
        toast.success(`✅ Facture ${invoiceData.doPiece} certifiée avec succès!`)
      } else if (result.status === 'error') {
        toast.error(`❌ Erreur certification ${invoiceData.doPiece}: ${result.errorMessage}`)
      }

      return result
    } catch (error: any) {
      console.error('Erreur traitement facture:', error)
      
      // Gestion d'erreur détaillée selon votre format
      if (error?.response?.data) {
        const errorData = error.response.data
        if (!errorData.success && errorData.error) {
          toast.error(`❌ Certification échouée: ${errorData.error}`, {
            description: `Facture: ${errorData.data?.doPiece || invoiceData.doPiece}`,
            duration: 8000
          })
        }
      } else {
        toast.error(`❌ Erreur lors de la certification de ${invoiceData.doPiece}`)
      }
      throw error
    } finally {
      isProcessing.value = false
      setTimeout(() => {
        processingProgress.value = 0
        currentProcessingPiece.value = ''
      }, 3000)
    }
  }

  const retryInvoice = async (doPiece: string, reason?: string) => {
    try {
      isProcessing.value = true
      processingProgress.value = 0
      currentProcessingPiece.value = doPiece

      processingProgress.value = 30
      toast.info(`Nouvelle tentative de certification: ${doPiece}`)

      processingProgress.value = 60
      const result = await retryInvoiceMutation.mutateAsync({ doPiece, reason })
      
      processingProgress.value = 100
      processingResult.value = result

      if (result.status === 'certified') {
        toast.success(`✅ Retry réussi! Facture ${doPiece} certifiée`)
      } else if (result.status === 'error') {
        toast.error(`❌ Retry échoué pour ${doPiece}: ${result.errorMessage}`)
      }

      return result
    } catch (error: any) {
      console.error('Erreur retry facture:', error)
      
      if (error?.response?.data) {
        const errorData = error.response.data
        if (!errorData.success && errorData.error) {
          toast.error(`❌ Retry échoué: ${errorData.error}`, {
            description: `Facture: ${errorData.data?.doPiece || doPiece}`,
            duration: 8000
          })
        }
      } else {
        toast.error(`❌ Erreur lors du retry de ${doPiece}`)
      }
      throw error
    } finally {
      isProcessing.value = false
      setTimeout(() => {
        processingProgress.value = 0
        currentProcessingPiece.value = ''
      }, 3000)
    }
  }

  const processPendingInvoices = async (config: FneBatchProcessConfig = {}) => {
    try {
      isProcessing.value = true
      const result = await processPendingMutation.mutateAsync(config)
      return result
    } catch (error) {
      console.error('Erreur traitement lot:', error)
      throw error
    } finally {
      isProcessing.value = false
    }
  }

  const canProcess = computed(() => !isProcessing.value)

  const getProcessingStatus = () => {
    if (!isProcessing.value) return 'Prêt'
    if (processingProgress.value < 30) return 'Initialisation...'
    if (processingProgress.value < 70) return 'Certification en cours...'
    return 'Finalisation...'
  }

  return {
    processingResult: readonly(processingResult),
    isProcessing: readonly(isProcessing),
    processingProgress: readonly(processingProgress),
    currentProcessingPiece: readonly(currentProcessingPiece),
    canProcess,
    processInvoice,
    retryInvoice,
    processPendingInvoices,
    getProcessingStatus
  }
}