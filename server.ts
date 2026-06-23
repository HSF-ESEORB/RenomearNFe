import express, { Request, Response } from "express";
import path from "path";
import fs from "fs";
import multer from "multer";
import AdmZip from "adm-zip";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";
import { createServer as createViteServer } from "vite";

dotenv.config();

const app = express();
const PORT = 3000;

// Set up workspace directories for database and uploads caching
const DATA_DIR = path.join(process.cwd(), "data");
const UPLOADS_DIR = path.join(DATA_DIR, "uploads");
const DB_FILE = path.join(DATA_DIR, "db.json");

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

// Database initial state structures
interface FileDB {
  files: any[];
  history: any[];
  config: {
    keepAccents: boolean;
  };
}

const defaultDB: FileDB = {
  files: [],
  history: [
    {
      id: "hist_1",
      processedAt: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
      totalFiles: 3,
      successCount: 3,
      errorCount: 0,
      averageTime: 2150,
      user: "heliofilholoko@gmail.com"
    }
  ],
  config: {
    keepAccents: true
  }
};

// Database safety loader/writer
function loadDB(): FileDB {
  if (!fs.existsSync(DB_FILE)) {
    fs.writeFileSync(DB_FILE, JSON.stringify(defaultDB, null, 2), "utf8");
    return defaultDB;
  }
  try {
    const data = fs.readFileSync(DB_FILE, "utf8");
    return JSON.parse(data);
  } catch (err) {
    console.error("Failed to parse database, resetting to default:", err);
    return defaultDB;
  }
}

function saveDB(db: FileDB) {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), "utf8");
  } catch (err) {
    console.error("Failed to write database file:", err);
  }
}

// Ensure database file is generated immediately
loadDB();

// Mutex or local client instance for Gemini
let aiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("A chave GEMINI_API_KEY está ausente nos segredos do sistema. Configure-a no menu Secrets.");
    }
    aiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build"
        }
      }
    });
  }
  return aiClient;
}

// Normalize accents from characters if requested
function normalizeAccents(text: string): string {
  return text.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

// Rename constructor satisfying the mandatory standard:
// EMITENTE - DESTINATARIO - NUMERONFE - DATA.pdf
function generateRenameString(
  emitente: string,
  destinatario: string,
  numeroNfe: string,
  dataEmissao: string,
  keepAccents: boolean
): string {
  let em = emitente.trim();
  let dest = destinatario.trim();
  let num = numeroNfe.trim();
  let dt = dataEmissao.trim();

  // Standard string
  let format = `${em} - ${dest} - ${num} - ${dt}`;

  if (!keepAccents) {
    format = normalizeAccents(format);
  }

  // Clean characters invalid for operating systems: \ / : * ? " < > |
  let cleaned = format.replace(/[\\/:*?"<>|]/g, "");
  
  // Convert duplicate spaces
  cleaned = cleaned.replace(/\s+/g, " ");

  // Limit file name length (e.g. max 150 chars + extension)
  if (cleaned.length > 150) {
    cleaned = cleaned.substring(0, 150).trim();
  }

  return cleaned + ".pdf";
}

// Setup Multer storage
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, UPLOADS_DIR);
  },
  filename: (req, file, cb) => {
    // Save with unique id to prevent collision but keep original extension
    const fileId = "file_" + Date.now() + "_" + Math.floor(Math.random() * 1000000);
    cb(null, `${fileId}.pdf`);
  }
});
const upload = multer({ storage });

// Body parsers
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Express API Router
app.get("/api/config", (req: Request, res: Response) => {
  const db = loadDB();
  res.json(db.config);
});

app.post("/api/config", (req: Request, res: Response) => {
  const db = loadDB();
  const { keepAccents } = req.body;
  if (typeof keepAccents === "boolean") {
    db.config.keepAccents = keepAccents;
  }
  // Update newName for all processed files if the user triggers config change
  db.files = db.files.map((f) => {
    if (f.status === "success") {
      f.newName = generateRenameString(f.emitente, f.destinatario, f.numeroNfe, f.dataEmissao, db.config.keepAccents);
    }
    return f;
  });
  saveDB(db);
  res.json({ success: true, config: db.config });
});

// Get files with optional filters and search
app.get("/api/files", (req: Request, res: Response) => {
  const db = loadDB();
  const search = (req.query.search as string || "").toLowerCase();
  const status = req.query.status as string || "";

  let filtered = db.files;

  if (search) {
    filtered = filtered.filter(
      (f) =>
        f.originalName.toLowerCase().includes(search) ||
        f.newName.toLowerCase().includes(search) ||
        f.emitente.toLowerCase().includes(search) ||
        f.destinatario.toLowerCase().includes(search) ||
        f.numeroNfe.includes(search)
    );
  }

  if (status && status !== "all") {
    filtered = filtered.filter((f) => f.status === status);
  }

  res.json(filtered);
});

