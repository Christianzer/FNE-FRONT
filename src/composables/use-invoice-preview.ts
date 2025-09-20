import { ref, readonly } from 'vue'
import { useAxios } from '@/composables/use-axios'
import type { FnePreviewResult } from '@/types/api'

export const useInvoicePreview = () => {
  const { axiosInstance } = useAxios()
  const isPreviewOpen = ref(false)
  const currentPreviewData = ref<FnePreviewResult | null>(null)
  const previewFormat = ref<'html' | 'json'>('html')
  const previewError = ref<string | null>(null)

  // Fonction pour récupérer l'aperçu HTML dans une modal
  const getInvoicePreview = async (doPiece: string, format: 'html' | 'json' = 'html') => {
    try {
      previewError.value = null
      previewFormat.value = format

      const { data } = await axiosInstance.get(`/api/fne/preview/${doPiece}`, {
        params: { format }
      })

      if (data.success && data.data) {
        currentPreviewData.value = data.data
        
        if (format === 'html' && data.data.content) {
          return data.data.content
        }
        
        return data.data
      } else {
        throw new Error('Données d\'aperçu manquantes dans la réponse')
      }
    } catch (error) {
      console.error('Erreur aperçu facture:', error)
      previewError.value = (error as Error).message
      throw error
    }
  }

  // Fonction pour ouvrir l'aperçu dans une modal
  const openInvoicePreview = async (doPiece: string, format: 'html' | 'json' = 'html') => {
    try {
      await getInvoicePreview(doPiece, format)
      isPreviewOpen.value = true
    } catch (error) {
      console.error('Erreur ouverture aperçu:', error)
    }
  }

  // Fonction pour fermer l'aperçu
  const closePreview = () => {
    isPreviewOpen.value = false
    currentPreviewData.value = null
    previewError.value = null
  }

  // Fonction pour obtenir l'aperçu JSON pour données structurées
  const getInvoicePreviewJson = async (doPiece: string) => {
    return getInvoicePreview(doPiece, 'json')
  }

  // Fonction pour afficher l'aperçu dans une nouvelle fenêtre (optionnelle)
  const openPreviewInNewWindow = async (doPiece: string) => {
    try {
      const htmlContent = await getInvoicePreview(doPiece, 'html')
      const newWindow = window.open('', '_blank')
      
      if (newWindow) {
        newWindow.document.write(`
          <!DOCTYPE html>
          <html>
            <head>
              <title>Aperçu Facture ${doPiece}</title>
              <style>
                body { 
                  font-family: Arial, sans-serif; 
                  margin: 20px;
                  background: white;
                }
                .invoice-preview {
                  max-width: 800px;
                  margin: 0 auto;
                  padding: 20px;
                  border: 1px solid #ddd;
                  border-radius: 8px;
                  background: white;
                  box-shadow: 0 2px 4px rgba(0,0,0,0.1);
                }
              </style>
            </head>
            <body>
              <div class="invoice-preview">
                ${htmlContent}
              </div>
            </body>
          </html>
        `)
        newWindow.document.close()
      }
    } catch (error) {
      console.error('Erreur ouverture dans nouvelle fenêtre:', error)
    }
  }

  return {
    // State
    isPreviewOpen: readonly(isPreviewOpen),
    currentPreviewData: readonly(currentPreviewData),
    previewFormat: readonly(previewFormat),
    previewError: readonly(previewError),
    
    // Actions
    getInvoicePreview,
    openInvoicePreview,
    closePreview,
    getInvoicePreviewJson,
    openPreviewInNewWindow
  }
}