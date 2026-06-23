import { useState, useEffect } from "react";
import { FileSpreadsheet, Settings, Sun, Moon, Info, HelpCircle, FileText, CheckCircle2, RotateCcw } from "lucide-react";
import { NfeFile, HistoryItem, DashboardStats } from "./types";
import StatsGrid from "./components/StatsGrid";
import UploadSection from "./components/UploadSection";
import InvoiceTable from "./components/InvoiceTable";
import CorrectionPane from "./components/CorrectionPane";
import HistorySidebar from "./components/HistorySidebar";
import ConfirmModal from "./components/ConfirmModal";

export default function App() {
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    const localTheme = localStorage.getItem("fiscal-rename-theme");
    return localTheme === "dark" || (!localTheme && window.matchMedia("(prefers-color-scheme: dark)").matches);
  });

  const [files, setFiles] = useState<NfeFile[]>([]);
  const [stats, setStats] = useState<DashboardStats>({
    totalCount: 0,
    successCount: 0,
    errorCount: 0,
    successPercent: 100,
    averageTime: 0,
  });
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [keepAccents, setKeepAccents] = useState<boolean>(true);

  // Search & Filter state
  const [search, setSearch] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<string>("all");

  // Selection state for correction dual view
  const [activeFile, setActiveFile] = useState<NfeFile | null>(null);
  const [showClearConfirm, setShowClearConfirm] = useState<boolean>(false);
  const [serverUnreachable, setServerUnreachable] = useState<boolean>(false);

  // Effect to toggle dark class on body
  useEffect(() => {
    const root = window.document.documentElement;
    if (darkMode) {
      root.classList.add("dark");
      localStorage.setItem("fiscal-rename-theme", "dark");
    } else {
      root.classList.remove("dark");
      localStorage.setItem("fiscal-rename-theme", "light");
    }
  }, [darkMode]);

  // Fetch file list, history records, and stats from server
  const refreshData = async () => {
    try {
      // 1. Files
      const filesRes = await fetch(`/api/files?search=${encodeURIComponent(search)}&status=${statusFilter}`);
      if (!filesRes.ok) throw new Error("Erro de conexão do arquivo");
      const filesData = await filesRes.json();
      setFiles(filesData);

      // 2. Stats
      const statsRes = await fetch("/api/stats");
      if (!statsRes.ok) throw new Error("Erro de conexão de estatísticas");
      const statsData = await statsRes.json();
      setStats(statsData);

      // 3. History
      const histRes = await fetch("/api/history");
      if (!histRes.ok) throw new Error("Erro de conexão de histórico");
      const histData = await histRes.json();
      setHistory(histData);

      setServerUnreachable(false);
    } catch (err) {
      console.warn("Erro ao carregar dados do servidor:", err);
      setServerUnreachable(true);
    }
  };

  // Fetch keep accents state on start
  const fetchConfig = async () => {
    try {
      const res = await fetch("/api/config");
      if (res.ok) {
        const configData = await res.json();
        setKeepAccents(configData.keepAccents);
        setServerUnreachable(false);
      } else {
        throw new Error("Erro de conexão às configurações");
      }
    } catch (e) {
      console.warn("Config load error:", e);
      setServerUnreachable(true);
    }
  };

  // Toggle Accents option
  const handleToggleAccents = async () => {
    const newValue = !keepAccents;
    setKeepAccents(newValue);
    try {
      await fetch("/api/config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ keepAccents: newValue }),
      });
      refreshData();
    } catch (e) {
      console.error("Failed to commit config change:", e);
    }
  };

  // Primary load and user selection change
  useEffect(() => {
    fetchConfig();
    refreshData();
  }, [search, statusFilter]);

  // Background polling for waiting/processing files OR to reconnect when the server is unreachable
  const hasActiveTasks = files.some((f) => f.status === "processing" || f.status === "waiting");
  const shouldPoll = hasActiveTasks || serverUnreachable;

  useEffect(() => {
    if (!shouldPoll) return;

    const interval = setInterval(() => {
      fetchConfig();
      refreshData();
    }, 3000);

    return () => clearInterval(interval);
  }, [shouldPoll, search, statusFilter]);

  // Handle manual correction save
  const handleSaveCorrection = async (
    id: string,
    updatedData: { emitente: string; destinatario: string; numeroNfe: string; dataEmissao: string }
  ) => {
    const res = await fetch(`/api/files/${id}/update`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updatedData),
    });
    if (!res.ok) {
      const errResponse = await res.json();
      throw new Error(errResponse.error || "Algo deu errado ao salvar os campos.");
    }
    // Update successful local lists
    await refreshData();
  };

  // Trigger individual reprocess
  const handleReprocessFile = async (id: string) => {
    try {
      const res = await fetch(`/api/files/${id}/reprocess`, {
        method: "POST",
      });
      if (res.ok) {
        refreshData();
      }
    } catch (e) {
      console.error("Reprocess action failed:", e);
    }
  };

  // Handle individual download
  const handleDownloadFile = (file: NfeFile) => {
    window.open(`/api/files/${file.id}/download`, "_blank");
  };

  // Clear system states
  const handleClearAll = () => {
    setShowClearConfirm(true);
  };

  const handleConfirmClearAll = async () => {
    setShowClearConfirm(false);
    try {
      await fetch("/api/files/clear", { method: "POST" });
      refreshData();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 font-sans text-zinc-950 dark:text-zinc-50 flex flex-col transition-colors duration-200">
      
      {serverUnreachable && (
        <div id="offline-bar" className="bg-amber-500 text-zinc-950 text-center text-xs py-2 px-4 font-semibold tracking-wide flex items-center justify-center gap-2 shrink-0 animate-pulse transition-all">
          <span className="inline-block w-2 h-2 rounded-full bg-amber-900 duration-1000 animate-ping" />
          Aguardando conexão com o servidor local... Tentando restabelecer conexão automaticamente.
        </div>
      )}

      {/* Upper Navigation Header */}
      <header className="border-b border-zinc-200 dark:border-zinc-850 bg-white dark:bg-zinc-900 sticky top-0 z-40 px-6 py-3.5 flex items-center justify-between shadow-xs">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-indigo-600 flex items-center justify-center text-white shadow-md shadow-indigo-500/10 hover:scale-[1.03] transition-transform">
            <FileSpreadsheet className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-base font-bold tracking-tight text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
              Fiscal Rename
              <span className="text-[10px] bg-indigo-50 dark:bg-indigo-950 text-indigo-650 dark:text-indigo-400 font-semibold px-1.5 py-0.5 rounded-md border border-indigo-120 dark:border-indigo-900">
                PRO v1.2
              </span>
            </h1>
            <p className="text-[10px] text-zinc-450 dark:text-zinc-400 font-medium">
              Padronizador Automático de Notas Fiscais Eletrônicas
            </p>
          </div>
        </div>

        {/* Global toggles controls */}
        <div className="flex items-center gap-3">
          {/* Tooltip tutorial hint */}
          <div className="hidden lg:flex items-center gap-1.5 text-xs text-zinc-500 bg-zinc-50 dark:bg-zinc-850 px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800">
            <Info className="w-3.5 h-3.5 text-indigo-500" />
            <span>Extração inteligente OCR e PDFs multimídia automatizados.</span>
          </div>

          <button
            onClick={() => setDarkMode(!darkMode)}
            id="toggle-dark-mode"
            className="w-8 h-8 rounded-lg bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-750 text-zinc-750 dark:text-zinc-200 flex items-center justify-center transition-colors cursor-pointer"
            title="Alternar Tema"
          >
            {darkMode ? <Sun className="w-4.5 h-4.5" /> : <Moon className="w-4.5 h-4.5" />}
          </button>
        </div>
      </header>

      {/* Main Workspace Frame container */}
      <main className="flex-1 w-full max-w-7xl mx-auto p-4 sm:p-6 space-y-5">
        
        {/* Row 1: KPI Stats Panel */}
        <StatsGrid stats={stats} />

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-5">
          
          {/* Central processing and list zone: Width 3/4 on large screens */}
          <div className="lg:col-span-3 space-y-5 flex flex-col">
            
            {/* Row 2: Drag and drop files upload view */}
            <UploadSection onUploadSuccess={refreshData} />

            {/* Row 3: Standard File viewer matrix list with live polling progress indicators */}
            <InvoiceTable
              files={files}
              onSelectFile={(f) => setActiveFile(f)}
              onReprocess={handleReprocessFile}
              onDownload={handleDownloadFile}
              onClearFiles={handleClearAll}
              search={search}
              setSearch={setSearch}
              statusFilter={statusFilter}
              setStatusFilter={setStatusFilter}
            />

          </div>

          {/* Right sidebar workspace: Configurations and historic items: Width 1/4 */}
          <div className="space-y-5">
            
            {/* Accent setting options container */}
            <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-850 rounded-xl p-5 shadow-xs">
              <h3 className="text-xs font-bold text-zinc-900 dark:text-zinc-150 uppercase tracking-tight flex items-center gap-2 border-b border-zinc-150 dark:border-zinc-800 pb-3 mb-4">
                <Settings className="w-4 h-4 text-zinc-500" />
                Opções de Saída
              </h3>
              
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-0.5">
                    <label className="text-xs font-semibold text-zinc-805 dark:text-zinc-250 block">Desativar Acentos</label>
                    <span className="text-[10px] text-zinc-400 dark:text-zinc-500 leading-relaxed block">
                      Remove caracteres acentuados do arquivo final (ex: 'JOSÉ' se torna 'JOSE').
                    </span>
                  </div>
                  
                  <button
                    onClick={handleToggleAccents}
                    id="toggle-keep-accents"
                    className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 focus:outline-none ${
                      !keepAccents ? "bg-indigo-600" : "bg-zinc-250 dark:bg-zinc-700"
                    }`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-xs ring-0 transition duration-200 ease-in-out ${
                        !keepAccents ? "translate-x-4" : "translate-x-0"
                      }`}
                    />
                  </button>
                </div>

                <div className="p-3 bg-zinc-50 dark:bg-zinc-950/20 rounded-lg text-[10px] text-zinc-450 leading-relaxed border border-zinc-150 dark:border-zinc-850">
                  <span className="font-semibold text-zinc-650 dark:text-zinc-350 block mb-1">Padrão de Nome Obrigatório:</span>
                  <code className="text-indigo-650 dark:text-indigo-400 font-mono block break-all">
                    EMITENTE - DESTINATÁRIO - NUMERONFE - DATA.pdf
                  </code>
                </div>
              </div>
            </div>

            {/* Historic lists logging panel */}
            <HistorySidebar history={history} onClearAll={handleClearAll} />

          </div>

        </div>

      </main>

      {/* Popups overlay active: Manual dual correction screen */}
      {activeFile && (
        <CorrectionPane
          file={activeFile}
          onClose={() => setActiveFile(null)}
          onSave={handleSaveCorrection}
          onReprocess={handleReprocessFile}
        />
      )}

      {/* Beautiful custom confirmation modal */}
      <ConfirmModal
        isOpen={showClearConfirm}
        title="Confirmar Limpeza"
        message="Atenção! Você deseja limpar todos os registros e cache de arquivos físicos locais? Essa ação é irreversível."
        confirmText="Limpar registros"
        cancelText="Voltar"
        onConfirm={handleConfirmClearAll}
        onCancel={() => setShowClearConfirm(false)}
      />

      {/* Floating footer watermark */}
      <footer className="py-5 text-center text-[10px] text-zinc-450 border-t border-zinc-150 dark:border-zinc-850 bg-white dark:bg-zinc-900/50 mt-auto">
        Fiscal Rename &copy; 2026 • Projetado para alta fidelidade e correção manual instantânea.
      </footer>
    </div>
  );
}
