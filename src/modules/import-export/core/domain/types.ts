/**
 * Taxinomia Interna do Sistema
 */
export type EntityType = 'company' | 'contact';

export interface TaxonomyField {
  /** Chave identificadora no sistema, ex: 'cnpj', 'email_address' */
  key: string;
  /** Nome amigável de exibição, ex: 'CNPJ', 'E-mail Principal' */
  label: string;
  type: 'string' | 'number' | 'boolean' | 'date';
  required: boolean;
  entity: EntityType;
  /** Dica semântica opcional para auxiliar a Vertex AI no mapeamento */
  description?: string;
}

/**
 * Metadados Extraídos do Arquivo (Enviados de forma segura para a IA)
 */
export interface ColumnMetadata {
  originalIndex: number;
  originalName: string;
}

/**
 * Mapeamento de Campos (Retornado pela IA ou preenchido manualmente)
 */
export type MappingConfidence = 'high' | 'medium' | 'low';

export interface FieldMapping {
  sourceColumn: string;
  /** null se a coluna deve ser ignorada */
  targetTaxonomyKey: string | null;
  confidence: MappingConfidence;
  suggestedByAI: boolean;
  /** true se o usuário alterou a sugestão da IA manualmente */
  manualOverride: boolean;
}

/**
 * Relatório de Validação de Dados
 */
export interface ValidationIssue {
  rowIndex: number;
  field: string;
  issueType: 'missing_required' | 'invalid_format' | 'business_rule';
  message: string;
}

/**
 * Linha de Dado Normalizado
 */
export interface OmitKeyMetadata {
  _originalRowIndex: number;
}

export type NormalizedRecord = OmitKeyMetadata & Record<string, any>;

/**
 * Objeto de Saída Intermediário do Pipeline
 * 
 * Contendo os metadados, mapeamento, dados normatizados prontas para gravação 
 * e um relatório de saúde/validação dos dados.
 */
export interface AIresult {
  metadata: {
    fileName: string;
    fileType: string;
    totalFileRows: number;
    extractedColumns: ColumnMetadata[];
  };
  mappings: FieldMapping[];
  normalizedData: NormalizedRecord[];
  validationReport: {
    totalValid: number;
    totalErrors: number;
    issues: ValidationIssue[];
  };
}
