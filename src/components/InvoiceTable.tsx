import { useState } from "react";
import { Search, Eye, RefreshCw, Download, AlertCircle, FileSpreadsheet, ChevronRight, Check, Trash2 } from "lucide-react";
import { NfeFile, FileStatus } from "../types";

interface InvoiceTableProps {
  files: NfeFile[];
  onSelectFile: (file: NfeFile) => void;
  onReprocess: (fileId: string) => void;
  onDownload: (file: NfeFile) => void;
  onClearFiles: () => void;
  search: string;
  setSearch: (val: string) => void;
  statusFilter: string;
  setStatusFilter: (val: string) => void;
}

export default function InvoiceTable({
  files,
  onSelectFile,
  onReprocess,
  onDownload,
  onClearFiles,
  search,
  setSearch,
  statusFilter,
  setStatusFilter,
}: InvoiceTableProps) {
  const getStatusBadge = (status: FileStatus) => {
    switch (status) {
      case "success":
        return (
          <span className="inline-flex items-center gap-1.5 px-2 py-1 text-xs font-semibold rounded-full bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-900/30">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
            Concluído
          </span>
        );
      case "error":
        return (
          <span className="inline-flex items-center gap-1.5 px-2 py-1 text-xs font-semibold rounded-full bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400 border border-amber-100 dark:border-amber-900/30">
            <AlertCircle className="w-3.5 h-3.5" />
            Erro
          </span>
        );
      case "processing":
        return (
          <span className="inline-flex items-center gap-1.5 px-2 py-1 text-xs font-semibold rounded-full bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-400 border border-blue-100 dark:border-blue-900/30">
            <RefreshCw className="w-3 h-3 animate-spin text-blue-500" />
            Processando
          </span>
        );
      case "waiting":
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-2 py-1 text-xs font-semibold rounded-full bg-zinc-50 text-zinc-650 dark:bg-zinc-800/40 dark:text-zinc-400 border border-zinc-200 dark:border-zinc-700/50">
            Aguardando
          </span>
        );
    }
  };

  // Human bytes sizing helper
  const formatBytes = (bytes: number) => {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const dm = 1;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + " " + sizes[i];
  };

  return (
    <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-850 rounded-xl overflow-hidden shadow-xs flex flex-col">
      <div className="p-4 border-b border-zinc-150 dark:border-zinc-850 flex flex-col sm:flex-row items-center justify-between gap-3 bg-zinc-50/50 dark:bg-zinc-950/10">
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-2.5 w-4 h-4 text-zinc-400" />
          <input
            type="text"
            placeholder="Buscar emitente, nº ou nome original..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            id="input-search-files"
            className="w-full pl-9 pr-3 py-1.5 text-xs bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-750 rounded-lg text-zinc-800 dark:text-zinc-200 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto shrink-0 justify-end">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            id="select-status-filter"
            className="px-2.5 py-1.5 text-xs bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-750 rounded-lg text-zinc-700 dark:text-zinc-300 focus:outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer"
          >
            <option value="all">Todos os Status</option>
            <option value="success">Concluído</option>
            <option value="error">Erros</option>
            <option value="processing">Em Processamento</option>
            <option value="waiting">Aguardando</option>
          </select>

          {files.length > 0 && (
            <button
              onClick={onClearFiles}
              id="btn-clear-invoice-list"
              className="flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-rose-600 hover:text-rose-700 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/20 dark:hover:bg-rose-950/45 border border-rose-200 dark:border-rose-900/30 rounded-lg transition-colors shadow-xs cursor-pointer"
              title="Limpar todos os arquivos da lista atual"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Limpar Lista
            </button>
          )}

          <a
            href="/api/download-all"
            id="btn-download-all-zip"
            className="flex items-center justify-center gap-1 px-3 py-1.5 text-xs font-semibold bg-indigo-600 hover:bg-indigo-750 text-white rounded-lg transition-colors shadow-xs"
          >
            <Download className="w-3.5 h-3.5" />
            Baixar Lote (.zip)
          </a>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-zinc-50 dark:bg-zinc-950/20 text-zinc-500 dark:text-zinc-450 text-[10px] uppercase tracking-wider border-b border-zinc-150 dark:border-zinc-850">
              <th className="py-3 px-4 font-semibold">Arquivo Original</th>
              <th className="py-3 px-4 font-semibold">Status</th>
              <th className="py-3 px-4 font-semibold">Novo Nome Proposto</th>
              <th className="py-3 px-3 font-semibold text-right">Ações</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-150 dark:divide-zinc-850">
            {files.length === 0 ? (
              <tr>
                <td colSpan={4} className="py-12 text-center text-xs text-zinc-450 dark:text-zinc-500">
                  Nenhum arquivo correspondente aos filtros foi adicionado.
                </td>
              </tr>
            ) : (
              files.map((file) => (
                <tr
                  key={file.id}
                  id={`file-row-${file.id}`}
                  className="hover:bg-zinc-50/50 dark:hover:bg-zinc-950/10 group transition-colors"
                >
                  <td className="py-3.5 px-4 max-w-[240px]">
                    <div className="truncate text-xs font-medium text-zinc-900 dark:text-zinc-150" title={file.originalName}>
                      {file.originalName}
                    </div>
                    <div className="text-[10px] text-zinc-400 mt-0.5">
                      {formatBytes(file.size)} • {file.uploadedAt ? new Date(file.uploadedAt).toLocaleTimeString() : ""}
                    </div>
                  </td>

                  <td className="py-3.5 px-4 whitespace-nowrap">
                    {getStatusBadge(file.status)}
                    {file.status === "error" && file.errorReason && (
                      <p className="text-[9px] text-amber-600 mt-0.5 max-w-[150px] truncate" title={file.errorReason}>
                        {file.errorReason}
                      </p>
                    )}
                  </td>

                  <td className="py-3.5 px-4 max-w-[340px]">
                    {file.status === "success" ? (
                      <div className="text-xs font-mono font-medium text-indigo-600 dark:text-indigo-400 truncate" title={file.newName}>
                        {file.newName}
                      </div>
                    ) : (
                      <div className="text-xs text-zinc-400 italic">
                        {file.status === "error" ? "Campos ausentes - Correção manual necessária" : "Aguardando leitura do motor..."}
                      </div>
                    )}
                  </td>

                  <td className="py-3.5 px-3 text-right">
                    <div className="flex items-center justify-end gap-1.5 opacity-90 group-hover:opacity-100 transition-opacity">
                      <button
                        onClick={() => onSelectFile(file)}
                        title="Visualizar & Corrigir"
                        className="p-1.5 rounded-md hover:bg-zinc-150 dark:hover:bg-zinc-800 text-zinc-650 dark:text-zinc-400 transition-colors"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>

                      <button
                        onClick={() => onReprocess(file.id)}
                        disabled={file.status === "processing"}
                        title="Reprocessar com IA"
                        className="p-1.5 rounded-md hover:bg-zinc-150 dark:hover:bg-zinc-800 text-zinc-650 dark:text-zinc-400 transition-colors disabled:opacity-40"
                      >
                        <RefreshCw className={`w-3.5 h-3.5 ${file.status === 'processing' ? 'animate-spin' : ''}`} />
                      </button>

                      <button
                        onClick={() => onDownload(file)}
                        title="Baixar arquivo"
                        className="p-1.5 rounded-md hover:bg-zinc-150 dark:hover:bg-zinc-800 text-zinc-650 dark:text-zinc-400 transition-colors"
                      >
                        <Download className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
