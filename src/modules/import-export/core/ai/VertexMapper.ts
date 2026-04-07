import { ColumnMetadata, FieldMapping, TaxonomyField } from '../domain/types';

export interface VertexAISuggestionResponse {
    suggestions: {
        sourceColumn: string;
        targetTaxonomyKey: string | null;
        confidence: 'high' | 'medium' | 'low';
        reason: string;
    }[];
}

/**
 * Serviço responsável pela comunicação segura com a Vertex AI.
 * 
 * REGRA DE SEGURANÇA: Este serviço NUNCA deve receber ou transmitir dados PII reais (linhas do arquivo).
 * Ele opera exclusivamente com a taxinomia do sistema e a lista de nomes das colunas (metadados).
 */
export class VertexMapperService {
    /**
     * Solicita à IA que sugira um mapeamento entre as colunas lidas do arquivo
     * e a taxonomia interna de propriedades da entidade alvo.
     * 
     * @param extractedColumns Metadados das colunas lidas do arquivo (ex: ["CNPJ da Filial", "Mail", "Phone num."])
     * @param taxonomy A taxonomia do sistema definindo os campos válidos (ex: cnpj, email, phone)
     * @returns Array de FieldMapping inicial com as sugestões
     */
    public async getSuggestedMapping(
        extractedColumns: ColumnMetadata[],
        taxonomy: TaxonomyField[]
    ): Promise<FieldMapping[]> {
        // Lista apenas com os nomes para o prompt da IA
        const sourceColumnsStr = extractedColumns.map(c => `"${c.originalName}"`).join(', ');

        // Lista da taxonomia com chave, tipo e descrição para contexto da IA
        const taxonomyStr = taxonomy.map(t =>
            `- ${t.key} (${t.type}): ${t.label}. Descrição: ${t.description || 'N/A'}`
        ).join('; ');

        const systemPrompt = `Você é um bot especialista em conformidade de dados B2B.
Sua missão é mapear as colunas de uma planilha para as chaves internas do nosso banco de dados.
Responda APENAS em formato JSON, sem Markdown adicional.
Taxonomia disponível do sistema:
${taxonomyStr}
    `;

        const userPrompt = `Abaixo estão as colunas extraídas de um arquivo do usuário:
[${sourceColumnsStr}]

Analise o nome de cada coluna e classifique a sua similaridade semântica com uma chave da taxonomia.
Se a coluna não se referir a nada na taxonomia, o \`targetTaxonomyKey\` deve ser null.
Emita o mapeamento classificando a confiança como "high", "medium" ou "low".

Formato de Saída esperado JSON (VertexAISuggestionResponse).`;

        try {
            // Simulação da chamada da API real do Google Cloud Vertex AI (Gemini Pro)
            // fetch('https://[REGION]-aiplatform.googleapis.com/v1/projects/[PROJECT_ID]/locations/[REGION]/publishers/google/models/gemini-1.5-pro:generateContent', ...)

            const mockedResponse = this.simulateGoogleVertexAISuggestion(extractedColumns, taxonomy);

            // Converte o retorno da IA para a nossa estrutura de domínio
            const fieldMappings: FieldMapping[] = extractedColumns.map(col => {
                const suggestion = mockedResponse.suggestions.find(s => s.sourceColumn === col.originalName);

                return {
                    sourceColumn: col.originalName,
                    targetTaxonomyKey: suggestion ? suggestion.targetTaxonomyKey : null,
                    confidence: suggestion ? suggestion.confidence : 'low',
                    suggestedByAI: true,
                    manualOverride: false
                };
            });

            return fieldMappings;
        } catch (error) {
            console.error('Falha ao comunicar com Vertex AI', error);
            // Fallback: se a IA falhar, gera um mapeamento vazio (tudo null) para mapeamento 100% manual
            return extractedColumns.map(col => ({
                sourceColumn: col.originalName,
                targetTaxonomyKey: null,
                confidence: 'low',
                suggestedByAI: false,
                manualOverride: false
            }));
        }
    }

    /**
     * Simula um LLM determinístico para demonstração
     */
    private simulateGoogleVertexAISuggestion(cols: ColumnMetadata[], taxonomy: TaxonomyField[]): VertexAISuggestionResponse {
        const suggestions: VertexAISuggestionResponse['suggestions'] = [];

        cols.forEach(col => {
            const lowerCol = col.originalName.toLowerCase();

            const taxMatch = taxonomy.find(t =>
                lowerCol.includes(t.key.toLowerCase()) ||
                lowerCol.includes(t.label.toLowerCase()) ||
                // Heurísticas básicas de simulação
                (lowerCol.includes('mail') && t.key === 'email') ||
                (lowerCol.includes('id') && t.key === 'cnpj') ||
                (lowerCol.includes('nome') && t.key === 'firstName')
            );

            if (taxMatch) {
                suggestions.push({
                    sourceColumn: col.originalName,
                    targetTaxonomyKey: taxMatch.key,
                    confidence: lowerCol === taxMatch.label.toLowerCase() ? 'high' : 'medium',
                    reason: 'Termos similares encontrados.'
                });
            } else {
                suggestions.push({
                    sourceColumn: col.originalName,
                    targetTaxonomyKey: null,
                    confidence: 'high',
                    reason: 'Nenhuma correspondência óbvia.'
                });
            }
        });

        return { suggestions };
    }
}