// Service specific file view on left panel (inline embed)
app.get("/api/files/:id/view", (req: Request, res: Response) => {
  const db = loadDB();
  const file = db.files.find((f) => f.id === req.params.id);
  if (!file) {
    res.status(404).send("Arquivo não encontrado.");
    return;
  }
  const filePath = path.join(UPLOADS_DIR, `${file.id}.pdf`);
  if (!fs.existsSync(filePath)) {
    res.status(404).send("Arquivo físico não foi encontrado em cache.");
    return;
  }
  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", "inline");
  res.sendFile(filePath);
});

// Download transformed named PDF
app.get("/api/files/:id/download", (req: Request, res: Response) => {
  const db = loadDB();
  const file = db.files.find((f) => f.id === req.params.id);
  if (!file) {
    res.status(404).send("Arquivo não encontrado.");
    return;
  }
  const filePath = path.join(UPLOADS_DIR, `${file.id}.pdf`);
  if (!fs.existsSync(filePath)) {
    res.status(404).send("Arquivo físico ausente.");
    return;
  }
  const downloadName = file.status === "success" ? file.newName : file.originalName;
  res.download(filePath, downloadName);
});

// API Dashboard KPIs
app.get("/api/stats", (req: Request, res: Response) => {
  const db = loadDB();
  const files = db.files;
  const totalCount = files.length;
  const successCount = files.filter((f) => f.status === "success").length;
  const errorCount = files.filter((f) => f.status === "error").length;
  const successPercent = totalCount > 0 ? Math.round((successCount / totalCount) * 100) : 100;
  
  const processedSuccess = files.filter((f) => f.status === "success" && f.processingTime > 0);
  const averageTime =
    processedSuccess.length > 0
      ? Math.round(processedSuccess.reduce((acc, f) => acc + f.processingTime, 0) / processedSuccess.length)
      : 0;

  res.json({
    totalCount,
    successCount,
    errorCount,
    successPercent,
    averageTime
  });
});

// API History list
app.get("/api/history", (req: Request, res: Response) => {
  const db = loadDB();
  res.json(db.history);
});

// Force deletion / reset
app.post("/api/files/clear", (req: Request, res: Response) => {
  const db = loadDB();
  // Delete actual files on disk
  db.files.forEach((f) => {
    const filePath = path.join(UPLOADS_DIR, `${f.id}.pdf`);
    if (fs.existsSync(filePath)) {
      try {
        fs.unlinkSync(filePath);
      } catch (e) {
        console.error("Cleanup error:", e);
      }
    }
  });
  db.files = [];
  saveDB(db);
  res.json({ success: true });
});

// Global sequential lock chain to absolute prevent concurrent Gemini API calls
let geminiLockPromise: Promise<void> = Promise.resolve();

