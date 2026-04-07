import React, { useState } from 'react';
import { useImportPipeline } from './hooks/useImportPipeline';
import { FULL_TAXONOMY } from './core/domain/constants';
import { UnifiedImportFlow } from './components/import/UnifiedImportFlow';
import { ConfidenceReview } from './components/mapping/ConfidenceReview';
import { ImportProgress } from './components/dashboard/ImportProgress';
import { FieldMapping } from './core/domain/types';

/**
 * ✅ NOVO LAYOUT - ImportExportModule refatorado
 * 
 * Anterior: 3 telas separadas (Upload → Preview → Mapping)
 * Agora: Tela única unificada com todo o fluxo
 */
export const ImportExportModule: React.FC = () => {
    const {
        status,
        error,
        activeMappings,
        finalResult,
        previewRows,
        extractedColumns,
        handleFileUpload,
        confirmMappingAndImport,
        warnings
    } = useImportPipeline(FULL_TAXONOMY);

    const [isReviewOpen, setIsReviewOpen] = useState(false);
    const [pendingMappings, setPendingMappings] = useState<FieldMapping[]>([]);
    const [localMappings, setLocalMappings] = useState<FieldMapping[]>([]);

    // Update local mappings state when received from pipeline
    React.useEffect(() => {
        if (activeMappings.length > 0) {
            setLocalMappings(activeMappings);
        }
    }, [activeMappings]);

    const handleUpdateMapping = (sourceColumn: string, newTargetKey: string) => {
        setLocalMappings(prev => prev.map(m => {
            if (m.sourceColumn === sourceColumn) {
                return {
                    ...m,
                    targetTaxonomyKey: newTargetKey === '' ? null : newTargetKey,
                    manualOverride: true
                };
            }
            return m;
        }));
    };

    // Check for low confidence mappings before confirming
    const handleAttemptConfirm = (mappingsToTest: FieldMapping[]) => {
        const hasLowConfidence = mappingsToTest.some(
            m => Boolean(m.targetTaxonomyKey) && m.confidence === 'low' && !m.manualOverride && m.suggestedByAI
        );

        if (hasLowConfidence) {
            setPendingMappings(mappingsToTest);
            setIsReviewOpen(true);
        } else {
            confirmMappingAndImport(mappingsToTest);
        }
    };

    const handleReviewConfirm = (reviewedMappings: FieldMapping[]) => {
        setIsReviewOpen(false);
        confirmMappingAndImport(reviewedMappings);
    };

    const isLoading = status !== 'idle' && status !== 'awaiting_review' && status !== 'error';

    return (
        <div className="min-h-screen bg-gray-50 py-8">
            <div className="max-w-7xl mx-auto px-4">
                
                {/* 📌 Header - Simplificado */}
                <header className="mb-8">
                    <h1 className="text-4xl font-bold tracking-tight text-gray-900">Importar Dados</h1>
                    <p className="text-gray-600 mt-2">Envie suas planilhas de contatos e empresas. O sistema mapear automaticamente de forma inteligente.</p>
                </header>

                {/* 🎯 Main Content - Unified Flow */}
                {['idle', 'uploading', 'parsing', 'parsed', 'ai_mapping', 'awaiting_review'].includes(status) && (
                    <section className="mb-8">
                        <UnifiedImportFlow
                            status={status}
                            previewRows={previewRows}
                            headers={extractedColumns.map(c => c.originalName)}
                            mappings={localMappings}
                            taxonomy={FULL_TAXONOMY}
                            onFileSelect={handleFileUpload}
                            onUpdateMapping={handleUpdateMapping}
                            onConfirm={handleAttemptConfirm}
                            isLoading={isLoading}
                            warnings={warnings}
                        />
                    </section>
                )}

                {/* 📊 Progress & Result - Shows during/after transformation */}
                {['transforming', 'completed', 'error'].includes(status) && (
                    <section className="mb-8">
                        <ImportProgress 
                            status={status} 
                            result={finalResult} 
                            errorMsg={error} 
                        />
                    </section>
                )}

                {/* Modais Flutuantes */}
                <ConfidenceReview
                    isOpen={isReviewOpen}
                    mappings={pendingMappings}
                    taxonomy={FULL_TAXONOMY}
                    onConfirm={handleReviewConfirm}
                    onCancel={() => setIsReviewOpen(false)}
                />

            </div>
        </div>
    );
};

export default ImportExportModule;
