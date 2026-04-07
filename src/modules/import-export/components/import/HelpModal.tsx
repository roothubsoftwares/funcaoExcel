/**
 * HelpModal.tsx
 * 
 * Modal contextual para orientar usuários sobre importação.
 * Exibe:
 * - Como importar
 * - Formatos aceitos
 * - Erros comuns e soluções
 * - Links para template/suporte
 */

import React, { useState } from 'react';

interface HelpModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const HelpModal: React.FC<HelpModalProps> = ({ isOpen, onClose }) => {
  const [activeTab, setActiveTab] = useState<'quick' | 'formats' | 'errors' | 'faq'>('quick');

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full mx-4 max-h-[80vh] overflow-y-auto">
        
        {/* Header */}
        <div className="sticky top-0 bg-linear-to-r from-blue-600 to-blue-700 text-white p-5 flex justify-between items-center">
          <h2 className="text-xl font-bold">Ajuda - Importação de Contatos</h2>
          <button
            onClick={onClose}
            className="text-white hover:bg-white/20 rounded-full w-8 h-8 flex items-center justify-center transition"
          >
            ✕
          </button>
        </div>

        {/* Tabs */}
        <div className="border-b border-gray-200 flex">
          <button
            onClick={() => setActiveTab('quick')}
            className={`flex-1 py-3 text-center font-medium transition ${
              activeTab === 'quick'
                ? 'border-b-2 border-blue-600 text-blue-600'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            ⚡ Início Rápido
          </button>
          <button
            onClick={() => setActiveTab('formats')}
            className={`flex-1 py-3 text-center font-medium transition ${
              activeTab === 'formats'
                ? 'border-b-2 border-blue-600 text-blue-600'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            📁 Formatos
          </button>
          <button
            onClick={() => setActiveTab('errors')}
            className={`flex-1 py-3 text-center font-medium transition ${
              activeTab === 'errors'
                ? 'border-b-2 border-blue-600 text-blue-600'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            ⚠️ Erros
          </button>
          <button
            onClick={() => setActiveTab('faq')}
            className={`flex-1 py-3 text-center font-medium transition ${
              activeTab === 'faq'
                ? 'border-b-2 border-blue-600 text-blue-600'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            ❓ FAQ
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-4">
          
          {/* Aba 1: Início Rápido */}
          {activeTab === 'quick' && (
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-gray-900">Como Importar em 3 Passos</h3>
              
              <div className="space-y-3">
                <div className="border-l-4 border-blue-500 bg-blue-50 p-4">
                  <p className="font-semibold text-gray-900">1️⃣ Prepare seu arquivo</p>
                  <p className="text-sm text-gray-600 mt-1">
                    Certifique-se que o arquivo está em <strong>Excel (.xlsx)</strong> ou <strong>CSV</strong> com cabeçalhos na primeira linha.
                  </p>
                </div>

                <div className="border-l-4 border-green-500 bg-green-50 p-4">
                  <p className="font-semibold text-gray-900">2️⃣ Envie o arquivo</p>
                  <p className="text-sm text-gray-600 mt-1">
                    Arraste o arquivo aqui ou clique para selecionar. O sistema fará a leitura automaticamente.
                  </p>
                </div>

                <div className="border-l-4 border-purple-500 bg-purple-50 p-4">
                  <p className="font-semibold text-gray-900">3️⃣ Revise e confirme</p>
                  <p className="text-sm text-gray-600 mt-1">
                    Verifique o mapeamento de colunas e clique em "Confirmar" para iniciar a importação.
                  </p>
                </div>
              </div>

              <div className="mt-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                <p className="text-sm text-gray-700">
                  💡 <strong>Dica:</strong> Não tem arquivo pronto? Baixe nosso{' '}
                  <a href="/import-template" className="text-blue-600 hover:underline font-semibold">
                    modelo padrão
                  </a>
                  {' '}para utilizar como referência.
                </p>
              </div>
            </div>
          )}

          {/* Aba 2: Formatos */}
          {activeTab === 'formats' && (
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-gray-900">Formatos Suportados</h3>

              <div className="space-y-3">
                <div className="flex items-start gap-3">
                  <span className="text-2xl">📊</span>
                  <div>
                    <p className="font-semibold text-gray-900">Excel (.xlsx, .xls)</p>
                    <p className="text-sm text-gray-600">Altamente recomendado. Salve em UTF-8 para melhor compatibilidade.</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <span className="text-2xl">📄</span>
                  <div>
                    <p className="font-semibold text-gray-900">CSV (Comma-Separated Values)</p>
                    <p className="text-sm text-gray-600">Funciona bem. Detecção automática de delimitadores (,;|↹).</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <span className="text-2xl">📇</span>
                  <div>
                    <p className="font-semibold text-gray-900">vCard (.vcf)</p>
                    <p className="text-sm text-gray-600">Para importar contatos salvos em formato vCard/Outlook.</p>
                  </div>
                </div>
              </div>

              <hr className="my-4" />

              <h4 className="font-semibold text-gray-900">Requisitos de Arquivo</h4>
              <ul className="text-sm space-y-2 text-gray-600">
                <li>✓ Arquivo não vazio (mínimo 1 linha de cabeçalho + 1 linha de dados)</li>
                <li>✓ Cabeçalhos na primeira linha (obrigatório)</li>
                <li>✓ Sem linhas em branco no início</li>
                <li>✓ Encoding UTF-8 (ou será detectado automaticamente)</li>
                <li>✓ Máximo 50 MB de tamanho</li>
              </ul>
            </div>
          )}

          {/* Aba 3: Erros Comuns */}
          {activeTab === 'errors' && (
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-gray-900">Erros Comuns e Soluções</h3>

              <div className="space-y-3">
                <div className="border border-red-200 bg-red-50 p-4 rounded">
                  <p className="font-semibold text-red-700">❌ Acentuação corrompida (João → JoÆo)</p>
                  <p className="text-sm text-gray-600 mt-2">
                    <strong>Solução:</strong> Abra o arquivo no Excel, vá em Arquivo → Salvar Como e escolha UTF-8 como encoding. Reenvie.
                  </p>
                </div>

                <div className="border border-red-200 bg-red-50 p-4 rounded">
                  <p className="font-semibold text-red-700">❌ "Arquivo sem cabeçalhos"</p>
                  <p className="text-sm text-gray-600 mt-2">
                    <strong>Solução:</strong> Certifique-se que a primeira linha tem os nomes das colunas. Use nosso{' '}
                    <a href="/import-template" className="text-blue-600 hover:underline">
                      modelo padrão
                    </a>
                    {' '}como referência.
                  </p>
                </div>

                <div className="border border-red-200 bg-red-50 p-4 rounded">
                  <p className="font-semibold text-red-700">❌ Linhas com erros de validação</p>
                  <p className="text-sm text-gray-600 mt-2">
                    <strong>Solução:</strong> Review prevê que campos obrigatórios estão preenchidos. Corrija no arquivo e reenvie.
                  </p>
                </div>

                <div className="border border-red-200 bg-red-50 p-4 rounded">
                  <p className="font-semibold text-red-700">❌ "Formato não suportado"</p>
                  <p className="text-sm text-gray-600 mt-2">
                    <strong>Solução:</strong> Converta para Excel (.xlsx) ou CSV e reenvie.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Aba 4: FAQ */}
          {activeTab === 'faq' && (
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-gray-900">Perguntas Frequentes</h3>

              <div className="space-y-3">
                <details className="border border-gray-200 rounded p-4">
                  <summary className="cursor-pointer font-semibold text-gray-900">
                    E-mail é obrigatório?
                  </summary>
                  <p className="text-sm text-gray-600 mt-3">
                    Por padrão, não. Mas sua empresa pode ter configurado e-mail como obrigatório. Se ocorrer erro, verifique com o administrador.
                  </p>
                </details>

                <details className="border border-gray-200 rounded p-4">
                  <summary className="cursor-pointer font-semibold text-gray-900">
                    Quantos contatos posso importar por vez?
                  </summary>
                  <p className="text-sm text-gray-600 mt-3">
                    Não há limite rígido, mas mantemos bem com 5.000-50.000 registros. Se tem mais, divida em lotes para melhor performance.
                  </p>
                </details>

                <details className="border border-gray-200 rounded p-4">
                  <summary className="cursor-pointer font-semibold text-gray-900">
                    Posso importar duplicatas?
                  </summary>
                  <p className="text-sm text-gray-600 mt-3">
                    O sistema detecta duplicatas por nome ou e-mail. Se encontrar duplicação, não prosseguirá para evitar dados redundantes.
                  </p>
                </details>

                <details className="border border-gray-200 rounded p-4">
                  <summary className="cursor-pointer font-semibold text-gray-900">
                    Como importar de vCard/Outlook?
                  </summary>
                  <p className="text-sm text-gray-600 mt-3">
                    Exporte seus contatos como arquivo vCard (.vcf) e envie aqui. O sistema importará nome, e-mail, telefone e empresa automaticamente.
                  </p>
                </details>
              </div>
            </div>
          )}

        </div>

        {/* Footer */}
        <div className="border-t border-gray-200 bg-gray-50 p-4 flex justify-between items-center">
          <p className="text-sm text-gray-600">
            Precisa de mais ajuda?{' '}
            <a href="#" className="text-blue-600 hover:underline font-semibold">
              Contate nosso suporte
            </a>
          </p>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition font-medium"
          >
            Entendi, fechar
          </button>
        </div>
      </div>
    </div>
  );
};
