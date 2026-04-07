/**
 * File: ImportPreviewTable.tsx
 *
 * Responsabilidade:
 * Exibir uma prévia (preview) dos dados lidos do arquivo recém
 * carregado, permitindo que o usuário verifique se a leitura ocorreu
 * corretamente antes do mapeamento.
 *
 * Principais funções:
 * - Renderizar cabeçalhos dinâmicos
 * - Mostrar até as primeiras 10 linhas do arquivo
 *
 * Como ele se conecta ao sistema:
 * Renderizado no fluxo principal de importação após o Python Engine
 * devolver os dados lidos do Excel/CSV.
 */

import React from 'react';

const SYSTEM_FIELDS = {
  company: [
    { value: 'ignore', label: '-- Ignorar esta coluna --' },
    { value: 'company_name', label: 'Nome da Empresa' },
    { value: 'cnpj', label: 'CNPJ' },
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
    { value: 'ignore', label: '-- Ignorar --' },
    { value: 'contact_name', label: 'Nome do Contato' },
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

// Combinar ambos para o select unificado da tela:
const UNIFIED_FIELDS = [
  ...SYSTEM_FIELDS.contact,
  { value: 'website', label: 'Website (Empresa)' },
  { value: 'cnpj', label: 'CNPJ (Empresa)' },
];

interface ImportPreviewTableProps {
  columns: string[];
  data: any[];
  mapping: Record<string, string>;
  onMappingChange: (col: string, systemField: string) => void;
}

export const ImportPreviewTable: React.FC<ImportPreviewTableProps> = ({ columns, data, mapping, onMappingChange }) => {
  if (!columns || columns.length === 0) return null;

  // Limitar as primeiras 10 linhas para o preview
  const previewData = data.slice(0, 10);

  return (
    <div className="w-full flex flex-col space-y-4 mt-6">
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-semibold text-gray-800">Preview da Importação</h3>
        <span className="text-sm text-gray-500">Mostrando as primeiras {previewData.length} linhas</span>
      </div>
      
      <div className="overflow-x-auto border border-gray-200 rounded-lg shadow-sm">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              {columns.map((col, idx) => (
                <th
                  key={idx}
                  scope="col"
                  className="px-6 py-3 text-left bg-gray-100 border-b border-gray-200"
                >
                  <div className="text-xs font-bold text-gray-700 uppercase tracking-wider whitespace-nowrap mb-2">
                    {col}
                  </div>
                  <select
                    className={`w-full text-xs rounded border ${mapping[col] && mapping[col] !== 'ignore' ? 'border-green-500 bg-green-50 text-green-800' : 'border-gray-300 bg-white'} px-2 py-1 focus:ring focus:ring-blue-200`}
                    value={mapping[col] || 'ignore'}
                    onChange={(e) => onMappingChange(col, e.target.value)}
                  >
                    {UNIFIED_FIELDS.map((f, i) => (
                      <option key={i} value={f.value}>{f.label}</option>
                    ))}
                  </select>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {previewData.map((row, rowIndex) => (
              <tr key={rowIndex} className="hover:bg-gray-50 transition-colors">
                {columns.map((col, colIndex) => (
                  <td key={colIndex} className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                    {row[col] !== undefined && row[col] !== null ? String(row[col]) : <span className="text-gray-400 italic">Vazio</span>}
                  </td>
                ))}
              </tr>
            ))}
            
            {data.length === 0 && (
              <tr>
                <td colSpan={columns.length} className="px-6 py-4 text-center text-sm text-gray-500">
                  Nenhum dado encontrado no arquivo.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
