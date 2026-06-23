import React, { useState, useRef, DragEvent } from "react";
import { Upload, Folder, File, Loader2 } from "lucide-react";

interface UploadSectionProps {
  onUploadSuccess: () => void;
}

export default function UploadSection({ onUploadSuccess }: UploadSectionProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const folderInputRef = useRef<HTMLInputElement>(null);

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const uploadFiles = async (files: FileList | File[]) => {
    if (!files || files.length === 0) return;

    // Filter only PDFs
    const pdfFiles = Array.from(files).filter(
      (file) => file.name.toLowerCase().endsWith(".pdf") || file.type === "application/pdf"
    );

    if (pdfFiles.length === 0) {
      setErrorMsg("Nenhum arquivo PDF válido foi detectado.");
      return;
    }

    setErrorMsg(null);
    setIsUploading(true);
    setProgress(10);

    const formData = new FormData();
    pdfFiles.forEach((file) => {
      formData.append("files", file);
    });

    try {
      setProgress(40);
      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      setProgress(80);
      if (!res.ok) {
        throw new Error("Falha ao enviar arquivos para o servidor.");
      }

      setProgress(100);
      setTimeout(() => {
        setIsUploading(false);
        setProgress(null);
        onUploadSuccess();
      }, 500);

    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || "Ocorreu um erro ao processar o upload.");
      setIsUploading(false);
      setProgress(null);
    }
  };

  const handleDrop = async (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (isUploading) return;
    
    if (e.dataTransfer?.files) {
      await uploadFiles(e.dataTransfer.files);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      await uploadFiles(e.target.files);
    }
  };

  const triggerFileSelect = () => {
    fileInputRef.current?.click();
  };

  const triggerFolderSelect = () => {
    folderInputRef.current?.click();
  };

  return (
    <div id="upload-panel" className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-850 rounded-xl p-5 shadow-xs">
      <div className="flex flex-col md:flex-row items-center justify-between gap-4 mb-4">
        <div>
          <h3 className="text-base font-semibold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
            <Upload className="w-4 h-4 text-zinc-500" />
            Enviar Notas Fiscais
          </h3>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
            Os arquivos salvos localmente em cache serão analisados pelo motor de IA.
          </p>
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto">
          {/* File input (single or multiple PDFs) */}
          <input
            type="file"
            ref={fileInputRef}
            className="hidden"
            accept=".pdf,application/pdf"
            multiple
            onChange={handleFileChange}
          />
          {/* Folder input */}
          <input
            type="file"
            ref={folderInputRef}
            className="hidden"
            accept=".pdf,application/pdf"
            onChange={handleFileChange}
            {...({
              webkitdirectory: "true",
              directory: "true",
            } as any)}
          />

          <button
            onClick={triggerFileSelect}
            disabled={isUploading}
            id="btn-upload-files"
            className="flex-1 md:flex-initial flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-750 text-zinc-800 dark:text-zinc-200 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
          >
            <File className="w-3.5 h-3.5" />
            Carregar Arquivos
          </button>

          <button
            onClick={triggerFolderSelect}
            disabled={isUploading}
            id="btn-upload-folder"
            className="flex-1 md:flex-initial flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-750 text-zinc-800 dark:text-zinc-200 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
          >
            <Folder className="w-3.5 h-3.5" />
            Carregar Pasta
          </button>
        </div>
      </div>

      {/* Drag & Drop Area */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`border-2 border-dashed rounded-xl p-8 text-center transition-all flex flex-col items-center justify-center ${
          isDragging
            ? "border-indigo-500 bg-indigo-50/50 dark:bg-indigo-950/20"
            : "border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700 bg-zinc-50/50 dark:bg-zinc-950/20"
        }`}
      >
        {isUploading ? (
          <div className="flex flex-col items-center gap-3">
            <Loader2 className="w-8 h-8 text-indigo-500 animate-spin" />
            <div>
              <p className="text-sm font-semibold text-zinc-800 dark:text-zinc-200 animate-pulse">
                Processando Notas Fiscais via IA...
              </p>
              <p className="text-xs text-zinc-500 mt-1">
                Analisando estrutura e padronizando formatos
              </p>
            </div>
            {progress !== null && (
              <div className="w-56 bg-zinc-200 dark:bg-zinc-800 rounded-full h-1.5 mt-2 overflow-hidden">
                <div
                  className="bg-indigo-600 h-1.5 rounded-full transition-all duration-300"
                  style={{ width: `${progress}%` }}
                ></div>
              </div>
            )}
          </div>
        ) : (
          <div className="flex flex-col items-center cursor-pointer" onClick={triggerFileSelect}>
            <div className="w-12 h-12 rounded-full bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center mb-3">
              <Upload className="w-5 h-5 text-zinc-500" />
            </div>
            <p className="text-sm font-medium text-zinc-800 dark:text-zinc-200">
              Arraste e solte seus PDFs NFes aqui
            </p>
            <p className="text-xs text-zinc-400 mt-1">
              Aceita apenas arquivos no formato <span className="font-semibold text-zinc-500">.pdf</span>
            </p>
          </div>
        )}
      </div>

      {errorMsg && (
        <div id="upload-error" className="mt-3 p-3 text-xs bg-red-50 dark:bg-red-950/30 text-red-600 dark:text-red-400 border border-red-100 dark:border-red-950 rounded-lg">
          {errorMsg}
        </div>
      )}
    </div>
  );
}
