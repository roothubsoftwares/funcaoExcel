import React, { useRef, useState } from 'react';
import { HelpModal } from '../import/HelpModal';

interface FileUploaderProps {
    onFileSelect: (file: File) => void;
    isLoading?: boolean;
}

export const FileUploader: React.FC<FileUploaderProps> = ({ onFileSelect, isLoading = false }) => {
    const [isDragOver, setIsDragOver] = useState(false);
    const [isHelpOpen, setIsHelpOpen] = useState(false);
    const inputRef = useRef<HTMLInputElement>(null);

    const handleDrag = (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragOver(e.type === 'dragover' || e.type === 'dragenter');
    };

    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragOver(false);

        if (e.dataTransfer.files && e.dataTransfer.files[0]) {
            validateAndNotify(e.dataTransfer.files[0]);
        }
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        e.preventDefault();
        if (e.target.files && e.target.files[0]) {
            validateAndNotify(e.target.files[0]);
        }
    };

    const handleDownloadTemplate = () => {
        // Triggered download of template from backend
        const API_URL = "http://localhost:8000/import-template";
        fetch(API_URL)
           // .then(res => res.blob())
           .then(res => {
            if (!res.ok) throw new Error('Erro na resposta do servidor');
            return res.blob(); // Transforma a resposta em um objeto binário
        })
            .then(blob => {
                const url = window.URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.style.display = 'none';
                a.href = url;
                a.download = 'modelo_importacao.xlsx';
                document.body.appendChild(a);
                a.click();
                window.URL.revokeObjectURL(url);
                document.body.removeChild(a);
            })
            //.catch(err => console.error('Erro ao baixar template:', err));
            .catch(err => {
            console.error('Erro ao baixar template:', err);
            alert("Não foi possível baixar o modelo. Verifique se o servidor backend está ligado.");
        });
    };

    const validateAndNotify = (file: File) => {
        // Validação primária
        const validTypes = ['text/csv', 'application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'text/vcard'];

        if (!validTypes.includes(file.type) && !file.name.endsWith('.csv') && !file.name.endsWith('.xlsx') && !file.name.endsWith('.vcf')) {
            alert("Formato de arquivo não suportado. Envie CSV, Excel ou vCard.");
            return;
        }
        onFileSelect(file);
    };

    return (
        <div className="w-full flex flex-col pt-4 space-y-4">
            {/* 🆕 Header com Botões de Ação */}
            <div className="flex justify-end items-center">
                {/* <h2 className="text-xl font-bold text-gray-900">Importar Dados</h2> */}
                <div className="flex gap-2">
                    <button
                        onClick={() => setIsHelpOpen(true)}
                        className="flex items-center gap-2 px-4 py-2 text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition font-medium text-sm"
                        title="Abrir guia de ajuda"
                    >
                        ❓ Ajuda
                    </button>
                    <button
                        onClick={handleDownloadTemplate}
                        className="flex items-center gap-2 px-4 py-2 text-blue-700 bg-blue-100 hover:bg-blue-200 rounded-lg transition font-medium text-sm"
                        title="Download modelo padrão"
                    >
                        📥 Baixar Modelo
                    </button>
                </div>
            </div>

            {/* Upload Zone */}
            <div
                className={`border-2 border-dashed rounded-lg p-12 text-center transition-smooth cursor-pointer flex flex-col items-center justify-center space-y-6
                ${isDragOver ? 'border-primary bg-primary/5' : 'border-border hover:border-gray-400 bg-background shadow-sm'}`}
                onDragEnter={handleDrag}
                onDragLeave={handleDrag}
                onDragOver={handleDrag}
                onDrop={handleDrop}
                onClick={() => inputRef.current?.click()}
            >
                <input
                    ref={inputRef}
                    type="file"
                    accept=".csv, .xlsx, .xls, .vcf"
                    className="hidden"
                    onChange={handleChange}
                    disabled={isLoading}
                />

                <div className="p-5 bg-muted rounded-full text-text-secondary border border-border shadow-elevation-lg flex items-center justify-center">
                    {isLoading ? (
                        <svg className="w-10 h-10 animate-radar-spin text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                        </svg>
                    ) : (
                        <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 13h6m-3-3v6m5 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                        </svg>
                    )}
                </div>

                {isLoading ? (
                    <div className="space-y-2">
                        <p className="text-xl font-medium text-text-primary animate-pulse">Processando arquivo...</p>
                        <p className="text-sm text-text-secondary">Por favor, aguarde enquanto analisamos a estrutura dos dados.</p>
                    </div>
                ) : (
                    <div className="space-y-6 flex flex-col items-center">
                        <div className="space-y-1">
                            <p className="text-lg text-text-primary font-medium">Arraste um arquivo ou utilize o botão abaixo</p>
                            <p className="text-sm text-text-secondary max-w-sm mx-auto">
                                Suporta Excel (.xlsx), CSV (.csv) e vCard (.vcf) com cabeßalhos estruturados.
                            </p>
                        </div>

                        <button
                            type="button"
                            className="bg-primary hover:bg-secondary text-primary-foreground font-medium py-2.5 px-6 rounded-md transition-smooth shadow-elevation-lg"
                        >
                            Escolher arquivo
                        </button>

                        <p className="text-xs font-medium text-text-secondary uppercase tracking-wider bg-muted px-4 py-1.5 rounded-full border border-border">
                            Máximo 50 MB • UTF-8 recomendado
                        </p>
                    </div>
                )}
            </div>

            {/* 🆕 Help Modal */}
            <HelpModal isOpen={isHelpOpen} onClose={() => setIsHelpOpen(false)} />
        </div>
    );
};