// Handle pdf parsing with Gemini (Lazy Initialize)
async function processNfeWithGemini(fileId: string): Promise<any> {
  const db = loadDB();
  const fileIndex = db.files.findIndex((f) => f.id === fileId);
  if (fileIndex === -1) throw new Error("Documento não encontrado na memória.");

  const fileItem = db.files[fileIndex];
  const filePath = path.join(UPLOADS_DIR, `${fileId}.pdf`);

  if (!fs.existsSync(filePath)) {
    throw new Error(`Arquivo temporário correspondente ausente em disco.`);
  }

  const startTime = Date.now();

  // Enqueue this request in the global sequential queue
  const currentLock = geminiLockPromise;
  let resolveLock: () => void = () => {};
  geminiLockPromise = new Promise((resolve) => {
    resolveLock = resolve;
  });

  try {
    await currentLock;
    // Add small cooldown gap to avoid immediate consecutive requests overloading rate bounds
    await new Promise((resolve) => setTimeout(resolve, 800));
  } catch (e) {
    // Ignore any errors from previous tasks in the chain
  }

  try {
    // Read PDF file into Base64 format
    const fileBytes = fs.readFileSync(filePath);
    const pdfBase64 = fileBytes.toString("base64");

    const ai = getGeminiClient();

    const prompt = `Você é um leitor inteligente de Notas Fiscais eletrônicas (NFe) brasileiras de altíssima precisão.
Sua tarefa é analisar o documento PDF fornecido e extrair textualmente ou via OCR os seguintes dados, de acordo com as regras restritas:

Regras de Extração e Padronização:
1. Emitente:
   - Extraia a Razão Social ou Nome Fantasia completo do EMITENTE da nota (o vendedor).
   - Utilize apenas o primeiro termo comercial ou nome próprio identitário relevante.
   - Remova termos organizacionais, corporativos e palavras irrelevantes corporativas em maiúsculas ou minúsculas como: "LTDA", "SA", "S.A.", "ME", "EIRELI", "DO BRASIL", "INDUSTRIA", "COMERCIO", "CONSTRUCOES", "SERVICOS", "IMPORTACAO", "EXPORTACAO", "DISTRIBUIDORA", "LOGISTICA", "BRASIL", "S/A", "A", "DE", "DA", "DO".
   - Por exemplo: "AGREX DO BRASIL LTDA" -> "AGREX"; "AUTO POSTO SHELL SILVA LTDA" -> "AUTO POSTO SHELL" ou "SHELL", capture a identidade principal comercial do emitente.
2. Destinatário:
   - Extraia o nome completo do DESTINATÁRIO (comprador, cliente, tomador).
   - OBRIGATORIAMENTE NÃO abreviar nada. Preserve o nome completo.
3. Número NFe:
   - Extraia o número da nota fiscal (geralmente sob rótulos como "NÚMERO", "Nº", "NF-e", "Número da Nota").
   - Colete exclusivamente os dígitos numéricos, excluindo pontos, barras ou letras.
   - Remova rigorosamente todos os "zeros à esquerda". Ex: se for "000230504" ou "000.023.050", deve sair apenas "230504" ou "23050".
4. Data emissão:
   - Localize a data de emissão do documento.
   - Converta obrigatoriamente para o formato rigoroso brasileiro DD-MM-AAAA (ex: '11/06/2026' ou '2026-06-11' torna-se '11-06-2026'). Utilize hífen '-' como separador.

Se você não conseguir localizar algum campo crucial por qualquer motivo, preencha o campo com string vazia e marque "success" como falso com um motivo em "errorReason".`;

    let response: any = null;
    const attempts = 6;
    const baseDelay = 1500;
    let lastError: any = null;

    for (let attempt = 1; attempt <= attempts; attempt++) {
      try {
        // Toggle primarily between gemini-3.5-flash and gemini-3.1-flash-lite under overload
        let selectedModel = "gemini-3.5-flash";
        if (attempt === 2 || attempt === 4 || attempt === 6) {
          selectedModel = "gemini-3.1-flash-lite";
        }

        console.log(`[Gemini] Tentativa ${attempt}/${attempts} utilizando o modelo ${selectedModel} para o arquivo ${fileId}...`);
        
        response = await ai.models.generateContent({
          model: selectedModel,
          contents: [
            {
              inlineData: {
                data: pdfBase64,
                mimeType: "application/pdf"
              }
            },
            {
              text: prompt
            }
          ],
          config: {
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                emitente: { type: Type.STRING, description: "Primeiro nome comercial reduzido do emitente limpo" },
                destinatario: { type: Type.STRING, description: "Nome completo do destinatário sem abreviações" },
                numeroNfe: { type: Type.STRING, description: "Apenas dígitos do número da nota, excluindo zeros à esquerda" },
                dataEmissao: { type: Type.STRING, description: "Data no formato DD-MM-AAAA com hífens" },
                success: { type: Type.BOOLEAN, description: "Falso se campos obrigatórios falharem" },
                errorReason: { type: Type.STRING, description: "Explicação em português se houver erro ou dúvida" }
              },
              required: ["emitente", "destinatario", "numeroNfe", "dataEmissao", "success"]
            }
          }
        });
        
        break; // Sucesso, sai do loop
      } catch (err: any) {
        lastError = err;
        console.warn(`[Gemini API Warning] Tentativa ${attempt} falhou para o arquivo ${fileId}:`, err.message || err);
        if (attempt < attempts) {
          // Dynamic exponential backoff with high jitter to resolve temporary 503 unavailability
          let backoffTime = baseDelay * Math.pow(2.5, attempt - 1) + Math.random() * 1000;
          
          // If we see high demand / unavailable errors, double the backoff time to ensure proper decompression of server requests
          const errMsg = String(err.message || "").toLowerCase();
          if (errMsg.includes("503") || errMsg.includes("demand") || errMsg.includes("unavailable") || errMsg.includes("busy")) {
            console.log(`[Gemini API Backoff] Alto volume/503 detectado. Incrementando tempo de resfriamento.`);
            backoffTime = (backoffTime * 1.5) + 1500;
          }
          
          console.log(`[Gemini API Backoff] Aguardando ${Math.round(backoffTime)}ms antes da tentativa ${attempt + 1}...`);
          await new Promise((resolve) => setTimeout(resolve, backoffTime));
        }
      }
    }

    if (!response) {
      throw lastError || new Error("Falha ao se comunicar com a API do Gemini após múltiplas tentativas.");
    }

    const valText = response.text || "{}";
    const dataResponse = JSON.parse(valText);

    const checkDB = loadDB();
    const currFile = checkDB.files.find((f) => f.id === fileId);

    if (currFile) {
      if (dataResponse.success && dataResponse.emitente && dataResponse.destinatario && dataResponse.numeroNfe && dataResponse.dataEmissao) {
        currFile.emitente = dataResponse.emitente;
        currFile.destinatario = dataResponse.destinatario;
        currFile.numeroNfe = dataResponse.numeroNfe.replace(/^0+/, ""); // double safety for leading zeros
        currFile.dataEmissao = dataResponse.dataEmissao;
        currFile.status = "success";
        currFile.errorReason = null;
        currFile.newName = generateRenameString(
          currFile.emitente,
          currFile.destinatario,
          currFile.numeroNfe,
          currFile.dataEmissao,
          checkDB.config.keepAccents
        );
      } else {
        currFile.status = "error";
        currFile.errorReason = dataResponse.errorReason || "Falta de dados essenciais no PDF.";
        currFile.emitente = dataResponse.emitente || "";
        currFile.destinatario = dataResponse.destinatario || "";
        currFile.numeroNfe = dataResponse.numeroNfe || "";
        currFile.dataEmissao = dataResponse.dataEmissao || "";
      }
      currFile.processingTime = Date.now() - startTime;
      currFile.processedAt = new Date().toISOString();
      saveDB(checkDB);
    }
  } catch (err: any) {
    console.error("Gemini NFe extraction failed for file " + fileId, err);
    const checkDB = loadDB();
    const currFile = checkDB.files.find((f) => f.id === fileId);
    if (currFile) {
      currFile.status = "error";
      currFile.errorReason = err.message || "Erro de conexão API ou dados corrompidos";
      currFile.processingTime = Date.now() - startTime;
      currFile.processedAt = new Date().toISOString();
      saveDB(checkDB);
    }
  } finally {
    resolveLock(); // Certifica a liberação do lock para o próximo item enfileirado
  }
}

