/**
 * UnifiedImportFlow.tsx
 * 
 * Novo componente que integra TODO o fluxo de importação em uma única tela:
 * - Upload (acima)
 * - Preview dos dados (lado esquerdo/centro)
 * - Mapeamento de colunas (lado direito)
 * - Validação inline
 * - Botão de confirmação único
 * 
 * Objetivo: Reduzir cliques, manter contexto, melhorar UX
 */

import React, { useState } from 'react';
import { FieldMapping, TaxonomyField } from '../../core/domain/types';
import { FileUploader } from '../upload/FileUploader';

interface UnifiedImportFlowProps {
  status: string;
  previewRows: any[];
  headers: string[];
  mappings: FieldMapping[];
  taxonomy: TaxonomyField[];
  onFileSelect: (file: File) => void;
  onUpdateMapping: (sourceColumn: string, targetKey: string) => void;
  onConfirm: (mappings: FieldMapping[]) => void;
  isLoading?: boolean;
  warnings?: string[];
}

export const UnifiedImportFlow: React.FC<UnifiedImportFlowProps> = ({
  status,
  previewRows,
  headers,
  mappings,
  taxonomy,
  onFileSelect,
  onUpdateMapping,
  onConfirm,
  isLoading = false,
  warnings = []
}) => {
  const [expandedColumn, setExpandedColumn] = useState<string | null>(null);

  const hasFileBeenLoaded = headers.length > 0;

  // Calcula status de compatibilidade por coluna
  const getColumnStatus = (mapping: FieldMapping) => {
    if (!mapping.targetTaxonomyKey) return 'ignored';
    if (mapping.confidence === 'high') return 'matched_high';
    if (mapping.confidence === 'medium') return 'matched_medium';
    return 'matched_low';
  };

  return (
    <div className="w-full max-w-full bg-gray-50 rounded-lg border border-gray-200 overflow-hidden">
      
      {/* 📤 Section: UPLOAD (Sempre visível, colaps ável após arquivo) */}
      {!hasFileBeenLoaded && (
        <div className="p-6 bg-white border-b border-gray-200">
          <FileUploader onFileSelect={onFileSelect} isLoading={isLoading} />
        </div>
      )}

      {/* ✅ Arquivo carregado - Layout unificado */}
      {hasFileBeenLoaded && (
        <>
          {/* Mini header com arquivo carregado + reupload button */}
          <div className="px-6 py-3 bg-blue-50 border-b border-blue-200 flex justify-between items-center">
            <div className="flex items-center gap-3">
              <span className="text-green-600 font-bold text-lg">✓</span>
              <div>
                <p className="text-sm font-semibold text-gray-900">Arquivo carregado com sucesso</p>
                <p className="text-xs text-gray-600">{headers.length} colunas detectadas • {previewRows.length} linhas de preview</p>
              </div>
            </div>
            <button
              onClick={() => window.location.reload()}
              className="text-sm px-3 py-1 text-blue-600 hover:bg-blue-100 rounded transition"
            >
              Trocar arquivo
            </button>
          </div>

          {/* ⚠️ Warnings (se houver) */}
          {warnings.length > 0 && (
            <div className="px-6 py-3 bg-yellow-50 border-b border-yellow-200">
              {warnings.map((warning, idx) => (
                <div key={idx} className="text-sm text-yellow-800 flex items-start gap-2">
                  <span className="text-yellow-600 shrink-0">⚠️</span>
                  <span>{warning}</span>
                </div>
              ))}
            </div>
          )}

          {/* 🎯 Main Layout - 2 Columns */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 p-6">
            
            {/* 📊 Column 1: Data Preview (left/center) */}
            <div className="lg:col-span-2 space-y-4">
              <div>
                <h3 className="text-lg font-bold text-gray-900 mb-2">Preview dos Dados</h3>
                <p className="text-sm text-gray-600">Primeiras linhas do arquivo para verificação</p>
              </div>

              {/* Data Table */}
              <div className="bg-white rounded-lg border border-gray-200 overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-100 border-b border-gray-200">
                    <tr>
                      {headers.map((header, idx) =>{
                        const mapping = mappings.find(m => m.sourceColumn === header);
                        const status = mapping ? getColumnStatus(mapping) : 'ignored';
                        
                        return (
                          <th
                            key={idx}
                            className={`px-4 py-2 text-left font-semibold whitespace-nowrap text-xs uppercase tracking-wide ${
                              status === 'matched_high' ? 'bg-green-50 text-green-700' :
                              status === 'matched_medium' ? 'bg-yellow-50 text-yellow-700' :
                              status === 'matched_low' ? 'bg-orange-50 text-orange-700' :
                              'bg-gray-50 text-gray-600'
                            }`}
                          >
                            {header}
                            <span className="block text-xs mt-1 font-normal">
                              {mapping?.targetTaxonomyKey ? (
                                <span className={status === 'matched_high' ? 'text-green-600' : status === 'matched_medium' ? 'text-yellow-600' : 'text-orange-600'}>
                                  → {mapping.targetTaxonomyKey}
                                </span>
                              ) : (
                                <span className="text-gray-500">(ignorado)</span>
                              )}
                            </span>
                          </th>
                        );
                      })}
                    </tr>
                  </thead>
                  <tbody>
                    {previewRows.slice(0, 5).map((row, rowIdx) => (
                      <tr key={rowIdx} className={rowIdx % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                        {headers.map((header, colIdx) => (
                          <td key={colIdx} className="px-4 py-3 text-gray-700 whitespace-nowrap text-ellipsis overflow-hidden max-w-xs">
                            {String(row[header] || '—').substring(0, 50)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <p className="text-xs text-gray-500">
                Mostrando {Math.min(5, previewRows.length)} de {previewRows.length} linhas de preview
              </p>
            </div>

            {/* 🗂️ Column 2: Mapping Configuration (right) */}
            <div className="space-y-4">
              <div>
                <h3 className="text-lg font-bold text-gray-900 mb-2">Mapeamento de Campos</h3>
                <p className="text-sm text-gray-600">Associe colunas aos campos do sistema</p>
              </div>

              {/* Mapping List */}
              <div className="bg-white rounded-lg border border-gray-200 divide-y divide-gray-200 max-h-150 overflow-y-auto">
                {mappings.map((mapping, idx) => {
                  const status = getColumnStatus(mapping);
                  const icon = status === 'ignored' ? '⊘' :
                             status === 'matched_high' ? '✓' :
                             status === 'matched_medium' ? '◐' :
                             '!';

                  return (
                    <div
                      key={idx}
                      className={`p-3 transition ${
                        expandedColumn === mapping.sourceColumn ? 'bg-blue-50' : 'hover:bg-gray-50'
                      }`}
                      onClick={() => setExpandedColumn(expandedColumn === mapping.sourceColumn ? null : mapping.sourceColumn)}
                    >
                      <div className="flex items-center justify-between cursor-pointer">
                        <div className="flex items-center gap-2 flex-1 min-w-0">
                          <span className={`shrink-0 text-lg font-bold ${
                            status === 'ignored' ? 'text-gray-400' :
                            status === 'matched_high' ? 'text-green-600' :
                            status === 'matched_medium' ? 'text-yellow-600' :
                            'text-orange-600'
                          }`}>
                            {icon}
                          </span>
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-gray-900 truncate">{mapping.sourceColumn}</p>
                            {mapping.targetTaxonomyKey && (
                              <p className="text-xs text-gray-600">→ {mapping.targetTaxonomyKey}</p>
                            )}
                          </div>
                        </div>
                        <span className={`text-xs font-bold px-2 py-1 rounded ml-2 shrink-0 ${
                          status === 'matched_high' ? 'bg-green-100 text-green-700' :
                          status === 'matched_medium' ? 'bg-yellow-100 text-yellow-700' :
                          status === 'matched_low' ? 'bg-orange-100 text-orange-700' :
                          'bg-gray-100 text-gray-600'
                        }`}>
                          {status === 'matched_high' ? 'ALTA' :
                           status === 'matched_medium' ? 'MÉDIA' :
                           status === 'matched_low' ? 'BAIXA' :
                           'IGNORADO'}
                        </span>
                      </div>

                      {/* Expanded: Select Target Field */}
                      {expandedColumn === mapping.sourceColumn && (
                        <div className="mt-3 pt-3 border-t border-gray-200">
                          <select
                            value={mapping.targetTaxonomyKey || ''}
                            onChange={(e) => onUpdateMapping(mapping.sourceColumn, e.target.value)}
                            className="w-full px-2 py-2 text-sm border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 bg-white"
                          >
                            <option value="">-- Ignorar --</option>
                            {taxonomy.map(t => (
                              <option key={t.key} value={t.key}>
                                {t.label} {t.required ? '(*)' : ''}
                              </option>
                            ))}
                          </select>
                          <p className="text-xs text-gray-500 mt-1">Clique fora para fechar</p>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

          </div>

          {/* 🎬 Action Bar - Confirm/Cancel */}
          <div className="px-6 py-4 bg-white border-t border-gray-200 flex justify-end gap-3 sticky bottom-0">
            <button
              onClick={() => window.location.reload()}
              className="px-6 py-2.5 text-gray-600 hover:bg-gray-100 rounded-lg transition font-medium"
            >
              Cancelar
            </button>
            <button
              onClick={() => onConfirm(mappings)}
              disabled={isLoading}
              className="px-6 py-2.5 text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow font-medium transition disabled:opacity-50"
            >
              {isLoading ? '⏳ Importando...' : '✓ Confirmar e Importar'}
            </button>
          </div>
        </>
      )}
    </div>
  );
};
