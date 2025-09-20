export interface Invoice {
  cbMarq: number
  DO_Piece: string
  DO_Type: number
  DO_Date: string
  DO_Ref: string
  DO_Tiers: string
  DO_TotalHT: number
  DO_TotalHTNet?: number
  DO_TotalTTC: number
  DO_TotalRemise?: number
  DO_NetAPayer: number
  DO_Statut: number
  CT_Num: string
  CT_Intitule: string
  CT_Contact?: string
  CT_Telephone?: string
  CT_EMail?: string
  CT_Adresse?: string
  CT_Ville?: string
  CT_CodePostal?: string
  CT_Pays?: string
  CT_Siret?: string
  CT_Identifiant?: string
  CO_No: number
  DE_No: number
  DO_FNE_Status: number | null
  DO_FNE_Reference: string | null
  DO_FNE_Token: string | null
  DO_FNE_QRCode: string | null
  DO_FNE_DateCertif: string | null
  DO_FNE_ErrorMessage: string | null
  DO_FNE_RetryCount: number
  DO_FNE_LastAttempt: string | null
  DO_FNE_Balance: number
}

export interface InvoiceDetails {
  header: {
    cbMarq: number
    DO_Piece: string
    DO_Type: number
    DO_Date: string
    DO_Ref: string
    DO_Tiers: string
    DO_TotalHTNet: number
    DO_TotalTTC: number
    DO_NetAPayer: number
    DO_Statut: number
    CO_No: number
    DE_No: number
    DO_FNE_Status: number | null
    DO_FNE_Reference: string | null
    DO_FNE_Token: string | null
    DO_FNE_QRCode: string | null
    DO_FNE_DateCertif: string | null
    DO_FNE_ErrorMessage: string | null
    DO_FNE_RetryCount: number
    DO_FNE_LastAttempt: string | null
    DO_FNE_Balance: number | null
  }
  lines: {
    cbMarq: number
    DO_Piece: string
    DL_Ligne: number
    AR_Ref: string
    DL_Design: string
    DL_Qte: number
    DL_PrixUnitaire: number
    DL_MontantHT: number
    DL_MontantTTC: number
    DL_Taxe1: number
    DL_TypeTaxe1: number
    DL_CodeTaxe1: string | null
    DL_Taxe2: number
    DL_TypeTaxe2: number
    DL_CodeTaxe2: string | null
    DL_Taxe3: number
    DL_TypeTaxe3: number
    DL_CodeTaxe3: string | null
    DL_Remise01REM_Valeur: number
    DL_Remise01REM_Type: number
  }[]
  client: {
    CT_Num: string
    CT_Intitule: string
    CT_Contact: string
    CT_Telephone: string
    CT_EMail: string
    CT_Adresse: string
    CT_Ville: string
    CT_CodePostal: string
    CT_Pays: string
    CT_Siret: string
    CT_Identifiant: string
  }
}

export interface InvoiceItem {
  id: string
  reference: string
  description: string
  quantity: number
  unitPrice: string
  totalPrice: string
  tvaRate: string
  tvaAmount: string
}

export interface InvoiceStatistics {
  total: number
  pending: number
  certified: number
  error: number
}

export interface PaginationInfo {
  totalCount: number
  limit: number
  offset: number
  totalPages: number
  currentPage: number
}

export interface FilterInfo {
  limit: number
  offset: number
  dateFrom: string | null
  dateTo: string | null
  fneStatus: number | null
  doType: number | null
  clientCode: string | null
  doPiece: string | null
}

export interface SageInvoicesResponse {
  invoices: Invoice[]
  pagination: PaginationInfo
  filters: FilterInfo
}

export interface PaginatedResponse<T> {
  data: T[]
  total: number
  page: number
  limit: number
  totalPages: number
}