// Bulk history aggregator after batch complete
function aggregateHistory(totalFiles: number, successCount: number, errorCount: number, times: number[]) {
  const db = loadDB();
  const averageTime = times.length > 0 ? Math.round(times.reduce((a, b) => a + b, 0) / times.length) : 0;
  
  db.history.unshift({
    id: "hist_" + Date.now(),
    processedAt: new Date().toISOString(),
    totalFiles,
    successCount,
    errorCount,
    averageTime,
    user: "heliofilholoko@gmail.com"
  });
  
  // Cap history list size to 30
  if (db.history.length > 30) {
    db.history = db.history.slice(0, 30);
  }
  saveDB(db);
}

// Upload Files in batch or single endpoint
app.post("/api/upload", upload.array("files"), async (req: Request, res: Response) => {
  const reqFiles = req.files as Express.Multer.File[];
  if (!reqFiles || reqFiles.length === 0) {
    res.status(400).json({ error: "Nenhum arquivo enviado." });
    return;
  }

  const db = loadDB();
  const addedFiles: any[] = [];

  for (const file of reqFiles) {
    const fileId = path.basename(file.filename, ".pdf");
    const fileItem = {
      id: fileId,
      originalName: file.originalname,
      newName: file.originalname,
      status: "waiting" as const,
      emitente: "",
      destinatario: "",
      numeroNfe: "",
      dataEmissao: "",
      errorReason: null,
      processingTime: 0,
      uploadedAt: new Date().toISOString(),
      processedAt: null,
      size: file.size
    };
    db.files.unshift(fileItem);
    addedFiles.push(fileItem);
  }

  saveDB(db);

  // Trigger Asynchronous processing list task in background safely!
  // This allows instantaneous success responses to clients, enabling progress state bars.
  res.json({ success: true, files: addedFiles });

  // Initiate background processor task sequence
  (async () => {
    let successCount = 0;
    let errorCount = 0;
    const times: number[] = [];

    for (const f of addedFiles) {
      // Set to processing state
      const initialDB = loadDB();
      const dbFile = initialDB.files.find((x) => x.id === f.id);
      if (dbFile) {
        dbFile.status = "processing";
        saveDB(initialDB);
      }

      try {
        await processNfeWithGemini(f.id);
        const postDB = loadDB();
        const postFile = postDB.files.find((x) => x.id === f.id);
        if (postFile && postFile.status === "success") {
          successCount++;
          times.push(postFile.processingTime);
        } else {
          errorCount++;
        }
      } catch (e) {
        errorCount++;
      }
    }

    if (addedFiles.length > 0) {
      aggregateHistory(addedFiles.length, successCount, errorCount, times);
    }
  })();
});

