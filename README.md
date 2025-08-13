# Sistema CGM-E - Controladoria Geral do Município

## 📋 Visão Geral

O **Sistema CGM-E** é uma solução completa para gestão e controle de processos administrativos da Controladoria Geral do Município, desenvolvido para atender às necessidades específicas de controle interno, transparência e eficiência administrativa.

## 🎯 Objetivos do Sistema

- **Centralizar** o controle de processos administrativos
- **Automatizar** a numeração de documentos (exceto processos)
- **Padronizar** fluxos de trabalho e procedimentos
- **Garantir** rastreabilidade e auditoria completa
- **Facilitar** a gestão de prazos e alertas
- **Integrar** todos os módulos de controle interno

## 🏗️ Arquitetura do Sistema

### Módulos Principais

1. **📁 Processos** - Numeração manual com validação de duplicidade
2. **📝 Pareceres** - Numeração automática com assinatura digital
3. **📋 Execução Contratual** - Controle completo de contratos e pagamentos
4. **🤝 Convênios/Terceiro Setor** - Gestão de parcerias e prestação de contas
5. **⚖️ TCE/PA** - Tomadas de Contas Especiais e Processos Administrativos
6. **📄 Documentos Oficiais** - Emissão de ofícios, portarias e normativos
7. **📊 Relatórios** - Dashboards e exportações personalizadas
8. **🔍 Busca Avançada** - Localização rápida de registros

### Características Técnicas

- **Database**: PostgreSQL com Prisma ORM
- **Numeração**: Manual para Processos, Automática para demais módulos
- **Auditoria**: Log completo de todas as ações
- **Anexos**: Sistema robusto de upload e gestão de arquivos
- **Alertas**: Notificações automáticas de prazos e pendências
- **Permissões**: Controle granular por perfil de usuário

## 📊 Schema do Banco de Dados

O sistema utiliza um schema Prisma robusto com as seguintes entidades principais:

### Entidades Core
- `Usuario` - Gestão de usuários e permissões
- `Processo` - Processos com numeração manual
- `Parecer` - Pareceres com numeração automática
- `Contrato` - Contratos e execução contratual
- `Convenio` - Convênios e terceiro setor
- `TCE` - Tomadas de contas especiais
- `DocumentoOficial` - Documentos oficiais

### Entidades de Apoio
- `Anexo` - Sistema de arquivos
- `LogAuditoria` - Trilha de auditoria
- `Alerta` - Sistema de notificações
- `ConfiguracaoSistema` - Configurações globais

### Relacionamentos
- **1:N** - Usuário → Documentos criados
- **1:N** - Processo → Pareceres
- **1:N** - Contrato → Empenhos/Notas Fiscais
- **1:N** - Convênio → Etapas de Prestação
- **Polimórfico** - Anexos → Qualquer entidade

## 🎨 Experiência do Usuário (UX)

### Fluxo Principal
1. **Login** → Autenticação segura
2. **Dashboard** → Visão geral com indicadores
3. **Módulos** → Acesso direto às funcionalidades
4. **Formulários** → Interface intuitiva e validações
5. **Anexos** → Upload simplificado
6. **Alertas** → Notificações contextuais
7. **Relatórios** → Exportação e visualização

### Diferenciação de Numeração
- **Processos**: Usuário informa o número manualmente
- **Demais módulos**: Sistema gera numeração automática sequencial

### Validações e Controles
- Verificação de duplicidade em processos
- Campos obrigatórios com feedback visual
- Controle de permissões por perfil
- Assinatura digital integrada

## 📁 Estrutura de Arquivos

```
CGM-E/
├── schema.prisma              # Schema do banco de dados
├── fluxo-ux-completo.md      # Documentação do fluxo UX
├── README.md                  # Este arquivo
└── [outros arquivos do projeto]
```

## 🚀 Como Usar

### Pré-requisitos
- Node.js 18+
- PostgreSQL 14+
- Prisma CLI

### Instalação

1. **Clone o repositório**
```bash
git clone [url-do-repositorio]
cd CGM-E
```

2. **Instale as dependências**
```bash
npm install
```

3. **Configure o banco de dados**
```bash
# Configure a variável DATABASE_URL no .env
echo "DATABASE_URL=postgresql://usuario:senha@localhost:5432/cgm_e" > .env
```

4. **Execute as migrações**
```bash
npx prisma migrate dev
```

5. **Gere o cliente Prisma**
```bash
npx prisma generate
```

6. **Inicie o sistema**
```bash
npm run dev
```

## 👥 Perfis de Usuário

### ADMINISTRADOR
- Acesso completo ao sistema
- Gestão de usuários e configurações
- Relatórios gerenciais

### CONTROLADOR
- Criação e edição de todos os documentos
- Emissão de pareceres
- Assinatura digital

### ANALISTA
- Criação de processos e documentos
- Consulta a relatórios
- Anexação de documentos

### CONSULTA
- Visualização de documentos
- Geração de relatórios básicos
- Busca e consulta

## 🔒 Segurança e Auditoria

### Controles de Segurança
- Autenticação obrigatória
- Controle de sessão
- Validação de permissões
- Criptografia de senhas

### Trilha de Auditoria
- Log de todas as ações (CREATE, UPDATE, DELETE, VIEW)
- Registro de IP e User-Agent
- Histórico de alterações com dados anteriores e novos
- Rastreabilidade completa por usuário

## 📈 Indicadores e Alertas

### Tipos de Alertas
- **Prazo Vencendo** - 7 dias antes do vencimento
- **Prazo Vencido** - Após a data limite
- **Documento Pendente** - Aguardando ação
- **Aprovação Necessária** - Requer validação

### Prioridades
- 🔴 **Crítica** - Ação imediata necessária
- 🟡 **Alta** - Atenção prioritária
- 🟢 **Média** - Acompanhamento normal
- ⚪ **Baixa** - Informativo

## 📊 Relatórios Disponíveis

- **Processos por Status** - Distribuição por situação
- **Pareceres Emitidos** - Produtividade por período
- **Contratos Vigentes** - Situação contratual
- **Convênios em Andamento** - Status de prestação de contas
- **Prazos Vencidos** - Pendências críticas
- **Documentos Emitidos** - Produção documental

## 🛠️ Tecnologias Utilizadas

- **Backend**: Node.js, Prisma ORM
- **Database**: PostgreSQL
- **Frontend**: [A definir - React/Next.js recomendado]
- **Autenticação**: JWT ou similar
- **Upload**: Multer ou similar
- **PDF**: PDFKit ou similar
- **Assinatura Digital**: ICP-Brasil compatível

## 📞 Suporte

Para dúvidas, sugestões ou problemas:
- **Email**: [email-suporte]
- **Telefone**: [telefone-suporte]
- **Documentação**: Consulte os arquivos `.md` do projeto

---

## 📄 Licença

Este sistema foi desenvolvido especificamente para a Controladoria Geral do Município e está sujeito às políticas internas da organização.

---

**Desenvolvido com ❤️ para a Controladoria Geral do Município**  
*Versão 1.0 - 2024*