export interface CreateInvoiceDto {
  reference: string
  issueDate: string
  dueDate?: string
  clientName: string
  clientNcc?: string
  establishment: string
  pointOfSale: string
  template: 'B2B' | 'B2C' | 'B2G' | 'B2F'
  type: 'sale' | 'purchase' | 'refund'
  paymentMethod: 'cash' | 'card' | 'check' | 'mobile-money' | 'transfer' | 'deferred'
  items: CreateInvoiceItemDto[]
}

export interface CreateInvoiceItemDto {
  name: string
  description?: string
  quantity: number
  unitPrice: number
  vatType: 'TVA' | 'TVAB' | 'TVAC'
}

export interface UpdateInvoiceDto extends Partial<CreateInvoiceDto> {}

export interface SageInvoiceFilters {
  limit?: number
  offset?: number
  dateFrom?: string
  dateTo?: string
  fneStatus?: number
  doType?: number
  clientCode?: string
  doPiece?: string
}

export interface InvoiceFilters {
  page?: number
  limit?: number
  status?: Invoice['DO_FNE_Status']
  reference?: string
  clientNcc?: string
  establishment?: string
  pointOfSale?: string
  dateFrom?: string
  dateTo?: string
}

export interface BatchCertifyResult {
  processed: number
  successful: number
  failed: number
  errors: Array<{
    reference: string
    error: string
  }>
}

export interface FneConnectionTest {
  success: boolean
  message: string
}

export interface FneTokenValidation {
  valid: boolean
  message: string
}

export interface FileWatcherStatus {
  watchDirectory: string
  processingFiles: string[]
  isWatching: boolean
}

export interface FileWatcherRetryResult {
  processedCount: number
  errors: string[]
}

export interface InvoiceValidation {
  isValid: boolean
  errors: string[]
}

export interface HealthCheck {
  status: string
  timestamp: string
  service: string
  version: string
}

export interface SageInvoiceHeader {
  cbMarq: number
  DO_Piece: string
  DO_Type: number
  DO_Date: string
  DO_Ref: string
  DO_Tiers: string
  DO_TotalHT: number
  DO_TotalTTC: number
  DO_NetAPayer: number
  DO_Statut: number
  CO_No: number
  DE_No: number
  DO_FNE_Status: number | null
  DO_FNE_Reference: string | null
  DO_FNE_Token: string | null
  DO_FNE_QRCode: string | null
  DO_FNE_DateCertif: string | null
  DO_FNE_ErrorMessage: string | null
  DO_FNE_RetryCount: number | null
  DO_FNE_LastAttempt: string | null
  DO_FNE_Balance: number | null
}

export interface SageInvoiceLine {
  cbMarq: number
  DO_Piece: string
  DL_Ligne: number
  AR_Ref: string | null
  DL_Design: string
  DL_Qte: number
  DL_PrixUnitaire: number
  DL_MontantHT: number
  DL_MontantTTC: number
  DL_Taxe1: number
  DL_TypeTaxe1: number
  DL_CodeTaxe1: string | null
  DL_Taxe2: number
  DL_TypeTaxe2: number
  DL_CodeTaxe2: string | null
  DL_Taxe3: number
  DL_TypeTaxe3: number
  DL_CodeTaxe3: string | null
  DL_Remise01REM_Valeur: number
  DL_Remise01REM_Type: number
}

export interface SageInvoiceClient {
  CT_Num: string
  CT_Intitule: string
  CT_Contact: string
  CT_Telephone: string
  CT_EMail: string
  CT_Adresse: string
  CT_Ville: string
  CT_CodePostal: string
  CT_Pays: string
  CT_Siret: string
  CT_Identifiant: string
}

export interface SageInvoiceDetails {
  header: SageInvoiceHeader
  lines: SageInvoiceLine[]
  client: SageInvoiceClient
}

// === NOUVEAUX TYPES FNE (basés sur la documentation) ===

export interface FneProcessResult {
  doPiece: string
  status: 'certified' | 'error' | 'in_progress'
  reference?: string
  token?: string
  qrCode?: string
  processingTime?: number
  errorMessage?: string
  balance?: number
}