// Manual correction save & force re-evaluation
app.post("/api/files/:id/update", (req: Request, res: Response) => {
  const { id } = req.params;
  const { emitente, destinatario, numeroNfe, dataEmissao } = req.body;

  if (!emitente || !destinatario || !numeroNfe || !dataEmissao) {
    res.status(400).json({ error: "Todos os campos de correção são obrigatórios para salvar." });
    return;
  }

  const db = loadDB();
  const file = db.files.find((f) => f.id === id);

  if (!file) {
    res.status(404).json({ error: "Arquivo correspondente não encontrado." });
    return;
  }

  file.emitente = emitente.trim();
  file.destinatario = destinatario.trim();
  // Strip left zeros for consistency
  file.numeroNfe = numeroNfe.trim().replace(/^0+/, "");
  file.dataEmissao = dataEmissao.trim();
  
  // Set successful fields status manually cleared
  file.status = "success";
  file.errorReason = null;
  file.newName = generateRenameString(file.emitente, file.destinatario, file.numeroNfe, file.dataEmissao, db.config.keepAccents);
  file.processedAt = new Date().toISOString();

  saveDB(db);

  res.json({ success: true, file });
});

// Reprocess Single PDF request
app.post("/api/files/:id/reprocess", async (req: Request, res: Response) => {
  const { id } = req.params;
  const db = loadDB();
  const file = db.files.find((f) => f.id === id);

  if (!file) {
    res.status(404).json({ error: "Arquivo correspondente não encontrado." });
    return;
  }

  file.status = "processing";
  file.errorReason = null;
  saveDB(db);

  // Return trigger acknowledged
  res.json({ success: true, file });

  // Run async
  (async () => {
    try {
      await processNfeWithGemini(id);
      const postDB = loadDB();
      const postFile = postDB.files.find((x) => x.id === id);
      if (postFile) {
        const successes = postFile.status === "success" ? 1 : 0;
        const failures = postFile.status === "error" ? 1 : 0;
        aggregateHistory(1, successes, failures, [postFile.processingTime]);
      }
    } catch (e) {
      console.error("Reprocessing hook failed:", e);
    }
  })();
});

// ZIP Batch Builder delivering path compliance of /processados, /erros, and relatorio.csv
app.get("/api/download-all", (req: Request, res: Response) => {
  const db = loadDB();
  const files = db.files;

  if (files.length === 0) {
    res.status(400).send("Nenhum arquivo encontrado para download.");
    return;
  }

  const zip = new AdmZip();

  // Create standard CSV columns headers string
  let csvContent = "\uFEFF"; // UTF-8 BOM
  csvContent += "Arquivo Original;Novo Nome;Status;Motivo Erro\n";

  files.forEach((file) => {
    const filePath = path.join(UPLOADS_DIR, `${file.id}.pdf`);
    
    // Add row to csv
    const rowOriginal = file.originalName.replace(/;/g, ",");
    const rowNew = (file.status === "success" ? file.newName : "").replace(/;/g, ",");
    const rowStatus = file.status;
    const rowReason = (file.errorReason || "").replace(/;/g, ",");
    csvContent += `"${rowOriginal}";"${rowNew}";"${rowStatus}";"${rowReason}"\n`;

    if (fs.existsSync(filePath)) {
      const fileBytes = fs.readFileSync(filePath);
      if (file.status === "success") {
        zip.addFile(`processados/${file.newName}`, fileBytes);
      } else {
        // Keep in errors section with original name to guarantee files are never lost
        zip.addFile(`erros/${file.originalName}`, fileBytes);
      }
    }
  });

  // Attach CSV report document at root
  zip.addFile("relatorio.csv", Buffer.from(csvContent, "utf8"));

  const zipBuffer = zip.toBuffer();
  const randomName = "FiscalRename_Lote_" + Date.now() + ".zip";

  res.setHeader("Content-Type", "application/zip");
  res.setHeader("Content-Disposition", `attachment; filename=${randomName}`);
  res.send(zipBuffer);
});

// Vite Middleware development and client page distribution
async function serveApp() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server is running at http://0.0.0.0:${PORT}`);
  });
}

serveApp();
