import React from 'react';
import { FieldMapping, TaxonomyField } from '../../core/domain/types';

interface ConfidenceReviewProps {
    isOpen: boolean;
    mappings: FieldMapping[];
    taxonomy: TaxonomyField[];
    onConfirm: (reviewedMappings: FieldMapping[]) => void;
    onCancel: () => void;
}

export const ConfidenceReview: React.FC<ConfidenceReviewProps> = ({ isOpen, mappings, taxonomy, onConfirm, onCancel }) => {
    if (!isOpen) return null;

    // Filtrar apenas o mapeamentos não revisados manualmente em que a IA está em dúvida (low confidence)
    const lowConfidenceItems = mappings.filter(m => m.confidence === 'low' && m.suggestedByAI && !m.manualOverride);

    if (lowConfidenceItems.length === 0) {
        // Se não há itens de baixa confiança, podemos prosseguir diretamente.
        // Opcionalmente isso pode ser gerido no Parente.
        return null;
    }

    const handleOverride = (sourceColumn: string, taxKey: string) => {
        // Na prática, isto atualizaria um state interno no popup antes de despachar no Confirm
    };

    return (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-xl shadow-2xl p-6 w-full max-w-2xl max-h-[80vh] flex flex-col">

                <div className="mb-4">
                    <h2 className="text-xl font-bold text-red-600 flex items-center gap-2">
                        ⚠️ Atenção: Mapeamentos Inseguros
                    </h2>
                    <p className="text-gray-600 text-sm mt-1">
                        A Inteligência Artificial tem baixa confiança sobre como mapear as colunas abaixo. Por favor, confirme manualmente ou ignore-as.
                    </p>
                </div>

                <div className="flex-1 overflow-y-auto space-y-4 pr-2">
                    {lowConfidenceItems.map((item, idx) => (
                        <div key={idx} className="border border-red-100 bg-red-50 p-4 rounded-md flex justify-between items-center">
                            <div>
                                <p className="text-sm font-semibold text-gray-800">Coluna Original: <span className="font-mono bg-white px-2 py-0.5 rounded border border-gray-200">{item.sourceColumn}</span></p>
                                <p className="text-xs text-gray-500 mt-1">IA sugere: <span className="italic">{item.targetTaxonomyKey || 'Ignorar (Nenhum)'}</span></p>
                            </div>

                            <div>
                                <select
                                    className="p-2 text-sm border-gray-300 rounded focus:ring-primary-500 focus:border-primary-500 shadow-sm"
                                    defaultValue={item.targetTaxonomyKey || ''}
                                    onChange={(e) => handleOverride(item.sourceColumn, e.target.value)}
                                >
                                    <option value="">-- Ignorar --</option>
                                    {taxonomy.map(t => (
                                        <option key={t.key} value={t.key}>{t.label}</option>
                                    ))}
                                </select>
                            </div>
                        </div>
                    ))}
                </div>

                <div className="mt-6 flex justify-end gap-3 border-t pt-4">
                    <button
                        onClick={onCancel}
                        className="px-4 py-2 text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
                    >
                        Cancelar Importação
                    </button>
                    <button
                        onClick={() => onConfirm(mappings)} // Simplificação: mandando o state "arrumado"
                        className="px-4 py-2 text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors font-medium shadow"
                    >
                        Prosseguir
                    </button>
                </div>

            </div>
        </div>
    );
};
