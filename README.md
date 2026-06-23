# Fiscal Rename 📄⚡

O **Fiscal Rename** é uma aplicação web de nível empresarial projetada para automatizar o processamento, extração de dados e padronização de nomenclatura de Notas Fiscais Eletrônicas brasileiras (NFes) a partir de arquivos PDF — sejam eles nativos digitais ou documentos escaneados de baixa qualidade (via OCR multimodal acelerado por IA).

A aplicação conta com um painel administrativo rico, monitoramento e controle de progresso em tempo real, visualização lado a lado e uma inovadora tela de correção manual unificada onde você pode revisar e ajustar as NFes visualizando o PDF em tempo real.

---

## 🚀 Funcionalidades Principais

1. **Dashboard de Monitoramento**:
   - Totalizadores de arquivos submetidos, processados, em processamento e erro.
   - Gráfico de pizza/indicador de taxa de sucesso e cálculo de tempo médico de processamento de lote por IA.
2. **Importador Inteligente Multimodal**:
   - Arrastar e soltar (Drag and Drop), carregador de múltiplos arquivos individuais, e **seletor de diretórios/pastas completas**.
   - Lê PDFs eletrônicos digitais diretamente e aplica Visão Computacional (OCR) em PDFs escaneados utilizando o modelo de linguagem **Gemini 3.5 Flash** server-side.
3. **Extração de Alta Precisão**:
   - **Emitente**: Razão Social reduzida contendo o primeiro nome comercial identitário, limpando termos corporativos (LTDA, S/A, ME, EIRELI, etc).
   - **Destinatário**: Nome completo completo, sem abreviações.
   - **Número NFe**: Apenas caracteres numéricos eliminando rigorosamente qualquer zero à esquerda.
   - **Data**: Formato padronizado brasileiro `DD-MM-AAAA`.
4. **Renomeação Padronizada Obrigatória**:
   - Formato estrito: `EMITENTE - DESTINATARIO - NUMERONFE - DATA.pdf`.
   - Limpeza automática de caracteres inválidos impedindo conflitos no sistema operacional (`\ / : * ? " < > |`).
   - Opção configurável de **Manter ou Remover Acentos** em tempo de execução via menu lateral de configurações.
5. **Painel de Controle e Busca**:
   - Filtro de arquivos por status de processamento.
   - Busca em tempo real sobre emitente, destinatário, número da nota e nome físico original.
   - Ações unitárias: Visualizar e Corrigir, Reprocessar por IA individualmente, baixar arquivo padronizado.
6. **Tela de Correção Lado a Lado (Double-Pane)**:
   - Esquerda: Visualizador embutido e nativo do documento PDF temporário em cache.
   - Direita: Campos de dados extraídos cominputs totalmente editáveis para refinamento humano imediato e botão para disparar reprocessamento rápido.
7. **Empacotador ZIP de Lotes**:
   - Gera um arquivo `.zip` estruturado perfeitamente conforme solicitado:
     - `/processados/` – PDFs cujos dados foram obtidos e renomeados corretamente.
     - `/erros/` – PDFs com falhas originais armazenados em cache preservado (Garantia de que você **nunca perderá arquivos enviados**).
     - `relatorio.csv` – Planilha contendo o inventário analítico de todo o lote: `Arquivo Original;Novo Nome;Status;Motivo Erro`.
8. **Histórico de Lotes**:
   - Persistência e visão histórica de lotes anteriores com datas, volumes, contagens, velocidade média e conta de usuário executora.

---

## 🛠️ Stack Tecnológica

- **Frontend**: React 19, TypeScript, Tailwind CSS, Lucide Icons para componentes visuais.
- **Backend**: Node.js com Express e TSX, Multer para parsing de upload de formulários e streams, AdmZip para consolidação de download compactado.
- **IA/OCR Engine**: SDK Oficial `@google/genai` utilizando o modelo `gemini-3.5-flash` habilitado para interpretar e processar visualmente documentos PDF diretamente.
- **Segurança**: Chave GEMINI_API_KEY executada estritamente no lado do servidor, impedindo vazamentos para o browser.

---

## 📋 Configuração de Ambiente

Para rodar o projeto localmente, você deve duplicar o arquivo `.env.example` para `.env` e preencher as especificações:

```env
# Chave de acesso oficial da API do Gemini obtida na Google AI Studio.
# Configure nos Secrets do painel da plataforma ou localmente no .env
GEMINI_API_KEY="SUA_CHAVE_AQUI"
```

---

## 💻 Instruções para Execução Local

### Pré-requisitos
1. **Node.js** v18 ou superior instalado.
2. **NPM** instalado.

### Passo a Passo

1. **Instalar Dependências**:
   ```bash
   npm install
   ```

2. **Iniciar em modo de Desenvolvimento** (Full-Stack Express + Vite HMR integrado):
   ```bash
   npm run dev
   ```
   *Acesse em [http://localhost:3000](http://localhost:3000).*

3. **Construir para Produção**:
   Compila o bundle estático do React para `/dist` e empacota o backend TypeScript em um único arquivo de distribuição CJS otimizado para o container no arquivo `/dist/server.cjs`:
   ```bash
   npm run build
   ```

4. **Rodar em Produção**:
   ```bash
   npm run start
   ```

---

## 🐳 Docker (Opcional)

Se preferir rodar através de Containers isolados, utilize as instruções a seguir:

1. **Compilar a Imagem**:
   ```bash
   docker build -t fiscal-rename .
   ```

2. **Executar o Container**:
   ```bash
   docker run -p 3000:3000 --env GEMINI_API_KEY="SUA_CHAVE_AQUI" fiscal-rename
   ```
