import React from 'react';
import { AIresult } from '../../core/domain/types';

interface ImportProgressProps {
    status: 'idle' | 'uploading' | 'parsing' | 'parsed' | 'ai_mapping' | 'awaiting_review' | 'transforming' | 'completed' | 'error';
    result?: AIresult | null;
    errorMsg?: string | null;
}

export const ImportProgress: React.FC<ImportProgressProps> = ({ status, result, errorMsg }) => {

    if (status === 'error') {
        return (
            <div className="bg-red-50 border border-red-200 text-red-800 p-6 rounded-xl">
                <h3 className="font-bold text-lg">Erro na Importação</h3>
                <p className="mt-2">{errorMsg || 'Ocorreu um problema inesperado no pipeline.'}</p>
            </div>
        );
    }

    if (status === 'transforming') {
        return (
            <div className="bg-blue-50 border border-blue-200 p-8 rounded-xl text-center space-y-4">
                <div className="animate-spin w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full mx-auto"></div>
                <h3 className="font-bold text-xl text-blue-900">Processando Milhares de Linhas...</h3>
                <p className="text-blue-700">A transformação de dados via Streaming em Chunks está em andamento. Isso evita sobrecarga de memória do seu navegador.</p>
            </div>
        );
    }

    if (status === 'completed' && result) {
        const successRate = (result.validationReport.totalValid / result.metadata.totalFileRows) * 100;

        return (
            <div className="bg-white border rounded-xl shadow-sm p-6">
                <div className="flex items-center gap-3 mb-6">
                    <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center text-green-600">
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
                    </div>
                    <h2 className="text-2xl font-bold text-gray-800">Importação Concluída</h2>
                </div>

                <div className="grid grid-cols-3 gap-4 mb-8">
                    <div className="p-4 bg-gray-50 rounded-lg border">
                        <p className="text-sm text-gray-500 font-medium">Total de Linhas Processadas</p>
                        <p className="text-2xl font-bold text-gray-900">{result.metadata.totalFileRows}</p>
                    </div>
                    <div className="p-4 bg-green-50 rounded-lg border border-green-100">
                        <p className="text-sm text-green-700 font-medium">Linhas Prontas (Válidas)</p>
                        <p className="text-2xl font-bold text-green-800">{result.validationReport.totalValid}</p>
                    </div>
                    <div className={`p-4 rounded-lg border ${result.validationReport.totalErrors > 0 ? 'bg-red-50 border-red-100' : 'bg-gray-50'}`}>
                        <p className="text-sm text-gray-600 font-medium">Linhas com Aviso/Erro</p>
                        <p className={`text-2xl font-bold ${result.validationReport.totalErrors > 0 ? 'text-red-600' : 'text-gray-900'}`}>{result.validationReport.totalErrors}</p>
                    </div>
                </div>

                {/* Mostra um preview do JSON Resultável */}
                <div>
                    <h3 className="text-lg font-semibold text-gray-700 mb-3">Objeto de Resultado Gerado (AIresult):</h3>
                    <p className="text-sm text-gray-500 mb-2">Este objeto resultante JSON está pronto para ser enviado para a API de gravação no Backend real via batch de requisições POST, protegendo carga direta no banco.</p>
                    <div className="bg-gray-900 rounded-lg p-4 overflow-x-auto max-h-96">
                        <pre className="text-sm text-green-400 font-mono">
                            {JSON.stringify({
                                metadata: result.metadata,
                                validationReport: result.validationReport,
                                normalizedDataPreview: result.normalizedData.slice(0, 3).concat(['... (truncado para visualização)'] as any)
                            }, null, 2)}
                        </pre>
                    </div>
                </div>
            </div>
        );
    }

    return null;
};
