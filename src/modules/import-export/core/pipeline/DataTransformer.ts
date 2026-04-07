import { AIresult, ColumnMetadata, FieldMapping, NormalizedRecord, TaxonomyField, ValidationIssue } from '../domain/types';
import ConfigurationService from '../../services/configurationService';

/**
 * Responsável por aplicar o Dicionário de Mapeamento (FieldMappings) 
 * contra as linhas brutas (Raw Row) emitidas pelo StreamingParser,
 * gerando os registros normalizados e os alertas de validação.
 */
export class DataTransformer {
    private mappings: FieldMapping[];
    private taxonomy: TaxonomyField[];
    private normalizedData: NormalizedRecord[] = [];
    private issues: ValidationIssue[] = [];
    private configService: ConfigurationService;

    constructor(mappings: FieldMapping[], taxonomy: TaxonomyField[]) {
        this.mappings = mappings;
        this.taxonomy = taxonomy;
        this.configService = ConfigurationService.getInstance();
    }

    /**
     * Recebe um lote (chunk) de linhas proveniente do parser.
     * Aplica a transformação de acordo com o mapeamento e regras de negócio.
     * 
     * @param rawChunk Chunk contendo um array de objetos (ou arrays) representando as planilhas
     * @param chunkStartIndex O índice base correspondente a este lote (para rastreabilidade de erros da linha)
     */
    public processChunk(rawChunk: Record<string, any>[], chunkStartIndex: number): void {
        rawChunk.forEach((rawRow, index) => {
            const rowIndex = chunkStartIndex + index + 1; // +1 para índice base humano (Linha 1, 2...)

            const record: NormalizedRecord = {
                _originalRowIndex: rowIndex
            };

            // Injeta os dados baseados no mapeamento ativo
            this.mappings.forEach(mapDef => {
                // Se a coluna foi ignorada no mapeamento, pula
                if (!mapDef.targetTaxonomyKey) return;

                // Recupera a regra taxinômica desta chave
                const taxField = this.taxonomy.find(t => t.key === mapDef.targetTaxonomyKey);
                if (!taxField) return;

                // Extrai valor bruto usando o nome da coluna original
                const rawValue = rawRow[mapDef.sourceColumn];

                // Regra de Tipagem (Type Casting)
                let parsedValue = rawValue;

                if (taxField.type === 'string' && rawValue != null) {
                    parsedValue = String(rawValue).trim();
                } else if (taxField.type === 'number') {
                    parsedValue = Number(rawValue);
                    if (isNaN(parsedValue)) {
                        parsedValue = null;
                        this.addIssue(rowIndex, taxField.key, 'invalid_format', `Valor esperado era Numérico, recebido: ${rawValue}`);
                    }
                } else if (taxField.type === 'boolean') {
                    const lowerStr = String(rawValue).toLowerCase().trim();
                    parsedValue = ['true', '1', 'sim', 's', 'yes', 'y'].includes(lowerStr);
                }

                // Regra de Validação de Preenchimento Obrigatório
                // 🆕 Respeita a configuração de campo obrigatório (não apenas taxonomia)
                const isFieldRequired = this.configService.isFieldRequired(taxField.key);
                if (isFieldRequired && (parsedValue === null || parsedValue === undefined || parsedValue === '')) {
                    this.addIssue(rowIndex, taxField.key, 'missing_required', `Campo obrigatório (${taxField.label}) não preenchido ou não localizado na importação.`);
                }

                record[taxField.key] = parsedValue;
            });

            this.normalizedData.push(record);
        });
    }

    private addIssue(rowIndex: number, field: string, issueType: ValidationIssue['issueType'], message: string) {
        this.issues.push({ rowIndex, field, issueType, message });
    }

    /**
     * Consolida todos os lotes processados e gera o objeto AIresult.
     */
    public buildFinalResult(
        fileName: string,
        fileType: string,
        totalRows: number,
        extractedColumns: ColumnMetadata[]
    ): AIresult {

        // Calcula linhas válidas vs com erro observando as métricas de validação
        const rowsWithErrors = new Set(this.issues.map(i => i.rowIndex)).size;
        const validRows = totalRows - rowsWithErrors;

        return {
            metadata: {
                fileName,
                fileType,
                totalFileRows: totalRows,
                extractedColumns
            },
            mappings: this.mappings,
            normalizedData: this.normalizedData,
            validationReport: {
                totalValid: validRows,
                totalErrors: rowsWithErrors,
                issues: this.issues
            }
        };
    }
}
