# Fluxo Completo UX - Sistema CGM-E

## Diagrama da Experiência do Usuário (UX)

Este diagrama representa toda a jornada do usuário no sistema CGM-E, incluindo:
- Diferenciação de **numeração manual** (somente para Cadastro de Processos)
- **Numeração automática** nos outros módulos
- Etapas de interação com formulários, validações, alertas, anexos e assinatura digital
- Fluxos de acesso, buscas, relatórios e alertas

```mermaid
flowchart TD
    %% Início
    A[Usuário acessa Sistema CGM] --> B[Login e Autenticação]
    B -->|Credenciais válidas| C[Dashboard com Indicadores e Alertas]
    B -->|Falha| B1[Mensagem de erro: Usuário/Senha inválidos] --> B

    %% Menu principal
    C --> M1[Menu: Processos]
    C --> M2[Menu: Pareceres]
    C --> M3[Menu: Execução Contratual]
    C --> M4[Menu: Convênios/Terceiro Setor]
    C --> M5[Menu: TCE/PA]
    C --> M6[Menu: Documentos Oficiais]
    C --> M7[Menu: Relatórios]
    C --> M8[Busca Avançada]

    %% Módulo Processos - numeração manual
    M1 --> P1[Tela Cadastro de Processo]
    P1 --> P2[Usuário preenche 'Número do Processo' manualmente]
    P2 --> P3[Sistema valida duplicidade número/ano]
    P3 -->|Duplicado| P3a[Mensagem de alerta e bloqueio]
    P3 -->|Ok| P4[Preenche demais campos: Ano, Objeto, Setor, Responsável, Datas, Status]
    P4 --> P5[Anexa documentos]
    P5 --> P6[Salva registro]
    P6 --> P7[Encaminha internamente e gera alertas de prazo]

    %% Módulo Pareceres - numeração automática
    M2 --> R1[Tela Cadastro de Parecer]
    R1 --> R2[Sistema gera número automático]
    R2 --> R3[Seleção de Tipo de Parecer]
    R3 --> R4[Usuário busca Processo relacionado]
    R4 --> R5[Preenche Análise, Conclusão, Checklist Lei 14.133]
    R5 --> R6[Anexa documentos]
    R6 --> R7[Assinatura Digital]
    R7 --> R8[Salva e vincula ao processo]

    %% Módulo Contratos
    M3 --> C1[Tela Cadastro de Contrato - numeração automática]
    C1 --> C2[Preenche dados do contrato: Fornecedor, Valor, Vigência]
    C2 --> C3[Registra Empenhos]
    C3 --> C4[Registra Notas Fiscais]
    C4 --> C5[Registra Ordens de Pagamento]
    C5 --> C6[Sistema calcula saldos e alerta prazos]

    %% Módulo Convênios
    M4 --> V1[Tela Cadastro Convênio - numeração automática]
    V1 --> V2[Preenche dados da entidade e convênio]
    V2 --> V3[Cadastra etapas de prestação de contas]
    V3 --> V4[Anexa documentos por etapa]
    V4 --> V5[Sistema gera parecer automático]
    
    %% Módulo TCE/PA
    M5 --> T1[Tela Cadastro TCE/PA - numeração automática]
    T1 --> T2[Preenche fundamentos legais e dados]
    T2 --> T3[Anexa documentos]
    T3 --> T4[Registra deliberações e atas]
    T4 --> T5[Controle de prazos e andamento]

    %% Módulo Documentos Oficiais
    M6 --> D1[Tela Emissão Documento - numeração automática]
    D1 --> D2[Seleciona tipo: Ofício, CI, Portaria, Normativa]
    D2 --> D3[Preenche destinatário, assunto e corpo]
    D3 --> D4[Anexa documentos]
    D4 --> D5[Gera PDF institucional e salva]

    %% Relatórios
    M7 --> L1[Seleciona tipo de relatório]
    L1 --> L2[Filtro por período, status, tipo]
    L2 --> L3[Exibe relatório na tela e exporta PDF/Excel]

    %% Busca
    M8 --> B2[Preenche filtros: número, ano, tipo, status]
    B2 --> B3[Exibe resultados com opção de abrir registro]

    %% Validações e Alertas
    P3a --> P2
    P7 --> AL1[Sistema gera alertas de prazo]
    C6 --> AL2[Alertas de vencimento de contrato]
    V5 --> AL3[Alertas de prestação de contas]
    T5 --> AL4[Alertas de prazos TCE/PA]
    
    AL1 --> DASH1[Alertas aparecem no Dashboard]
    AL2 --> DASH1
    AL3 --> DASH1
    AL4 --> DASH1
    DASH1 --> C

    %% Fluxos de Edição e Consulta
    P7 --> EDIT1[Opção: Editar/Consultar Processo]
    R8 --> EDIT2[Opção: Editar/Consultar Parecer]
    C6 --> EDIT3[Opção: Editar/Consultar Contrato]
    V5 --> EDIT4[Opção: Editar/Consultar Convênio]
    T5 --> EDIT5[Opção: Editar/Consultar TCE/PA]
    D5 --> EDIT6[Opção: Consultar Documento]
    
    EDIT1 --> P1
    EDIT2 --> R1
    EDIT3 --> C1
    EDIT4 --> V1
    EDIT5 --> T1
    EDIT6 --> D1

    %% Fim
    P7 & R8 & C6 & V5 & T5 & D5 & L3 & B3 --> Z[Usuário retorna ao Dashboard ou encerra sessão]
    Z --> S1[Logout]
    Z --> C

    %% Estilos
    style A fill:#fff,stroke:#333,stroke-width:2px
    style B fill:#c7d2fe,stroke:#333,stroke-width:1.5px
    style C fill:#e0f2fe,stroke:#333,stroke-width:1.5px
    style M1,M2,M3,M4,M5,M6,M7,M8 fill:#bbf7d0,stroke:#333,stroke-width:1.5px
    style P1,P2,P4,P5,P6,P7 fill:#fef9c3,stroke:#333
    style R1,R3,R4,R5,R6 fill:#fde68a,stroke:#333
    style C1,C2,C3,C4,C5,C6 fill:#fef3c7,stroke:#333
    style V1,V2,V3,V4,V5 fill:#e9d5ff,stroke:#333
    style T1,T2,T3,T4,T5 fill:#ddd6fe,stroke:#333
    style D1,D2,D3,D4,D5 fill:#bae6fd,stroke:#333
    style L1,L2,L3 fill:#fcd34d,stroke:#333
    style B2,B3 fill:#fecaca,stroke:#333
    style Z fill:#d1fae5,stroke:#333
    style S1 fill:#fecdd3,stroke:#333
    style P3a fill:#fca5a5,stroke:#dc2626,stroke-width:2px
    style AL1,AL2,AL3,AL4 fill:#fed7aa,stroke:#ea580c,stroke-width:1.5px
    style DASH1 fill:#fef3c7,stroke:#f59e0b,stroke-width:1.5px
    style EDIT1,EDIT2,EDIT3,EDIT4,EDIT5,EDIT6 fill:#e0e7ff,stroke:#6366f1,stroke-width:1px
```

