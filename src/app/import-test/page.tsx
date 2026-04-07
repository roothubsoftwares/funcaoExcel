/**
 * src/app/import-test/page.tsx
 *
 * Responsável por renderizar a interface de testes do módulo
 * de importação e exportação (fase MVP) utilizando mocks.
 *
 * Fluxo implementado:
 * Upload -> Preview -> Auto Mapping -> Manual Mapping (se nec.) -> Mock Import
 */
'use client';

import React, { useState, useEffect } from 'react';
import { FileUploader } from '../../modules/import-export/components/upload/FileUploader';
import { useImportPipeline } from '../../modules/import-export/hooks/useImportPipeline';
import { TaxonomyField } from '../../modules/import-export/core/domain/types';

import { ImportPreviewTable } from '../../modules/import-export/components/ImportPreviewTable';
import { ImportResultSummary, ImportResultData } from '../../modules/import-export/components/ImportResultSummary';
import { ImportErrorModal } from '../../modules/import-export/components/ImportErrorModal';

import { autoMapColumns } from '../../modules/import-export/utils/columnAutoMapper';
import { processImport } from '../../modules/import-export/services/importMappingService';
import { saveMappingMemory } from '../../modules/import-export/mocks/mappingMemory';

// O CSS do globals.css está na raiz do projeto
import '../../../globals.css';

const mockTaxonomy: TaxonomyField[] = [
    { key: 'company_name', label: 'Nome da Empresa', type: 'string', required: true, entity: 'company' }
];

type AppMappingStep = 'idle' | 'preview' | 'mapping' | 'summary';

