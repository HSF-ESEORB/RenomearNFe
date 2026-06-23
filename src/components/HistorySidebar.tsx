import { Calendar, CheckCircle, AlertTriangle, Users, Clock, Trash2 } from "lucide-react";
import { HistoryItem } from "../types";

interface HistorySidebarProps {
  history: HistoryItem[];
  onClearAll: () => void;
}

export default function HistorySidebar({ history, onClearAll }: HistorySidebarProps) {
  return (
    <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-850 rounded-xl p-5 shadow-xs h-full flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-between border-b border-zinc-150 dark:border-zinc-800 pb-3 mb-4">
          <div>
            <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-150 uppercase tracking-tight flex items-center gap-2">
              <Calendar className="w-4 h-4 text-zinc-500" />
              Histórico de Lotes
            </h3>
            <p className="text-[10px] text-zinc-400 mt-0.5">Visão geral do processamento de NFes.</p>
          </div>

          {history.length > 0 && (
            <button
              onClick={onClearAll}
              id="btn-clear-history"
              className="p-1 px-2 text-[10px] font-medium text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950/20 rounded-md transition-colors flex items-center gap-1 cursor-pointer"
              title="Limpar todos os registros e arquivos locais"
            >
              <Trash2 className="w-3 h-3" />
              Resetar
            </button>
          )}
        </div>

        <div className="space-y-3 max-h-[360px] overflow-y-auto pr-1">
          {history.length === 0 ? (
            <div className="text-center py-8 text-xs text-zinc-400 dark:text-zinc-500 italic">
              Nenhum lote registrado no histórico.
            </div>
          ) : (
            history.map((item) => (
              <div
                key={item.id}
                className="p-3 bg-zinc-50 dark:bg-zinc-950/30 rounded-xl border border-zinc-200/50 dark:border-zinc-850 flex flex-col gap-2 hover:scale-[1.01] transition-transform"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono font-medium text-zinc-500 dark:text-zinc-400">
                    {item.processedAt ? new Date(item.processedAt).toLocaleDateString("pt-BR") : ""}{" "}
                    {item.processedAt ? new Date(item.processedAt).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }) : ""}
                  </span>
                  <span className="text-[9px] px-1.5 py-0.5 rounded-md bg-zinc-200/60 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 flex items-center gap-1">
                    <Users className="w-2.5 h-2.5" />
                    {item.user.split("@")[0]}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-[11px] text-zinc-500 dark:text-zinc-450">
                  <div className="flex items-center gap-1">
                    <CheckCircle className="w-3.5 h-3.5 text-emerald-500" />
                    <span>Lote: <strong className="text-zinc-800 dark:text-zinc-200">{item.totalFiles}</strong></span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-indigo-500" />
                    <span>Vel: <strong className="text-zinc-800 dark:text-zinc-200">{(item.averageTime / 1000).toFixed(1)}s</strong></span>
                  </div>
                </div>

                <div className="w-full bg-zinc-200 dark:bg-zinc-800 h-1.5 rounded-full overflow-hidden flex mt-0.5">
                  <div
                    className="bg-emerald-500 h-full"
                    style={{ width: `${(item.successCount / (item.totalFiles || 1)) * 100}%` }}
                    title={`Sucessos: ${item.successCount}`}
                  ></div>
                  <div
                    className="bg-amber-500 h-full"
                    style={{ width: `${(item.errorCount / (item.totalFiles || 1)) * 100}%` }}
                    title={`Erros: ${item.errorCount}`}
                  ></div>
                </div>
                <div className="flex justify-between items-center text-[9px] text-zinc-400">
                  <span>Sucessos: {item.successCount}</span>
                  <span>Erros: {item.errorCount}</span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      <div className="mt-4 pt-3 border-t border-zinc-150 dark:border-zinc-850 text-center text-[10px] text-zinc-400">
        Dispositivo Local Segurado • SSL Cripto
      </div>
    </div>
  );
}