## 🔍 **Características do Fluxo UX**

### **Tela Inicial e Autenticação**
- **Login simplificado** com tratamento de erros claros
- **Redirecionamento automático** para o dashboard após autenticação

### **Dashboard Interativo**
- **Painel central** com indicadores em tempo real
- **Menu lateral** de acesso rápido aos módulos
- **Sistema de alertas** integrado com notificações visuais
- **Indicadores de prazo** com cores diferenciadas por urgência

### **Diferenciação de Numeração**
- **Processos**: Numeração **manual** com validação de duplicidade
- **Demais módulos**: Numeração **automática sequencial** para padronização

### **Formulários Inteligentes**
- **Campos organizados** por seções lógicas
- **Validações em tempo real** com feedback imediato
- **Sistema de anexos** com drag-and-drop
- **Salvamento automático** para evitar perda de dados

### **Validações e Controles**
- **Bloqueio preventivo** para duplicidades
- **Alertas visuais** claros e informativos
- **Verificação de campos obrigatórios** antes do salvamento
- **Controle de permissões** por perfil de usuário

### **Assinatura Digital**
- **Integração nativa** nos pareceres
- **Validação de certificado** antes da finalização
- **Trilha de auditoria** completa das assinaturas

### **Sistema de Busca e Relatórios**
- **Filtros flexíveis** por múltiplos critérios
- **Busca inteligente** com sugestões automáticas
- **Exportação** em PDF e Excel
- **Visualização responsiva** dos resultados

### **Fluxo Contínuo**
- **Retorno ao dashboard** após qualquer ação
- **Navegação intuitiva** entre módulos
- **Breadcrumbs** para orientação do usuário
- **Opções de edição/consulta** sempre disponíveis

### **Sistema de Alertas**
- **Notificações automáticas** de prazos
- **Alertas contextuais** por tipo de documento
- **Priorização visual** por urgência
- **Central de notificações** no dashboard

---

## 📋 **Benefícios da UX Proposta**

✅ **Eficiência**: Redução de cliques e tempo de navegação  
✅ **Consistência**: Padrões visuais uniformes em todos os módulos  
✅ **Prevenção de Erros**: Validações proativas e feedback imediato  
✅ **Acessibilidade**: Interface responsiva e intuitiva  
✅ **Produtividade**: Fluxos otimizados para tarefas frequentes  
✅ **Transparência**: Trilha completa de auditoria e histórico  
✅ **Integração**: Conexão fluida entre todos os módulos do sistema  

---

*Este fluxo UX foi desenvolvido considerando as melhores práticas de usabilidade e as necessidades específicas da Controladoria Geral do Município.*