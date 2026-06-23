import React, { useState, useEffect } from "react";
import { X, Save, RefreshCw, FileText, AlertCircle, Sparkles, Check } from "lucide-react";
import { NfeFile } from "../types";

interface CorrectionPaneProps {
  file: NfeFile;
  onClose: () => void;
  onSave: (id: string, updatedData: { emitente: string; destinatario: string; numeroNfe: string; dataEmissao: string }) => Promise<void>;
  onReprocess: (fileId: string) => void;
}

export default function CorrectionPane({ file, onClose, onSave, onReprocess }: CorrectionPaneProps) {
  const [emitente, setEmitente] = useState(file.emitente || "");
  const [destinatario, setDestinatario] = useState(file.destinatario || "");
  const [numeroNfe, setNumeroNfe] = useState(file.numeroNfe || "");
  const [dataEmissao, setDataEmissao] = useState(file.dataEmissao || "");
  
  const [isSaving, setIsSaving] = useState(false);
  const [isReprocessing, setIsReprocessing] = useState(false);
  const [successSaved, setSuccessSaved] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Sync state if active file shifts
  useEffect(() => {
    setEmitente(file.emitente || "");
    setDestinatario(file.destinatario || "");
    setNumeroNfe(file.numeroNfe || "");
    setDataEmissao(file.dataEmissao || "");
    setSuccessSaved(false);
    setErrorMessage(null);
  }, [file]);

  const handleLocalSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!emitente.trim()) {
      setErrorMessage("O Emitente é um campo obrigatório.");
      return;
    }
    if (!destinatario.trim()) {
      setErrorMessage("O Destinatário é um campo obrigatório.");
      return;
    }
    if (!numeroNfe.trim()) {
      setErrorMessage("O Número NFe é um campo obrigatório.");
      return;
    }
    if (!dataEmissao.trim()) {
      setErrorMessage("A Data de Emissão é um campo obrigatório.");
      return;
    }

    // Format DD-MM-AAAA check (or similar basic formatting safety)
    const dateRegex = /^\d{2}-\d{2}-\d{4}$/;
    if (!dateRegex.test(dataEmissao.trim())) {
      setErrorMessage("A data deve estar no formato DD-MM-AAAA (ex: 11-06-2026).");
      return;
    }

    setIsSaving(true);
    try {
      await onSave(file.id, {
        emitente: emitente.trim(),
        destinatario: destinatario.trim(),
        numeroNfe: numeroNfe.trim(),
        dataEmissao: dataEmissao.trim(),
      });
      setSuccessSaved(true);
      setTimeout(() => {
        setSuccessSaved(false);
        onClose();
      }, 1000);
    } catch (err: any) {
      setErrorMessage(err.message || "Erro ao salvar correções.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleReprocessAction = () => {
    setIsReprocessing(true);
    onReprocess(file.id);
    setTimeout(() => {
      setIsReprocessing(false);
      onClose();
    }, 1500);
  };

  // Embed view endpoint mapping
  const docUrl = `/api/files/${file.id}/view`;

  return (
    <div id="correction-modal" className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5">
      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl w-full max-w-6xl h-[90vh] flex flex-col shadow-2xl overflow-hidden scale-entry">
        
        {/* Header toolbar */}
        <div className="px-5 py-4 border-b border-zinc-150 dark:border-zinc-850 flex items-center justify-between bg-zinc-50 dark:bg-zinc-950/45">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
              <FileText className="w-4.5 h-4.5" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-150 truncate max-w-[320px] sm:max-w-md" title={file.originalName}>
                Revisão: {file.originalName}
              </h2>
              <p className="text-[10px] text-zinc-400 mt-0.5">
                Verifique os campos detectados pelo motor e altere ou reprocesse se necessário.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-zinc-200 dark:hover:bg-zinc-800 text-zinc-450 hover:text-zinc-700 dark:hover:text-zinc-300 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Dynamic Split view body */}
        <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
          
          {/* Lado Esquerdo: Visualizador de PDF */}
          <div className="w-full md:w-3/5 h-1/2 md:h-full bg-zinc-100 dark:bg-zinc-950 p-3 flex flex-col border-r border-zinc-150 dark:border-zinc-850">
            <div className="flex-1 bg-white dark:bg-zinc-900 border border-zinc-250 dark:border-zinc-800 rounded-lg overflow-hidden relative shadow-sm">
              <iframe
                src={docUrl}
                title="Leitor de Fatura PDF"
                className="w-full h-full border-0"
              />
            </div>
          </div>

          {/* Lado Direito: Formulário com campos editáveis */}
          <div className="w-full md:w-2/5 h-1/2 md:h-full bg-white dark:bg-zinc-900 p-5 flex flex-col overflow-y-auto">
            
            {/* Status alerts callback message */}
            {file.status === "error" && file.errorReason && (
              <div id="correction-reason" className="mb-4 p-3 bg-amber-50 dark:bg-amber-950/30 text-amber-700 dark:text-amber-400 rounded-lg text-xs border border-amber-100 dark:border-amber-900/30 flex items-start gap-2">
                <AlertCircle className="w-4.5 h-4.5 text-amber-500 shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold block">Motivo do Erro:</span>
                  <span className="text-[11px] leading-relaxed block mt-0.5">{file.errorReason}</span>
                </div>
              </div>
            )}

            {errorMessage && (
              <div id="form-error" className="mb-4 p-3 bg-red-50 dark:bg-red-950/30 text-red-600 dark:text-red-400 rounded-lg text-xs border border-red-100 dark:border-red-900/40 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-red-500" />
                <span>{errorMessage}</span>
              </div>
            )}

            {successSaved && (
              <div id="form-success" className="mb-4 p-3 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400 rounded-lg text-xs border border-emerald-100 dark:border-emerald-900/40 flex items-center gap-2">
                <Check className="w-4 h-4 text-emerald-500" />
                <span>Correções salvas com sucesso! Redirecionando...</span>
              </div>
            )}

            <form onSubmit={handleLocalSave} className="space-y-4 flex-1 flex flex-col justify-between">
              <div className="space-y-3.5">
                <div className="border-b border-zinc-100 dark:border-zinc-800 pb-2 mb-3">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-400">Dados Extraídos da NFe</h4>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-tight mb-1">
                    Emitente <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={emitente}
                    onChange={(e) => setEmitente(e.target.value)}
                    placeholder="Ex: AGREX"
                    id="input-edit-emitente"
                    className="w-full px-3 py-2 text-xs bg-zinc-50 dark:bg-zinc-800/40 focus:bg-white border border-zinc-200 dark:border-zinc-750 rounded-lg text-zinc-800 dark:text-zinc-150 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                  <p className="text-[10px] text-zinc-400 mt-1 leading-relaxed">
                    Apenas o primeiro nome identitário. Remova LTDA, SA, ME, EIRELI, etc.
                  </p>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-tight mb-1">
                    Destinatário <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={destinatario}
                    onChange={(e) => setDestinatario(e.target.value)}
                    placeholder="Ex: MARIA JOSE DOS SANTOS"
                    id="input-edit-destinatario"
                    className="w-full px-3 py-2 text-xs bg-zinc-50 dark:bg-zinc-800/40 focus:bg-white border border-zinc-200 dark:border-zinc-750 rounded-lg text-zinc-800 dark:text-zinc-150 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                  <p className="text-[10px] text-zinc-400 mt-1 leading-relaxed">
                    Nome completo do tomador, sem abreviações.
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-tight mb-1">
                      Número NFe <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={numeroNfe}
                      onChange={(e) => setNumeroNfe(e.target.value.replace(/\D/g, ""))} // Numbers only helper
                      placeholder="Ex: 12345"
                      id="input-edit-nfe"
                      className="w-full px-3 py-2 text-xs bg-zinc-50 dark:bg-zinc-800/40 focus:bg-white border border-zinc-200 dark:border-zinc-750 rounded-lg text-zinc-800 dark:text-zinc-150 focus:outline-none focus:ring-1 focus:ring-indigo-500 font-mono"
                    />
                    <p className="text-[9px] text-zinc-400 mt-0.5">Sem zeros à esquerda.</p>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-tight mb-1">
                      Data Emissão <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={dataEmissao}
                      onChange={(e) => setDataEmissao(e.target.value)}
                      placeholder="Ex: 11-06-2026"
                      id="input-edit-date"
                      className="w-full px-3 py-2 text-xs bg-zinc-50 dark:bg-zinc-800/40 focus:bg-white border border-zinc-200 dark:border-zinc-750 rounded-lg text-zinc-800 dark:text-zinc-150 focus:outline-none focus:ring-1 focus:ring-indigo-500 font-mono"
                    />
                    <p className="text-[9px] text-zinc-400 mt-0.5">Formato: DD-MM-AAAA.</p>
                  </div>
                </div>

                {/* Preview block standard renamed output */}
                <div className="mt-4 p-3.5 bg-indigo-50/40 dark:bg-indigo-950/10 border border-indigo-100/50 dark:border-indigo-900/20 rounded-xl">
                  <span className="block text-[10px] font-bold text-indigo-500 uppercase tracking-wider mb-1.5 flex items-center gap-1">
                    <Sparkles className="w-3 h-3" />
                    Estilo de Nome de Saída Proposto
                  </span>
                  <div className="text-xs font-mono font-semibold text-zinc-900 dark:text-zinc-150 break-all leading-relaxed bg-white dark:bg-zinc-950 px-2 py-1.5 rounded-md border border-zinc-200 dark:border-zinc-800 shadow-3xs">
                    {(emitente && destinatario && numeroNfe && dataEmissao) ? (
                      `${emitente.toUpperCase().trim()} - ${destinatario.toUpperCase().trim()} - ${numeroNfe.replace(/^0+/, "")} - ${dataEmissao}.pdf`
                    ) : (
                      <em className="text-zinc-450 font-normal">Preencha os campos obrigatórios</em>
                    )}
                  </div>
                </div>
              </div>

              {/* Action commands */}
              <div className="pt-5 border-t border-zinc-150 dark:border-zinc-850 flex items-center gap-2 mt-4">
                <button
                  type="button"
                  onClick={handleReprocessAction}
                  disabled={isReprocessing || isSaving}
                  id="btn-reprocess-modal"
                  className="flex-1 flex items-center justify-center gap-1.5 py-1.5 text-xs font-semibold rounded-lg bg-zinc-100 hover:bg-zinc-200 dark:bg-slate-800 dark:hover:bg-slate-750 text-zinc-750 dark:text-zinc-200 transition-colors border border-zinc-200 dark:border-zinc-700 cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isReprocessing ? "animate-spin" : ""}`} />
                  Reprocessar
                </button>

                <button
                  type="submit"
                  disabled={isSaving || isReprocessing}
                  id="btn-save-corrections"
                  className="flex-1 flex items-center justify-center gap-1.5 py-1.5 text-xs font-semibold rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm transition-colors cursor-pointer disabled:opacity-50"
                >
                  <Save className="w-3.5 h-3.5" />
                  Salvar
                </button>
              </div>
            </form>

          </div>
        </div>

      </div>
    </div>
  );
}
