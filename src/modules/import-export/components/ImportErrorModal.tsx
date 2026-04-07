/**
 * File: ImportErrorModal.tsx
 *
 * Responsabilidade:
 * Exibir erros estruturados retornados pelo Python engine (error_handler.py)
 * de forma amigável ao usuário, com mensagem clara, detalhes técnicos,
 * sugestões de ação e botão para baixar o modelo de importação.
 *
 * Propriedades esperadas (vindas do Python):
 * - message: string      → Mensagem principal amigável
 * - details: string      → Detalhe técnico do erro
 * - suggestions: string[] → Lista de sugestões de correção
 * - errorCode?: string   → Código interno do erro (ex: INVALID_FORMAT)
 * - actionUrl?: string   → URL de ação (normalmente /import-template)
 */

'use client';

import React, { useState } from 'react';

export interface ImportErrorData {
  error?: boolean;
  errorCode?: string;
  message: string;
  details?: string;
  suggestions?: string[];
  actionUrl?: string;
}

interface ImportErrorModalProps {
  errorData: ImportErrorData;
  onRetry: () => void;
}

const ERROR_CODE_ICONS: Record<string, string> = {
  EMPTY_FILE: '📭',
  INVALID_FORMAT: '📄',
  NO_HEADERS: '📋',
  ENCODING_ERROR: '🔤',
  CSV_DELIMITER_ERROR: '⚙️',
  DUPLICATE_COLUMNS: '🔁',
  ROW_LIMIT_EXCEEDED: '📊',
  FILE_TOO_LARGE: '📦',
  PARSING_ERROR: '⚠️',
  VALIDATION_ERROR: '✏️',
  VCARD_ERROR: '📇',
  SERVER_ERROR: '🔧',
};

const PYTHON_ENGINE_BASE = 'http://localhost:8000';

export const ImportErrorModal: React.FC<ImportErrorModalProps> = ({ errorData, onRetry }) => {
  const [isDownloading, setIsDownloading] = useState(false);

  const icon = ERROR_CODE_ICONS[errorData.errorCode || ''] || '❌';
  const suggestions = errorData.suggestions || [];
  const hasTemplate =
    errorData.actionUrl === '/import-template' ||
    suggestions.some((s) => s.toLowerCase().includes('modelo'));

  const handleDownloadTemplate = async () => {
    setIsDownloading(true);
    try {
      const response = await fetch(`${PYTHON_ENGINE_BASE}/import-template`);
      if (!response.ok) throw new Error('Falha ao baixar modelo');

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'modelo_importacao.xlsx';
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch {
      alert('Não foi possível baixar o modelo. Verifique se o servidor Python está rodando.');
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <div className="w-full max-w-2xl mx-auto animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* Cabeçalho do erro */}
      <div className="bg-gradient-to-r from-red-600 to-rose-700 rounded-t-xl px-6 py-5 flex items-start gap-4">
        <span className="text-3xl flex-shrink-0 mt-0.5" role="img" aria-label="ícone de erro">
          {icon}
        </span>
        <div>
          <h2 className="text-xl font-bold text-white leading-snug">{errorData.message}</h2>
          {errorData.errorCode && (
            <span className="inline-block mt-1 text-xs font-mono text-red-200 bg-red-800/40 px-2 py-0.5 rounded">
              {errorData.errorCode}
            </span>
          )}
        </div>
      </div>

      {/* Corpo */}
      <div className="bg-white border border-t-0 border-red-200 rounded-b-xl p-6 space-y-6">
        {/* Detalhes técnicos */}
        {errorData.details && (
          <div className="bg-red-50 border border-red-100 rounded-lg px-4 py-3">
            <p className="text-sm text-red-700 leading-relaxed">{errorData.details}</p>
          </div>
        )}

        {/* Sugestões */}
        {suggestions.length > 0 && (
          <div>
            <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
              <svg className="w-4 h-4 text-amber-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"
                  d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
              </svg>
              O que você pode fazer:
            </h3>
            <ul className="space-y-2">
              {suggestions.map((suggestion, idx) => (
                <li key={idx} className="flex items-start gap-2.5">
                  <span className="flex-shrink-0 w-5 h-5 rounded-full bg-amber-100 text-amber-700 text-xs font-bold flex items-center justify-center mt-0.5">
                    {idx + 1}
                  </span>
                  <span className="text-sm text-gray-700">{suggestion}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Ações */}
        <div className="flex flex-col sm:flex-row gap-3 pt-2 border-t border-gray-100">
          {/* Botão Tentar Novamente */}
          <button
            id="import-error-retry-btn"
            onClick={onRetry}
            className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-gray-800 hover:bg-gray-900 text-white text-sm font-medium rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-gray-400 focus:ring-offset-2"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"
                d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            Tentar com outro arquivo
          </button>

          {/* Botão Baixar Modelo */}
          {hasTemplate && (
            <button
              id="import-error-download-template-btn"
              onClick={handleDownloadTemplate}
              disabled={isDownloading}
              className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 disabled:cursor-not-allowed text-white text-sm font-medium rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-blue-400 focus:ring-offset-2"
            >
              {isDownloading ? (
                <>
                  <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  Baixando...
                </>
              ) : (
                <>
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"
                      d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                  </svg>
                  Baixar Modelo de Importação
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
