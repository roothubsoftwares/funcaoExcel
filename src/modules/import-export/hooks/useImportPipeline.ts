/**
 * useImportPipeline.ts
 *
 * Responsável por gerenciar os estados do processo de importação.
 * Controla upload, progresso do parser, e mantém os dados de preview.
 */
import { useState, useCallback } from 'react';
import { AIresult, ColumnMetadata, FieldMapping, TaxonomyField } from '../core/domain/types';
import { StreamingParser } from '../core/pipeline/StreamingParser';
import { VertexMapperService } from '../core/ai/VertexMapper';
import { DataTransformer } from '../core/pipeline/DataTransformer';
import { sendFileToPythonEngine, ImportEngineError, ImportErrorData } from '../../../services/excelProcessingService';
import { getMappingMemory } from '../mocks/mappingMemory';

const vertexMapper = new VertexMapperService();

export type PipelineStatus = 'idle' | 'uploading' | 'parsing' | 'parsed' | 'ai_mapping' | 'awaiting_review' | 'transforming' | 'completed' | 'error';

export function useImportPipeline(taxonomy: TaxonomyField[]) {
    const [status, setStatus] = useState<PipelineStatus>('idle');
    const [error, setError] = useState<string | null>(null);
    const [importError, setImportError] = useState<ImportErrorData | null>(null);
    const [progress, setProgress] = useState<number>(0);

    const [fileToProcess, setFileToProcess] = useState<File | null>(null);
    const [extractedColumns, setExtractedColumns] = useState<ColumnMetadata[]>([]);
    const [previewRows, setPreviewRows] = useState<any[]>([]);
    const [activeMappings, setActiveMappings] = useState<FieldMapping[]>([]);
    
    // Novos estados de IA da importação
    const [detectedEntities, setDetectedEntities] = useState<{contacts: boolean; companies: boolean}>({contacts: false, companies: false});
    const [suggestedMapping, setSuggestedMapping] = useState<Record<string, string>>({});
    const [importStats, setImportStats] = useState<any>(null);
    const [warnings, setWarnings] = useState<string[]>([]);

    const [finalResult, setFinalResult] = useState<AIresult | null>(null);

    const handleFileUpload = useCallback(async (file: File) => {
        try {
            setStatus('uploading');
            setError(null);
            setImportError(null);
            setProgress(0);
            setFileToProcess(file);

            setStatus('parsing');
            setProgress(30);

            // Refatoração: Delega a leitura pesada, detecção de columns, e encoding para API Python.
            const memory = getMappingMemory();
            const parsedData = await sendFileToPythonEngine(file, memory);
            setProgress(80);

            setExtractedColumns(parsedData.columns);
            setPreviewRows(parsedData.previewRows);
            
            if (parsedData.detectedEntities) setDetectedEntities(parsedData.detectedEntities);
            if (parsedData.suggestedMapping) setSuggestedMapping(parsedData.suggestedMapping);
            if (parsedData.stats) setImportStats(parsedData.stats);
            if (parsedData.warnings) setWarnings(parsedData.warnings);
            
            setProgress(100);

            setStatus('parsed');

        } catch (err: any) {
            console.error(err);
            if (err instanceof ImportEngineError) {
                // Erro estruturado do Python: expor o payload completo para o modal
                setImportError(err.errorData);
                setError(null);
            } else {
                // Erro genérico de rede / timeout
                setError(err?.message || 'Falha ao processar arquivo no Microserviço Python.');
            }
            setStatus('error');
        }
    }, [taxonomy]);

    const confirmMappingAndImport = useCallback(async (approvedMappings: FieldMapping[]) => {
        if (!fileToProcess) return;

        try {
            setStatus('transforming');
            setActiveMappings(approvedMappings);

            const transformer = new DataTransformer(approvedMappings, taxonomy);
            const parser = new StreamingParser(fileToProcess);

            let chunkStartIndex = 0;

            await parser.parseInChunks(async (chunk) => {
                if (chunk.dataChunk.length > 0) {
                    transformer.processChunk(chunk.dataChunk, chunkStartIndex);
                    chunkStartIndex += chunk.dataChunk.length;
                }
            });

            const totalRows = parser.getTotalProcessedRows();
            const resultObj = transformer.buildFinalResult(fileToProcess.name, fileToProcess.type, totalRows, extractedColumns);

            setFinalResult(resultObj);
            setStatus('completed');

        } catch (err: any) {
            console.error(err);
            setError(err?.message || 'Falha na fase de transformação de dados.');
            setStatus('error');
        }
    }, [fileToProcess, extractedColumns, taxonomy]);

    return {
        status,
        error,
        importError,
        progress,
        extractedColumns,
        previewRows,
        activeMappings,
        finalResult,
        detectedEntities,
        suggestedMapping,
        importStats,
        warnings,
        handleFileUpload,
        confirmMappingAndImport
    };
}
