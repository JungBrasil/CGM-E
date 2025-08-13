# Configuração do GitHub para CGM-E

## Passos para conectar o projeto ao GitHub

### 1. Criar repositório no GitHub

1. Acesse [GitHub](https://github.com)
2. Clique em "New repository" ou "+" > "New repository"
3. Configure o repositório:
   - **Repository name**: `cgm-e`
   - **Description**: `Sistema de Controladoria Geral do Município - CGM-E`
   - **Visibility**: Private (recomendado para projetos governamentais)
   - **NÃO** marque "Initialize this repository with a README"
   - **NÃO** adicione .gitignore ou license (já temos no projeto)

### 2. Conectar repositório local ao GitHub

Após criar o repositório no GitHub, execute os comandos:

```bash
# Adicionar o repositório remoto
git remote add origin https://github.com/SEU_USUARIO/cgm-e.git

# Verificar se o remote foi adicionado
git remote -v

# Fazer push do código para o GitHub
git branch -M main
git push -u origin main
```

### 3. Configurar GitHub Actions (CI/CD)

Crie o arquivo `.github/workflows/ci.yml` para automação:

```yaml
name: CI/CD Pipeline

on:
  push:
    branches: [ main, develop ]
  pull_request:
    branches: [ main ]

jobs:
  test:
    runs-on: ubuntu-latest
    
    strategy:
      matrix:
        node-version: [18.x, 20.x]
    
    steps:
    - uses: actions/checkout@v3
    
    - name: Use Node.js ${{ matrix.node-version }}
      uses: actions/setup-node@v3
      with:
        node-version: ${{ matrix.node-version }}
        cache: 'npm'
    
    - name: Install dependencies
      run: npm ci
    
    - name: Run tests
      run: npm test
    
    - name: Build frontend
      run: |
        cd cgm-e-frontend
        npm ci
        npm run build
```

### 4. Configurar Secrets no GitHub

Para deploy automático, configure os secrets:

1. Vá para Settings > Secrets and variables > Actions
2. Adicione os seguintes secrets:
   - `DATABASE_URL`: URL do banco de dados de produção
   - `JWT_SECRET`: Chave secreta para JWT
   - `SUPABASE_URL`: URL do Supabase
   - `SUPABASE_ANON_KEY`: Chave anônima do Supabase

### 5. Configurar Branch Protection

1. Vá para Settings > Branches
2. Adicione regra para branch `main`:
   - ✅ Require a pull request before merging
   - ✅ Require status checks to pass before merging
   - ✅ Require branches to be up to date before merging
   - ✅ Include administrators

### 6. Configurar Issues Templates

Crie templates para issues em `.github/ISSUE_TEMPLATE/`:

- `bug_report.md`: Para reportar bugs
- `feature_request.md`: Para solicitar funcionalidades
- `security.md`: Para reportar vulnerabilidades

### 7. Configurar Pull Request Template

Crie `.github/pull_request_template.md`:

```markdown
## Descrição
Descreva as mudanças implementadas

## Tipo de mudança
- [ ] Bug fix
- [ ] Nova funcionalidade
- [ ] Breaking change
- [ ] Documentação

## Checklist
- [ ] Código testado
- [ ] Documentação atualizada
- [ ] Testes passando
- [ ] Code review solicitado
```

### 8. Configurar Webhooks (Opcional)

Para integração com sistemas externos:

1. Vá para Settings > Webhooks
2. Adicione webhook URL
3. Configure eventos desejados

## Comandos Git Úteis

```bash
# Verificar status
git status

# Criar nova branch
git checkout -b feature/nova-funcionalidade

# Fazer commit
git add .
git commit -m "feat: adicionar nova funcionalidade"

# Fazer push
git push origin feature/nova-funcionalidade

# Atualizar branch local
git pull origin main

# Merge de branch
git checkout main
git merge feature/nova-funcionalidade
```

## Estrutura de Commits

Use conventional commits:

- `feat:` Nova funcionalidade
- `fix:` Correção de bug
- `docs:` Documentação
- `style:` Formatação
- `refactor:` Refatoração
- `test:` Testes
- `chore:` Manutenção

## Colaboração

### Para adicionar colaboradores:

1. Vá para Settings > Manage access
2. Clique em "Invite a collaborator"
3. Digite o username ou email
4. Selecione as permissões apropriadas

### Níveis de permissão:

- **Read**: Visualizar código
- **Triage**: Gerenciar issues e PRs
- **Write**: Push para repositório
- **Maintain**: Gerenciar repositório
- **Admin**: Acesso total

## Backup e Segurança

- Configure backup automático
- Use 2FA (Two-Factor Authentication)
- Revise permissões regularmente
- Monitore atividades suspeitas
- Mantenha dependências atualizadas

## Suporte

Para dúvidas sobre Git/GitHub:
- [Documentação oficial do Git](https://git-scm.com/doc)
- [GitHub Docs](https://docs.github.com/)
- [Atlassian Git Tutorials](https://www.atlassian.com/git/tutorials)