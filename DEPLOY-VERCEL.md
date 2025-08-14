# Deploy do Sistema CGM-E na Vercel

Este guia explica como fazer o deploy do sistema CGM-E na Vercel.

## 📋 Pré-requisitos

1. Conta no GitHub
2. Conta na Vercel (conectada ao GitHub)
3. Banco de dados PostgreSQL (recomendado: Supabase, Railway, ou Neon)

## 🚀 Passos para Deploy

### 1. Preparar o Repositório

```bash
# Fazer commit de todas as alterações
git add .
git commit -m "Preparar para deploy na Vercel"
git push origin main
```

### 2. Configurar Banco de Dados

#### Opção A: Supabase (Recomendado)
1. Acesse [supabase.com](https://supabase.com)
2. Crie um novo projeto
3. Copie a URL de conexão PostgreSQL

#### Opção B: Railway
1. Acesse [railway.app](https://railway.app)
2. Crie um novo projeto PostgreSQL
3. Copie a URL de conexão

#### Opção C: Neon
1. Acesse [neon.tech](https://neon.tech)
2. Crie um novo projeto
3. Copie a URL de conexão

### 3. Deploy na Vercel

1. Acesse [vercel.com](https://vercel.com)
2. Clique em "New Project"
3. Importe o repositório do GitHub
4. Configure as variáveis de ambiente:

```env
NODE_ENV=production
DATABASE_URL=sua-url-do-banco-postgresql
JWT_SECRET=sua-chave-jwt-super-secreta
CORS_ORIGIN=https://seu-projeto.vercel.app
SESSION_SECRET=sua-chave-de-sessao-secreta
```

5. Clique em "Deploy"

### 4. Configurar Banco de Dados

Após o primeiro deploy, execute as migrações:

```bash
# No terminal da Vercel ou localmente com a URL de produção
npx prisma migrate deploy
npx prisma db seed
```

## 🔧 Configurações Importantes

### Variáveis de Ambiente Obrigatórias

| Variável | Descrição | Exemplo |
|----------|-----------|----------|
| `DATABASE_URL` | URL do PostgreSQL | `postgresql://user:pass@host:5432/db` |
| `JWT_SECRET` | Chave para JWT | `minha-chave-super-secreta-123` |
| `NODE_ENV` | Ambiente | `production` |
| `CORS_ORIGIN` | Domínio permitido | `https://meu-app.vercel.app` |

### Configurações Opcionais

| Variável | Descrição | Padrão |
|----------|-----------|--------|
| `SESSION_SECRET` | Chave de sessão | Auto-gerada |
| `LOG_LEVEL` | Nível de log | `info` |
| `RATE_LIMIT_MAX_REQUESTS` | Limite de requisições | `100` |

## 📁 Estrutura de Deploy

```
├── vercel.json          # Configuração da Vercel
├── .env.production      # Exemplo de variáveis
├── src/
│   └── server.js        # Backend (API)
└── cgm-e-frontend/
    └── dist/            # Frontend buildado
```

## 🔍 Verificações Pós-Deploy

1. **API funcionando**: `https://seu-app.vercel.app/api/health`
2. **Frontend carregando**: `https://seu-app.vercel.app`
3. **Banco conectado**: Verificar logs da Vercel
4. **Autenticação**: Testar login

## 🐛 Troubleshooting

### Erro de Banco de Dados
- Verificar se a `DATABASE_URL` está correta
- Confirmar que as migrações foram executadas
- Verificar logs da Vercel

### Erro de CORS
- Verificar se `CORS_ORIGIN` está configurado
- Confirmar o domínio exato da aplicação

### Erro de Build
- Verificar se todas as dependências estão no `package.json`
- Confirmar se o script `vercel-build` está funcionando

## 📞 Suporte

Em caso de problemas:
1. Verificar logs da Vercel
2. Testar localmente com `NODE_ENV=production`
3. Verificar documentação da Vercel

## 🔄 Atualizações

Para atualizar a aplicação:
```bash
git add .
git commit -m "Atualização"
git push origin main
```

A Vercel fará o redeploy automaticamente.

---

**✅ Pronto! Seu sistema CGM-E estará disponível na internet!**