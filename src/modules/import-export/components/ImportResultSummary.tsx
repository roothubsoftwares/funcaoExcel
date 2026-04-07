/**
 * File: ImportResultSummary.tsx
 *
 * Responsabilidade:
 * Mostrar o resultado final do processamento da importação após a passagem
 * pelo serviço de mapeamento inteligente.
 *
 * Principais funções:
 * - Exibir contadores de sucesso e ignorados
 * - Exibir lista detalhada de alertas (warnings)
 *
 * Como ele se conecta ao sistema:
 * Renderizado no final do fluxo, logo depois que o serviço conclui a inserção
 * no Mock Database.
 */

import React from 'react';

export interface ImportResultData {
  analyzedRows?: number;
  companiesImported: number;
  contactsImported: number;
  ignoredRows: number;
  ignoredDetails?: string[];
  warnings: string[];
}

interface ImportResultSummaryProps {
  result: ImportResultData;
  onClose: () => void;
}

export const ImportResultSummary: React.FC<ImportResultSummaryProps> = ({ result, onClose }) => {
  // Extrai stats do resultado - pode vir como result.stats ou diretamente em result
  const stats = (result as any).stats || result;

  const contacts = stats.contactsImported || 0;
  const companies = stats.companiesImported || 0;
  const ignored = stats.ignoredRows || 0;
  const totalAnalyzed = stats.analyzedRows || 0;
  const warningsList = stats.warnings || [];

  const totalImported = contacts + companies;
  const finalJson = {
    total: stats.analyzedRows || (totalImported + stats.ignoredRows),
    valid: totalImported,
    invalid: stats.ignoredRows,
    errors: stats.warnings
  };
  
  return (
    <div className="w-full max-w-3xl mx-auto bg-white rounded-xl shadow border border-gray-200 overflow-hidden">
      <div className="bg-gradient-to-r from-blue-600 to-indigo-700 px-6 py-4">
        <h2 className="text-xl font-bold text-white flex items-center">
          <svg className="w-6 h-6 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          Resumo da Importação
        </h2>
        {result.analyzedRows && (
           <p className="text-blue-100 text-sm mt-1 opacity-90">Analisamos um total de {stats.analyzedRows} linhas no arquivo original.</p>
        )}
      </div>

      <div className="p-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          <div className="bg-green-50 border border-green-200 rounded-lg p-4 flex flex-col items-center justify-center text-center">
            <span className="text-3xl font-bold text-green-700">{totalImported}</span>
            <span className="text-sm font-medium text-green-600 mt-1">Registros Importados</span>
            <div className="text-xs text-green-500 mt-2">
              {companies > 0 && `${companies} Empresas`}
              {companies > 0 && contacts > 0 && ' | '}
              {contacts > 0 && `${contacts} Contatos`}
            </div>
          </div>
          
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex flex-col items-center justify-center text-center">
            <span className="text-3xl font-bold text-red-700">{ignored}</span>
            <span className="text-sm font-medium text-red-600 mt-1">Linhas Ignoradas</span>
            <span className="text-xs text-red-500 mt-2">
                {stats.ignoredDetails && stats.ignoredDetails.length > 0 
                    ? `[${stats.ignoredDetails[0]} ...]` 
                    : 'Falta de dados obrigatórios'}
            </span>
          </div>

          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 flex flex-col items-center justify-center text-center">
            <span className="text-3xl font-bold text-yellow-700">{warningsList.length}</span>
            <span className="text-sm font-medium text-yellow-600 mt-1">Avisos (Warnings)</span>
            <span className="text-xs text-yellow-500 mt-2">Campos opcionais vazios</span>
          </div>
        </div>

        {warningsList.length > 0 && (
          <div className="mt-6 border border-yellow-200 rounded-lg overflow-hidden">
            <div className="bg-yellow-50 px-4 py-3 border-b border-yellow-200 flex items-center justify-between">
              <h3 className="font-semibold text-yellow-800 flex items-center">
                <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
                Detalhes dos Avisos
              </h3>
            </div>
            <div className="bg-white max-h-60 overflow-y-auto">
              <ul className="divide-y divide-yellow-100">
                {warningsList.map((warning, idx) => (
                  <li key={idx} className="px-4 py-3 text-sm text-yellow-700">
                    <span className="font-medium mr-2">#{idx + 1}</span>
                    {warning}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {/* Formato JSON Final OBRIGATÓRIO (Requisito 9) */}
        <div className="mt-8 bg-gray-900 text-green-400 p-5 rounded-lg overflow-x-auto shadow-inner">
          <h3 className="text-gray-400 text-xs font-bold uppercase mb-3 tracking-widest border-b border-gray-700 pb-2">Resultado Final JSON</h3>
          <pre className="text-sm font-mono leading-relaxed">
            {JSON.stringify(finalJson, null, 2)}
          </pre>
        </div>

        <div className="mt-8 flex justify-center">
          <button
            onClick={onClose}
            className="px-6 py-2 bg-gray-800 text-white rounded-md font-medium hover:bg-gray-900 transition-colors focus:ring-4 focus:ring-gray-200"
          >
            Concluir e Voltar
          </button>
        </div>
      </div>
    </div>
  );
};
