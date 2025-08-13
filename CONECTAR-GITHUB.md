# 🚀 Conectar CGM-E ao GitHub

## ✅ Status Atual
- ✅ Repositório Git inicializado
- ✅ Arquivos commitados
- ✅ .gitignore configurado
- ✅ GitHub Actions configurado
- ✅ Templates de Issues e PR criados
- ✅ Documentação criada

## 📋 Próximos Passos

### 1. Criar Repositório no GitHub

1. Acesse: https://github.com/new
2. Configure:
   - **Nome**: `cgm-e`
   - **Descrição**: `Sistema de Controladoria Geral do Município - CGM-E`
   - **Visibilidade**: Private (recomendado)
   - **NÃO** marque "Initialize with README"

### 2. Conectar Repositório Local

Após criar no GitHub, execute:

```bash
# Adicionar remote (substitua SEU_USUARIO pelo seu username)
git remote add origin https://github.com/SEU_USUARIO/cgm-e.git

# Renomear branch para main
git branch -M main

# Fazer push inicial
git push -u origin main
```

### 3. Verificar Conexão

```bash
# Verificar remotes configurados
git remote -v

# Verificar status
git status
```

## 🔧 Configurações Adicionais

### Secrets do GitHub

Configure em: Settings > Secrets and variables > Actions

**Secrets necessários:**
```
TEST_DATABASE_URL=sqlite://test.db
JWT_SECRET=sua_chave_jwt_secreta
STAGING_DATABASE_URL=sua_url_staging
STAGING_SUPABASE_URL=sua_url_supabase_staging
STAGING_SUPABASE_ANON_KEY=sua_chave_staging
PRODUCTION_DATABASE_URL=sua_url_producao
PRODUCTION_SUPABASE_URL=sua_url_supabase_producao
PRODUCTION_SUPABASE_ANON_KEY=sua_chave_producao
```

### Branch Protection

Configure em: Settings > Branches

**Regras para branch `main`:**
- ✅ Require a pull request before merging
- ✅ Require status checks to pass
- ✅ Require branches to be up to date
- ✅ Include administrators

## 📁 Estrutura Criada

```
.github/
├── workflows/
│   └── ci.yml                 # Pipeline CI/CD
├── ISSUE_TEMPLATE/
│   ├── bug_report.md          # Template para bugs
│   └── feature_request.md     # Template para features
└── pull_request_template.md   # Template para PRs

GITHUB-SETUP.md               # Documentação completa
CONECTAR-GITHUB.md            # Este arquivo
.gitignore                     # Arquivos ignorados
```

## 🔄 Workflow de Desenvolvimento

### Criar Nova Feature

```bash
# Criar branch
git checkout -b feature/nome-da-feature

# Fazer mudanças e commits
git add .
git commit -m "feat: adicionar nova funcionalidade"

# Push da branch
git push origin feature/nome-da-feature
```

### Abrir Pull Request

1. Vá para o GitHub
2. Clique em "Compare & pull request"
3. Preencha o template
4. Solicite review
5. Aguarde aprovação e merge

## 🚨 Comandos de Emergência

### Desfazer último commit (local)
```bash
git reset --soft HEAD~1
```

### Forçar push (cuidado!)
```bash
git push --force-with-lease origin main
```

### Sincronizar com remote
```bash
git fetch origin
git pull origin main
```

## 📞 Suporte

- **Git**: https://git-scm.com/docs
- **GitHub**: https://docs.github.com/
- **Issues**: Use os templates criados

---

**✨ Pronto para conectar ao GitHub!**

Após seguir os passos acima, seu projeto estará totalmente integrado ao GitHub com:
- ✅ CI/CD automatizado
- ✅ Templates padronizados
- ✅ Proteção de branches
- ✅ Documentação completa