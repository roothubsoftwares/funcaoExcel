# Módulo de Importação/Exportação com IA (Multi-tenant)

Este é um módulo independente do sistema B2B responsável por orquestrar a importação flexível e escalável de dados, inicialmente focado em **Empresas** e **Contatos**.

## 🎯 Objetivo
Permitir que usuários façam upload de arquivos `.csv`, `.xlsx` e `.vcf` contendo dados desestruturados e mapeiem essas colunas para a taxonomia interna do sistema, auxiliado por sugestões inteligentes da Google Cloud Vertex AI.

## 🏗️ Arquitetura do Módulo

O módulo foi desenhado visando **Desacoplamento**, **Escalabilidade** e **Privacidade**:

1. **Upload**: Recebimento de arquivos de variados formatos.
2. **Streaming Parser**: O arquivo é lido em streams/chunks, garantindo que o navegador ou o servidor proxy não estoure consumo de memória (\`OOM\`) em planilhas com milhares de registros.
3. **Metadata Extraction**: Apenas os cabeçalhos (metadados estruturais) são extraídos do arquivo.
4. **AI Mapping**: Para garantir *segurança de PII (Personally Identifiable Information)*, os dados das linhas **nunca** chegam à IA. A Vertex AI recebe apenas a taxonomia interna e os metadados extraídos para sugerir quais colunas batem com quais chaves.
5. **Data Transformation**: De posse do mapeamento confirmado pelo usuário, os chunks passam pela transformação.
6. **Result**: É emitido um objeto `AIresult` estrito contendo os metadados, mapeamento, dados normatizados prontas para gravação e um relatório de saúde/validação dos dados. Sem side-effects no Banco de Dados nesta camada.

## 📂 Estrutura de Diretórios

\`\`\`text
src/modules/import-export/
├── components/          # Elementos da interface React (Upload, Mapeamento, Feedback)
├── core/
│   ├── ai/              # Integrações restritas com Vertex AI
│   ├── domain/          # Modelos de Domínio e Contratos (TypeScript stricts)
│   └── pipeline/        # Lógica de Parsing, Estações Streamadas
└── hooks/               # Custom Hooks para orquestração UX
\`\`\`

## ✅ Progresso

- [x] Definição de Tipagens Estritas (`types.ts`) e Arquitetura aprovadas.
- [ ] Setup do Repositório / Estrutura Inicial.
- [ ] Implementação de parsers assíncronos (Chunks).
- [ ] Conexão Vertex AI.
- [ ] Componentização React da Interface de Mapeamento.

---
*Módulo criado gerando foco em tipagem estrita e commits semânticos.*