export interface FneStats {
  totalInvoices: number
  processedInvoices: number
  pendingInvoices: number
  errorInvoices: number
  certifiedInvoices: number
  lastProcessed?: string
}

export interface FneErrorInvoice {
  DO_Piece: string
  DO_Type: number
  DO_FNE_Status: number
  DO_FNE_ErrorMessage: string
  DO_FNE_RetryCount: number
  DO_FNE_LastAttempt: string
  DO_Date: string
  DO_TotalTTC: number
  CT_Intitule?: string
}

export interface FneBatchProcessConfig {
  limit?: number
  maxRetries?: number
  sandbox?: boolean
}

export interface FneBatchProcessResult {
  processed: number
  successful: number
  errors: number
  results: Array<{
    doPiece: string
    success: boolean
    reference?: string
    error?: string
  }>
}

export interface FneHealthStatus {
  status: string
  timestamp: string
  database: {
    status: string
    connected: boolean
    poolStats?: {
      size: number
      available: number
      pending: number
      borrowed: number
      totalConnections?: number
      idleConnections?: number
      activeConnections?: number
    }
  }
  fneApi: {
    connected: boolean
    environment: string
    responseTime: number
  }
  version: string
}

export interface FneConfiguration {
  [key: string]: any
  api_url?: string
  api_key?: string
  environment?: string
  sandbox?: boolean
}

export interface FneInvoiceLogs {
  Id: number
  DO_Piece: string
  ApiEndpoint: string
  StatusCode: number
  ProcessingTime: number
  CreatedAt: string
  ErrorMessage?: string
  RequestBody?: string
  ResponseBody?: string
}

export interface FneValidationResult {
  isValid: boolean
  errors: string[]
  warnings: string[]
  invoiceType?: string
  template?: string
  itemCount?: number
  recommendations?: string[]
}

export interface FnePrintResult {
  content: string
  filename: string
  contentType: string
  size: number
}

export interface FnePreviewResult {
  content: string
  format: 'html' | 'json' | 'pdf'
  metadata?: {
    doPiece: string
    generatedAt: string
    template: string
  }
}

export interface FneTestCertificationResult {
  sageInvoice: SageInvoiceDetails
  fneRequest: any
  certificationResult: FneProcessResult
  testStatus: 'success' | 'warning' | 'error'
  messages: string[]
}

// === CONSTANTES FNE (selon documentation) ===

export const FNE_STATUS = {
  NOT_PROCESSED: 0,    // Non traité
  PROCESSING: 1,       // En cours de traitement  
  CERTIFIED: 2,        // Certifié FNE
  ERROR: 3            // Erreur de traitement
} as const

export const DOC_TYPES = {
  SALE: 6,
  REFUND: 7
} as const

export const FNE_TEMPLATES = {
  B2C: 'B2C',
  B2B: 'B2B',
  B2G: 'B2G',
  B2F: 'B2F'
} as const

export const PAYMENT_METHODS = {
  CASH: 'cash',
  CARD: 'card',
  CHECK: 'check',
  MOBILE_MONEY: 'mobile-money',
  TRANSFER: 'transfer',
  DEFERRED: 'deferred'
} as const

// === UTILITAIRES ===

export function getFneStatusColor(status: number): string {
  const colors = {
    0: 'gray',   // NOT_PROCESSED
    1: 'orange', // PROCESSING
    2: 'green',  // CERTIFIED
    3: 'red'     // ERROR
  }
  return colors[status as keyof typeof colors] || 'gray'
}

export function getFneStatusLabel(status: number): string {
  const labels = {
    0: 'Non traité',
    1: 'En cours',
    2: 'Certifié',
    3: 'Erreur'
  }
  return labels[status as keyof typeof labels] || 'Inconnu'
}

export type FneStatusType = typeof FNE_STATUS[keyof typeof FNE_STATUS]

