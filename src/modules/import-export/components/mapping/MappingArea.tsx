import React, { useState } from 'react';
import { FieldMapping, TaxonomyField } from '../../core/domain/types';

interface MappingAreaProps {
    mappings: FieldMapping[];
    taxonomy: TaxonomyField[];
    onCommit: (updatedMappings: FieldMapping[]) => void;
    onCancel: () => void;
}

export const MappingArea: React.FC<MappingAreaProps> = ({ mappings, taxonomy, onCommit, onCancel }) => {
    const [localMappings, setLocalMappings] = useState<FieldMapping[]>(mappings);

    const handleUpdateMapping = (sourceColumn: string, newTargetKey: string) => {
        setLocalMappings(prev => prev.map(m => {
            if (m.sourceColumn === sourceColumn) {
                return {
                    ...m,
                    targetTaxonomyKey: newTargetKey === '' ? null : newTargetKey,
                    manualOverride: true // Marca que a Vertex AI foi sobrescrita pelo humano
                };
            }
            return m;
        }));
    };

    const calculateConfidenceStyle = (confidence: string, manual: boolean) => {
        if (manual) return 'bg-blue-100 text-blue-800 border-blue-200'; // Alteração manual em azul
        if (confidence === 'high') return 'bg-green-100 text-green-800 border-green-200';
        if (confidence === 'medium') return 'bg-yellow-100 text-yellow-800 border-yellow-200';
        return 'bg-red-100 text-red-800 border-red-200';
    };

    return (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
            <div className="mb-6 flex justify-between items-center border-b pb-4">
                <div>
                    <h2 className="text-xl font-bold text-gray-800">Revise os Mapeamentos</h2>
                    <p className="text-sm text-gray-500">A Inteligência Artificial pré-preencheu o mapeamento com base no significado dos dados.</p>
                </div>
            </div>

            <div className="overflow-x-auto">
                <table className="w-full text-left text-sm whitespace-nowrap">
                    <thead className="bg-gray-50 text-gray-600 font-semibold border-b">
                        <tr>
                            <th className="px-4 py-3">Coluna Lida do Arquivo</th>
                            <th className="px-4 py-3">Campo no Sistema (Destino)</th>
                            <th className="px-4 py-3">Confiança (IA)</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                        {localMappings.map((mapItem, idx) => (
                            <tr key={idx} className="hover:bg-gray-50/50 transition-colors">

                                <td className="px-4 py-3">
                                    <span className="font-mono text-gray-700 bg-gray-100 px-2 py-1 rounded">
                                        {mapItem.sourceColumn}
                                    </span>
                                </td>

                                <td className="px-4 py-3">
                                    <select
                                        className="w-full p-2 border border-gray-300 rounded focus:ring-2 focus:ring-primary-500 bg-white"
                                        value={mapItem.targetTaxonomyKey || ''}
                                        onChange={(e) => handleUpdateMapping(mapItem.sourceColumn, e.target.value)}
                                    >
                                        <option value="">-- Ignorar Coluna --</option>
                                        {taxonomy.map(t => (
                                            <option key={t.key} value={t.key}>
                                                {t.label} {t.required ? '(Obrigatório)' : ''}
                                            </option>
                                        ))}
                                    </select>
                                </td>

                                <td className="px-4 py-3">
                                    <span className={`px-2 py-1 rounded text-xs border ${calculateConfidenceStyle(mapItem.confidence, mapItem.manualOverride)}`}>
                                        {mapItem.manualOverride ? 'Revisado Manual' : `${mapItem.confidence.toUpperCase()}`}
                                    </span>
                                </td>

                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            <div className="mt-8 flex justify-end gap-4 border-t pt-4">
                <button
                    onClick={onCancel}
                    className="px-6 py-2.5 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors font-medium"
                >
                    Cancelar
                </button>
                <button
                    onClick={() => onCommit(localMappings)}
                    className="px-6 py-2.5 text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow font-medium transition-colors"
                >
                    Confirmar e Iniciar Importação
                </button>
            </div>
        </div>
    );
};