export default function ImportTestPage() {
    const {
        status,
        error,
        importError,
        progress,
        extractedColumns,
        previewRows,
        detectedEntities,
        suggestedMapping,
        importStats,
        warnings,
        handleFileUpload
    } = useImportPipeline(mockTaxonomy);

    const [mappingStep, setMappingStep] = useState<AppMappingStep>('idle');
    const [finalMapping, setFinalMapping] = useState<Record<string, string>>({});
    const [unmappedCols, setUnmappedCols] = useState<string[]>([]);
    
    // O importResult final vai preferir o stats do python
    const [importResult, setImportResult] = useState<any>(null);
    const [showModal, setShowModal] = useState(false);

    // Efeito para disparar o auto-mapping assim que o arquivo for lido (status 'parsed')
    useEffect(() => {
        if (status === 'parsed' && extractedColumns.length > 0) {
            const automap = suggestedMapping && Object.keys(suggestedMapping).length > 0 
                ? suggestedMapping 
                : autoMapColumns(colNames);
            
            // Garantir que as colunas não mapeadas tenham valor default 'ignore'
            const defaultMapping = { ...automap };
            colNames.forEach(col => {
                if (!defaultMapping[col]) {
                    defaultMapping[col] = 'ignore';
                }
            });
            
            setFinalMapping(defaultMapping);
            setMappingStep('preview');
        }
    }, [status, extractedColumns, suggestedMapping]);

    const colNames = extractedColumns.map(c => c.originalName);

    const handleMappingChange = (col: string, systemField: string) => {
        setFinalMapping(prev => ({
            ...prev,
            [col]: systemField
        }));
    };

    const handleConfirmImport = () => {
        // Salvar as escolhas do usuário na memória para futuras importações
        saveMappingMemory(finalMapping);
        executeMockImport(finalMapping);
    };

    const executeMockImport = (mappingToUse: Record<string, string>) => {
        // Pulei a inserção individual no mock só pra refletir os dados ricos do Python
        // Mas podemos manter a lógica de inserir no mock se necessário.
        const pyStats = importStats || {};
        const pyWarnings = warnings || [];
        const detected = detectedEntities || {contacts: true, companies: false};
        
        // Invoca o MOCK passando as linhas reais para manter compatibilidade
        // Passamos 'company' como padrão só pra satisfazer a tipagem velha do Mock, 
        // mas o visual do componente summary será modificado.
        const mockResult = processImport(previewRows, mappingToUse, detected.contacts ? 'contact' : 'company');
        
        // Mescla resultados do Python (se existirem) com o MOCK
        // Priorizando as novas chaves do validador determinístico do Python
        setImportResult({
             // Prioriza as chaves que o Python retorna diretamente em stats {}
             companiesImported: pyStats.companiesImported ?? pyStats.validCompanies ?? pyStats.importedCompanies ?? mockResult.companiesImported,
             contactsImported: pyStats.contactsImported ?? pyStats.validContacts ?? pyStats.importedContacts ?? mockResult.contactsImported,
             ignoredRows: pyStats.ignoredRows ?? pyStats.invalidRows ?? (pyStats.ignored ? pyStats.ignored.length : 0) ?? mockResult.ignoredRows,
             duplicates: pyStats.duplicates ?? 0,
             ignoredDetails: pyStats.ignoredDetails || pyStats.ignored || [],
             warnings: [...pyWarnings, ...(mockResult.warnings || [])],
             analyzedRows: pyStats.analyzedRows || previewRows.length
        });
        
        setMappingStep('summary');
    };

    const resetPipeline = () => {
        window.location.reload(); // Simple reset for mockup test
    };

    // Exibe o modal de erro estruturado do Python, se existir
    if (importError) {
        return (
            <div className="min-h-screen bg-background p-8 flex items-center justify-center">
                <ImportErrorModal errorData={importError} onRetry={resetPipeline} />
            </div>
        );
    }

    if (mappingStep === 'summary' && importResult) {
        return (
            <div className="min-h-screen bg-background p-8 flex items-center">
                <ImportResultSummary result={importResult} onClose={resetPipeline} />
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-background p-8">
            <div className="max-w-5xl mx-auto bg-input shadow-elevation-lg rounded-xl p-10 border border-border">
                <header className="mb-10 text-center">
                    <h1 className="text-3xl font-bold text-text-primary mb-3">Importe para o Sistema</h1>
                    {/* <p className="text-text-secondary max-w-2xl mx-auto mb-4">
                        Fluxo completo: Upload → Detecção de Entidades → Auto Mapping → Validação → Mock Import
                    </p> */}
                </header>

                <main className="space-y-10">
                    {/* Upload de Arquivo */}
                    {status === 'idle' || status === 'uploading' || status === 'parsing' || status === 'error' ? (
                        <section>
                            <FileUploader
                                onFileSelect={handleFileUpload}
                                isLoading={status === 'uploading' || status === 'parsing'}
                            />
                            {error && (
                                <div className="mt-6 bg-error/10 text-error p-5 rounded-lg flex items-center space-x-4 border border-error/20">
                                    <span className="font-medium">{error}</span>
                                </div>
                            )}
                            {(status === 'parsing' && progress > 0) && (
                                <div className="space-y-3 p-8 rounded-lg border border-border mt-4">
                                    <div className="flex justify-between text-sm font-medium text-text-primary">
                                        <span>Lendo arquivo...</span>
                                        <span>{progress.toFixed(0)}%</span>
                                    </div>
                                    <div className="w-full bg-muted rounded-full h-2.5">
                                        <div className="bg-primary h-2.5 rounded-full" style={{ width: `${progress}%` }}></div>
                                    </div>
                                </div>
                            )}
                        </section>
                    ) : null}

                    {/* Passo de Preview Unificado */}
                    {mappingStep === 'preview' && (
                        <section className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
                            <div className="flex items-center justify-between border-b border-border pb-4">
                                <div>
                                    <h3 className="text-xl font-bold text-text-primary flex items-center">
                                        <span className="bg-primary text-primary-foreground text-sm px-2.5 py-0.5 rounded-md mr-3">1</span>
                                        Verificação e Mapeamento
                                    </h3>
                                    {importStats && (
                                        <div className="mt-3 text-sm font-medium text-emerald-600 bg-emerald-50 px-3 py-2 rounded-md inline-block border border-emerald-100">
                                            ✔ Detecção Completa: Analisamos {importStats?.analyzedRows || previewRows.length} linhas. Mapeie as colunas abaixo e confirme a importação.
                                        </div>
                                    )}
                                </div>
                                <button
                                    onClick={handleConfirmImport}
                                    className="bg-emerald-600 hover:bg-emerald-700 text-white font-medium py-2.5 px-6 rounded-md transition-colors shadow-sm"
                                >
                                    Confirmar e Importar Data
                                </button>
                            </div>

                            <ImportPreviewTable 
                                columns={colNames} 
                                data={previewRows} 
                                mapping={finalMapping}
                                onMappingChange={handleMappingChange}
                            />
                        </section>
                    )}
                </main>
            </div>
        </div>
    );
}
