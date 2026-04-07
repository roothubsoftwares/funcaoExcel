/**
 * aiMappingService.ts
 *
 * Placeholder da Camada de Integração de Mapeadores com LLMs (IA).
 * O objetivo futuro deste serviço será enviar somente as keys/headers 
 * capturadas pelo `excelProcessingService` em direção a Google Cloud 
 * ou Vertex AI, preservando o sigilo dos dados reais e devolvendo como 
 * eles se encaixam na `TaxonomyField` alvo.
 */
import { ColumnMetadata, TaxonomyField, FieldMapping } from '../modules/import-export/core/domain/types';

/**
 * [A IMPLEMENTAR NO FUTURO VERIFICADO]
 * Transfere a metadata limpa para mapeamentos com inteligência artificial.
 */
export async function mapHeadersToTaxonomy(
    extractedHeaders: ColumnMetadata[],
    taxonomyRules: TaxonomyField[]
): Promise<FieldMapping[]> {

    // TODO: Adicionar chamada Http cliente a API IA Vertex aqui.
    // Retornando mapeamento simulado vazio ou sem sugestões por enquanto.

    return extractedHeaders.map(header => ({
        sourceColumn: header.originalName,
        targetTaxonomyKey: null,
        confidence: 'low',
        suggestedByAI: false,
        manualOverride: false
    }));
}
