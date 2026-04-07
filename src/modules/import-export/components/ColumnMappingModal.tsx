/**
 * File: ColumnMappingModal.tsx
 *
 * Responsabilidade:
 * Interface responsável por permitir que o usuário mapeie manualmente as
 * colunas do arquivo importado para os campos do sistema, caso o AutoMapper
 * não consiga identificá-las de forma automática.
 *
 * Principais funções:
 * - Listar colunas não mapeadas
 * - Fornecer selects para escolha de campos
 * - Emitir o mapeamento final
 *
 * Como ele se conecta ao sistema:
 * Este componente aparece como um modal ou passo na interface quando o sistema
 * detecta colunas com correspondência desconhecida.
 */

import React, { useState, useEffect } from 'react';

interface ColumnMappingModalProps {
  isOpen: boolean;
  unmappedColumns: string[];
  entityType: 'company' | 'contact';
  onMapConfirm: (additionalMapping: Record<string, string>) => void;
  onCancel: () => void;
}

// Lista fixa de campos dependendo da entidade, para o select
const SYSTEM_FIELDS = {
  company: [
    { value: 'ignore', label: '-- Ignorar esta coluna --' },
    { value: 'company_name', label: 'Nome da Empresa (Obrigatório)' },
    { value: 'email', label: 'E-mail' },
    { value: 'phone', label: 'Telefone' },
    { value: 'website', label: 'Website' },
    { value: 'address', label: 'Endereço Completo' },
    { value: 'city', label: 'Cidade' },
    { value: 'state', label: 'Estado/UF' },
    { value: 'zip', label: 'CEP/Zip Code' },
    { value: 'country', label: 'País' },
  ],
  contact: [
    { value: 'ignore', label: '-- Ignorar esta coluna --' },
    { value: 'contact_name', label: 'Nome do Contato (Obrigatório)' },
    { value: 'email', label: 'E-mail' },
    { value: 'phone', label: 'Telefone Fixo' },
    { value: 'mobile', label: 'Celular' },
    { value: 'position', label: 'Cargo' },
    { value: 'company_name', label: 'Empresa do Contato' },
    { value: 'address', label: 'Endereço' },
    { value: 'city', label: 'Cidade' },
    { value: 'state', label: 'Estado/UF' },
    { value: 'zip', label: 'CEP/Zip Code' },
  ]
};

export const ColumnMappingModal: React.FC<ColumnMappingModalProps> = ({
  isOpen,
  unmappedColumns,
  entityType,
  onMapConfirm,
  onCancel,
}) => {
  const [localMapping, setLocalMapping] = useState<Record<string, string>>({});

  useEffect(() => {
    if (isOpen) {
      // Começa ignorando tudo por default
      const initial: Record<string, string> = {};
      unmappedColumns.forEach(c => initial[c] = 'ignore');
      setLocalMapping(initial);
    }
  }, [isOpen, unmappedColumns]);

  if (!isOpen) return null;

  const handleSelectChange = (excelCol: string, systemField: string) => {
    setLocalMapping(prev => ({
      ...prev,
      [excelCol]: systemField
    }));
  };

  const handleConfirm = () => {
    onMapConfirm(localMapping);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
      <div className="bg-white rounded-xl shadow-2xl p-6 w-full max-w-2xl max-h-[90vh] flex flex-col">
        <div className="mb-4 border-b pb-4">
          <h2 className="text-xl font-bold text-gray-800">Mapeamento Manual de Colunas</h2>
          <p className="text-sm text-gray-600 mt-1">
            Algumas colunas não puderam ser reconhecidas automaticamente. Indique a quais campos do sistema elas correspondem.
          </p>
        </div>

        <div className="flex-1 overflow-y-auto pr-2 space-y-4">
          {unmappedColumns.length === 0 ? (
            <p className="text-gray-500 italic">Nenhuma coluna pendente de mapeamento.</p>
          ) : (
            unmappedColumns.map(col => (
              <div key={col} className="flex items-center justify-between p-3 bg-gray-50 rounded border border-gray-200">
                <div className="w-1/2">
                  <span className="font-semibold text-gray-700 block truncate" title={col}>
                    {col}
                  </span>
                  <span className="text-xs text-gray-400">Coluna do Arquivo</span>
                </div>
                
                <div className="w-10 flex justify-center text-gray-400">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14 5l7 7m0 0l-7 7m7-7H3" />
                  </svg>
                </div>
                
                <div className="w-1/2">
                  <select
                    className="w-full text-sm border-gray-300 rounded shadow-sm focus:border-blue-500 focus:ring focus:ring-blue-200 focus:ring-opacity-50 bg-white px-3 py-2 border"
                    value={localMapping[col] || 'ignore'}
                    onChange={(e) => handleSelectChange(col, e.target.value)}
                  >
                    {SYSTEM_FIELDS[entityType].map(field => (
                      <option key={field.value} value={field.value}>
                        {field.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="mt-6 flex justify-end space-x-3 pt-4 border-t border-gray-100">
          <button
            onClick={onCancel}
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
          >
            Cancelar
          </button>
          <button
            onClick={handleConfirm}
            className="px-4 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
          >
            Confirmar Mapeamento
          </button>
        </div>
      </div>
    </div>
  );
};
