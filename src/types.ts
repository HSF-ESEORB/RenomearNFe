export type FileStatus = "waiting" | "processing" | "success" | "error";

export interface InvoiceData {
  emitente: string;
  destinatario: string;
  numeroNfe: string;
  dataEmissao: string; // DD-MM-YYYY
}

export interface NfeFile {
  id: string;
  originalName: string;
  newName: string;
  status: FileStatus;
  emitente: string;
  destinatario: string;
  numeroNfe: string;
  dataEmissao: string;
  errorReason: string | null;
  processingTime: number; // in milliseconds
  uploadedAt: string;
  processedAt: string | null;
  size: number;
}

export interface HistoryItem {
  id: string;
  processedAt: string;
  totalFiles: number;
  successCount: number;
  errorCount: number;
  averageTime: number;
  user: string;
}

export interface DashboardStats {
  totalCount: number;
  successCount: number;
  errorCount: number;
  successPercent: number;
  averageTime: number;
}

export interface RenameConfig {
  keepAccents: boolean;
}
