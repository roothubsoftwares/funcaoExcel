/**
 * StreamingParser.ts
 *
 * Responsável por realizar a leitura de arquivos de importação
 * (CSV, Excel) utilizando processamento em streaming (CSV) ou
 * em memória (Excel) para extração inicial de dados e colunas.
 *
 * Este parser faz parte do pipeline de importação e retorna
 * os dados estruturados para as etapas posteriores de
 * detecção de colunas e mapeamento com IA.
 */
import { ColumnMetadata } from '../domain/types';
import Papa from 'papaparse';
import * as XLSX from 'xlsx';

export interface ParsePreviewResult {
    columns: string[];
    previewRows: any[];
    totalRows: number;
}

export interface ChunkProcessResult {
    metadata?: { extractedColumns: ColumnMetadata[] };
    dataChunk: any[];
    isLastChunk: boolean;
}

export type ChunkCallback = (result: ChunkProcessResult) => Promise<void>;

export class StreamingParser {
    private file: File;
    private extractedHeaders: ColumnMetadata[] | null = null;
    private rowsProcessedCount = 0;

    constructor(file: File) {
        this.file = file;
    }

    /**
     * Realiza a extração dos metadados iniciais e amostras de linhas 
     * para pré-visualização na interface do usuário.
     */
    public async parseForPreview(onProgress?: (progress: number) => void): Promise<ParsePreviewResult> {
        const isExcel = this.file.name.endsWith('.xlsx') || this.file.name.endsWith('.xls');

        if (isExcel) {
            return this.parseExcelForPreview(onProgress);
        } else {
            return this.parseCSVForPreview(onProgress);
        }
    }

    private async parseExcelForPreview(onProgress?: (progress: number) => void): Promise<ParsePreviewResult> {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();

            reader.onload = (e) => {
                try {
                    const data = e.target?.result;
                    if (onProgress) onProgress(30);

                    const workbook = XLSX.read(data, { type: 'array' });
                    if (onProgress) onProgress(60);

                    const firstSheetName = workbook.SheetNames[0];
                    const worksheet = workbook.Sheets[firstSheetName];

                    const jsonData = XLSX.utils.sheet_to_json<any[]>(worksheet, { header: 1 });
                    if (onProgress) onProgress(100);

                    if (jsonData.length === 0) {
                        return reject(new Error("Planilha vazia."));
                    }

                    const headers = (jsonData[0] as string[]).map(String);
                    const previewRows: any[] = [];
                    const maxPreview = Math.min(jsonData.length, 6);

                    for (let i = 1; i < maxPreview; i++) {
                        const rowArray = jsonData[i] || [];
                        const rowObj: Record<string, any> = {};
                        headers.forEach((h, idx) => {
                            rowObj[h] = rowArray[idx] ?? null;
                        });
                        previewRows.push(rowObj);
                    }

                    resolve({
                        columns: headers,
                        previewRows: previewRows,
                        totalRows: Math.max(0, jsonData.length - 1)
                    });
                } catch (error) {
                    reject(error);
                }
            };

            reader.onerror = (error) => reject(error);
            reader.readAsArrayBuffer(this.file);
        });
    }

    private async parseCSVForPreview(onProgress?: (progress: number) => void): Promise<ParsePreviewResult> {
        return new Promise((resolve, reject) => {
            let headers: string[] = [];
            const previewRows: any[] = [];
            let totalRows = 0;

            let simulateProgress = 0;
            const progressInterval = setInterval(() => {
                simulateProgress += 15;
                if (simulateProgress < 90 && onProgress) {
                    onProgress(simulateProgress);
                }
            }, 100);

            Papa.parse(this.file, {
                header: true,
                skipEmptyLines: true,
                encoding: "UTF-8",
                chunkSize: 1024 * 512,
                chunk: (results) => {
                    if (headers.length === 0 && results.meta.fields) {
                        headers = results.meta.fields;
                    }

                    for (const row of results.data) {
                        if (previewRows.length < 5) {
                            previewRows.push(row);
                        }
                    }

                    totalRows += results.data.length;
                },
                complete: () => {
                    clearInterval(progressInterval);
                    if (onProgress) onProgress(100);
                    resolve({
                        columns: headers,
                        previewRows,
                        totalRows
                    });
                },
                error: (error: Error) => {
                    clearInterval(progressInterval);
                    reject(error);
                }
            });
        });
    }

    /**
     * Mantém o processamento em chunks completo pra fase de transformação.
     * Adaptado para suportar CSV e Excel.
     */
    public async parseInChunks(onChunk: ChunkCallback): Promise<void> {
        const isExcel = this.file.name.endsWith('.xlsx') || this.file.name.endsWith('.xls');

        if (isExcel) {
            return new Promise((resolve, reject) => {
                const reader = new FileReader();
                reader.onload = async (e) => {
                    try {
                        const data = e.target?.result;
                        const workbook = XLSX.read(data, { type: 'array' });
                        const worksheet = workbook.Sheets[workbook.SheetNames[0]];
                        const jsonData = XLSX.utils.sheet_to_json<any>(worksheet);

                        if (jsonData.length > 0) {
                            const columns = Object.keys(jsonData[0]).map((h, i) => ({
                                originalIndex: i, originalName: h
                            }));
                            this.extractedHeaders = columns;
                            this.rowsProcessedCount = jsonData.length;

                            await onChunk({
                                metadata: { extractedColumns: columns },
                                dataChunk: jsonData,
                                isLastChunk: false
                            });
                        }
                        await onChunk({ dataChunk: [], isLastChunk: true });
                        resolve();
                    } catch (err) {
                        reject(err);
                    }
                };
                reader.readAsArrayBuffer(this.file);
            });
        }

        return new Promise((resolve, reject) => {
            Papa.parse(this.file, {
                header: true,
                skipEmptyLines: true,
                encoding: "UTF-8",
                chunkSize: 1024 * 1024 * 2,
                chunk: async (results: Papa.ParseResult<any>, parser: Papa.Parser) => {
                    parser.pause();
                    let chunkMetadata: { extractedColumns: ColumnMetadata[] } | undefined = undefined;

                    if (!this.extractedHeaders && results.meta.fields) {
                        this.extractedHeaders = results.meta.fields.map((fieldName, index) => ({
                            originalIndex: index,
                            originalName: fieldName,
                        }));
                        chunkMetadata = { extractedColumns: this.extractedHeaders };
                    }

                    const records = results.data;
                    this.rowsProcessedCount += records.length;

                    try {
                        await onChunk({
                            metadata: chunkMetadata,
                            dataChunk: records,
                            isLastChunk: false,
                        });
                    } catch (error) {
                        parser.abort();
                        return reject(error);
                    }
                    parser.resume();
                },
                complete: async () => {
                    await onChunk({ dataChunk: [], isLastChunk: true });
                    resolve();
                },
                error: (error: Error) => reject(error)
            });
        });
    }

    public getTotalProcessedRows(): number {
        return this.rowsProcessedCount;
    }
}
