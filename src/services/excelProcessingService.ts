/**
 * excelProcessingService.ts
 *
 * Responsável por atuar como intermediário e enviar o arquivo 
 * carregado pelo usuário (CSV/XLSX) ao Microserviço Python.
 * Recebe o payload JSON estruturado do endpoint FastAPI e 
 * entrega os dados de preview com as colunas detectadas, sem
 * gerar gargalos de memória no container Node principal.
 */
import { ColumnMetadata } from '../modules/import-export/core/domain/types';

/** Estrutura de erro padronizada do error_handler.py */
export interface ImportErrorData {
    error: true;
    errorCode?: string;
    message: string;
    details?: string;
    suggestions?: string[];
    actionUrl?: string;
}

/** Erro lançado quando o Python retorna !response.ok com payload estruturado */
export class ImportEngineError extends Error {
    public readonly errorData: ImportErrorData;
    constructor(errorData: ImportErrorData) {
        super(errorData.message);
        this.name = 'ImportEngineError';
        this.errorData = errorData;
    }
}

export interface PythonEngineResponse {
    fileName?: string;
    encoding?: string;
    headers?: string[];
    previewRows?: any[];
    totalRows?: number;
    columnTypes?: Record<string, string>;
    warnings?: string[];
    detectedEntities?: { contacts: boolean; companies: boolean };
    suggestedMapping?: Record<string, string>;
    stats?: {
        analyzedRows: number;
        importedContacts: number;
        importedCompanies: number;
        ignored: string[];
    };
    error?: boolean;
    message?: string;
    details?: string;
}

export interface NodeParsedData {
    columns: ColumnMetadata[];
    previewRows: any[];
    totalRows: number;
    encoding: string;
    columnTypes?: Record<string, string>;
    warnings?: string[];
    detectedEntities?: { contacts: boolean; companies: boolean };
    suggestedMapping?: Record<string, string>;
    stats?: {
        analyzedRows: number;
        importedContacts: number;
        importedCompanies: number;
        ignored: string[];
    };
}

/**
 * Envia o arquivo à Engine Python mapeada em 'http://localhost:8000/parse-excel'.
 * Converte o retorno para a taxonomia Metadata requerida dentro do pipeline.
 */
export async function sendFileToPythonEngine(file: File, memoryDict?: Record<string, string>): Promise<NodeParsedData> {
    const formData = new FormData();
    formData.append('file', file);
    
    if (memoryDict && Object.keys(memoryDict).length > 0) {
        formData.append('memory', JSON.stringify(memoryDict));
    }

    try {
        const response = await fetch('http://localhost:8000/parse-excel', {
            method: 'POST',
            body: formData,
        });

        if (!response.ok) {
            // Tenta extrair o payload estruturado do error_handler.py
            try {
                const errData: ImportErrorData = await response.json();
                throw new ImportEngineError(errData);
            } catch (parseErr) {
                // Se não conseguir parsear, lança erro genérico
                if (parseErr instanceof ImportEngineError) throw parseErr;
                throw new ImportEngineError({
                    error: true,
                    errorCode: 'SERVER_ERROR',
                    message: `Erro ao comunicar com o servidor (${response.status})`,
                    details: `HTTP ${response.status} ${response.statusText}`,
                    suggestions: ['Verifique se o servidor Python está rodando', 'Tente novamente em instantes'],
                });
            }
        }

        const data: PythonEngineResponse = await response.json();

        if (data.error) {
            throw new Error(`Engine Processing Error: ${data.message} - ${data.details || ''}`);
        }

        // Conversao para nossa taxonomia local (import-export types)
        const extractedColumns: ColumnMetadata[] = (data.headers || []).map((h, index) => ({
            originalIndex: index,
            originalName: h
        }));

        return {
            columns: extractedColumns,
            previewRows: data.previewRows || [],
            totalRows: data.totalRows || 0,
            encoding: data.encoding || 'utf-8',
            columnTypes: data.columnTypes || {},
            warnings: data.warnings || [],
            detectedEntities: data.detectedEntities,
            suggestedMapping: data.suggestedMapping,
            stats: data.stats
        };

    } catch (error) {
        console.error("Falha ao se comunicar com o microservico Python", error);
        throw error;
    }
}
