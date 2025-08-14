# ✅ Checklist de Deploy - Sistema CGM-E

## 📋 Preparação Concluída

- [x] Configuração do `vercel.json`
- [x] Scripts de build no `package.json`
- [x] Configuração de API dinâmica (`api.js`)
- [x] Atualização de todos os serviços para usar API dinâmica
- [x] Arquivo `.env.production` de exemplo
- [x] Schema do Prisma configurado para PostgreSQL
- [x] Schema de desenvolvimento separado (SQLite)
- [x] Script de inicialização de produção
- [x] Documentação completa de deploy
- [x] `.gitignore` atualizado

## 🚀 Próximos Passos para Deploy

### 1. Preparar Repositório Git
```bash
git add .
git commit -m "Configurar deploy para Vercel"
git push origin main
```

### 2. Configurar Banco de Dados PostgreSQL

**Opções recomendadas:**
- **Supabase** (gratuito): https://supabase.com
- **Railway** (gratuito): https://railway.app
- **Neon** (gratuito): https://neon.tech

### 3. Deploy na Vercel

1. Acesse https://vercel.com
2. Conecte com GitHub
3. Importe o repositório
4. Configure as variáveis de ambiente:

```env
NODE_ENV=production
DATABASE_URL=postgresql://user:pass@host:5432/database
JWT_SECRET=sua-chave-jwt-super-secreta-aqui
CORS_ORIGIN=https://seu-app.vercel.app
SESSION_SECRET=sua-chave-de-sessao-secreta
```

5. Clique em "Deploy"

### 4. Configurar Banco de Dados

Após o primeiro deploy:

```bash
# Executar migrações
npx prisma migrate deploy

# Popular banco com dados iniciais
npx prisma db seed

# Verificar configuração
npm run init:production
```

## 🔧 Comandos Úteis

### Desenvolvimento Local
```bash
npm run dev              # Iniciar desenvolvimento
npm run db:migrate       # Migrar banco (SQLite)
npm run db:studio        # Abrir Prisma Studio (SQLite)
npm run db:generate:dev  # Gerar cliente Prisma (SQLite)
```

### Produção
```bash
npm run build            # Build completo
npm run db:migrate:prod  # Migrar banco (PostgreSQL)
npm run db:studio:prod   # Prisma Studio (PostgreSQL)
npm run init:production  # Verificar configuração
```

## 🌐 URLs Importantes

Após o deploy:
- **Frontend**: `https://seu-app.vercel.app`
- **API**: `https://seu-app.vercel.app/api`
- **Health Check**: `https://seu-app.vercel.app/api/health`

## 🔍 Verificações Pós-Deploy

- [ ] API respondendo: `/api/health`
- [ ] Frontend carregando
- [ ] Login funcionando
- [ ] Criação de processos funcionando
- [ ] Upload de documentos funcionando
- [ ] Relatórios funcionando

## 🐛 Troubleshooting

### Erro de Banco
1. Verificar `DATABASE_URL`
2. Executar migrações
3. Verificar logs da Vercel

### Erro de CORS
1. Verificar `CORS_ORIGIN`
2. Confirmar domínio exato

### Erro de Build
1. Verificar dependências
2. Testar build local
3. Verificar logs da Vercel

## 📞 Suporte

- **Documentação Vercel**: https://vercel.com/docs
- **Documentação Prisma**: https://prisma.io/docs
- **Logs da aplicação**: Painel da Vercel

---

**🎉 Sistema pronto para deploy na Vercel!**

Todos os arquivos foram configurados e o sistema está preparado para ser implantado na nuvem.