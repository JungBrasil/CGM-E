# 🚀 Migração para Supabase - Guia Completo

Este guia irá te ajudar a migrar seu sistema CGM-E do SQLite local para Supabase PostgreSQL.

## 📋 Pré-requisitos

- ✅ Conta no Supabase (você já tem)
- ✅ Projeto criado no Supabase
- ✅ Dados atuais no SQLite (`dev.db`)

## 🔧 Passo 1: Configurar Projeto no Supabase

### 1.1 Obter Informações do Projeto

1. Acesse [supabase.com](https://supabase.com) e faça login
2. Selecione seu projeto ou crie um novo
3. Vá em **Settings > Database**
4. Copie as seguintes informações:
   - **Project Reference** (ex: `abcdefghijklmnop`)
   - **Database Password** (a senha que você definiu)
   - **Region** (ex: `us-east-1`)

### 1.2 Strings de Conexão

Você precisará de duas strings de conexão:

**Transaction Pooler (para aplicação):**
```
postgres://postgres.[PROJECT-REF]:[PASSWORD]@aws-0-[REGION].pooler.supabase.com:6543/postgres?pgbouncer=true
```

**Direct Connection (para migrações):**
```
postgresql://postgres:[PASSWORD]@db.[PROJECT-REF].supabase.co:5432/postgres
```

## 🔧 Passo 2: Configurar Variáveis de Ambiente

### 2.1 Editar arquivo `.env`

Substitua as variáveis no arquivo `.env` com seus dados reais:

```env
# Supabase PostgreSQL - substitua pelos seus dados
DATABASE_URL="postgres://postgres.[SEU-PROJECT-REF]:[SUA-SENHA]@aws-0-[REGIAO].pooler.supabase.com:6543/postgres?pgbouncer=true"
DIRECT_URL="postgresql://postgres:[SUA-SENHA]@db.[SEU-PROJECT-REF].supabase.co:5432/postgres"
```

**Exemplo com dados reais:**
```env
DATABASE_URL="postgres://postgres.abcdefghijklmnop:MinhaSenh@123@aws-0-us-east-1.pooler.supabase.com:6543/postgres?pgbouncer=true"
DIRECT_URL="postgresql://postgres:MinhaSenh@123@db.abcdefghijklmnop.supabase.co:5432/postgres"
```

## 🔧 Passo 3: Executar Migração

### 3.1 Parar Servidores

Primeiro, pare todos os servidores em execução para evitar conflitos:

```bash
# Pare o backend e frontend se estiverem rodando
# Use Ctrl+C nos terminais ou pare via IDE
```

### 3.2 Exportar Dados do SQLite

```bash
# Exportar dados atuais do SQLite
node migrate-to-supabase.js export
```

Este comando criará um arquivo `sqlite-export.json` com todos os seus dados.

### 3.3 Aplicar Schema no Supabase

```bash
# Gerar cliente Prisma atualizado
npx prisma generate

# Aplicar migrações no Supabase
npx prisma migrate deploy

# Ou usar db push se preferir
npx prisma db push
```

### 3.4 Importar Dados para Supabase

```bash
# Importar dados para Supabase
node migrate-to-supabase.js import
```

### 3.5 Migração Completa (Opcional)

Para fazer tudo de uma vez:

```bash
# Exporta do SQLite e importa para Supabase
node migrate-to-supabase.js full
```

## 🔧 Passo 4: Verificar Migração

### 4.1 Testar Conexão

```bash
# Testar conexão com Supabase
npx prisma studio
```

O Prisma Studio deve abrir mostrando seus dados no Supabase.

### 4.2 Iniciar Aplicação

```bash
# Terminal 1: Backend
npm run dev

# Terminal 2: Frontend
cd cgm-e-frontend
npm run dev
```

### 4.3 Verificar Funcionalidades

- ✅ Login de usuários
- ✅ Listagem de processos
- ✅ Cadastro de secretarias
- ✅ Todas as funcionalidades existentes

## 🎯 Passo 5: Dashboard Supabase

### 5.1 Acessar Dashboard

1. Vá para [supabase.com](https://supabase.com)
2. Acesse seu projeto
3. Explore as abas:
   - **Table Editor**: Visualizar/editar dados
   - **SQL Editor**: Executar queries
   - **Database**: Configurações e métricas
   - **Auth**: Gerenciar autenticação (futuro)

### 5.2 Funcionalidades Extras

- 📊 **Métricas em tempo real**
- 🔍 **Query Performance**
- 📝 **Logs detalhados**
- 🔐 **Row Level Security (RLS)**
- 🌐 **APIs REST/GraphQL automáticas**

## 🚨 Solução de Problemas

### Erro de Conexão

```bash
# Verificar se as variáveis estão corretas
echo $DATABASE_URL
echo $DIRECT_URL

# Testar conexão direta
npx prisma db pull
```

### Erro de Migração

```bash
# Reset do banco (CUIDADO: apaga dados)
npx prisma migrate reset

# Aplicar migrações novamente
npx prisma migrate deploy
```

### Dados Não Aparecem

1. Verifique se a importação foi bem-sucedida
2. Confirme as tabelas no Supabase Dashboard
3. Execute queries de teste no SQL Editor

## 📦 Backup e Segurança

### Manter Backup SQLite

```bash
# Fazer backup do SQLite antes da migração
cp dev.db dev.db.backup
cp prisma/dev.db prisma/dev.db.backup
```

### Configurar Backups Automáticos

O Supabase faz backups automáticos, mas você pode:

1. Configurar backups adicionais
2. Exportar dados periodicamente
3. Usar Point-in-Time Recovery (planos pagos)

## 🎉 Benefícios Pós-Migração

- ✅ **Banco na nuvem** - acessível de qualquer lugar
- ✅ **Backups automáticos** - dados seguros
- ✅ **Escalabilidade** - cresce com seu sistema
- ✅ **Dashboard visual** - gerenciamento fácil
- ✅ **APIs automáticas** - integração simplificada
- ✅ **Monitoramento** - métricas em tempo real
- ✅ **Colaboração** - múltiplos desenvolvedores

## 📞 Suporte

Se encontrar problemas:

1. Verifique os logs do console
2. Consulte a documentação do Supabase
3. Verifique as configurações de rede/firewall
4. Teste as strings de conexão

---

**🚀 Boa migração! Seu sistema CGM-E estará muito mais robusto com Supabase!**