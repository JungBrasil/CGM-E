import React, { useState, useEffect } from 'react';
import { XMarkIcon, PaperClipIcon, ExclamationCircleIcon, PlusIcon } from '@heroicons/react/24/outline';
import './forms.css';
import { configService } from '../../services/configService';
import { responsaveisService } from '../../services/responsaveisService';
import { secretariasService } from '../../services/secretariasService';

const NovoProcessoForm = ({ onClose, onSubmit, processoParaEditar = null }) => {
  const [formData, setFormData] = useState({
    tipoProcesso: '',
    numero: '',
    origem: '',
    objeto: '',
    responsavelId: '',
    secretarias: [],
    ano: new Date().getFullYear(),
    // Campos específicos para Licitatório - Primeira Fase
    modalidadeLicitacao: '',
    numeroLicitacao: '',
    valorMedio: '',
    fiscaisDesignados: [],
    contratoAnterior: '',
    checklistPreparatorio: [
      // 1. Levantamento da Necessidade – Base: DFD
      { categoria: 'Levantamento da Necessidade – Base: DFD', pergunta: 'Existe identificação clara da unidade ou setor solicitante no processo?', resposta: '', observacao: '' },
      { categoria: 'Levantamento da Necessidade – Base: DFD', pergunta: 'Existe responsável formalmente indicado pela demanda?', resposta: '', observacao: '' },
      { categoria: 'Levantamento da Necessidade – Base: DFD', pergunta: 'Foi descrito de forma resumida e objetiva o objeto ou serviço pretendido?', resposta: '', observacao: '' },
      { categoria: 'Levantamento da Necessidade – Base: DFD', pergunta: 'Foi registrada a justificativa da contratação, indicando problema a solucionar ou melhoria desejada?', resposta: '', observacao: '' },
      { categoria: 'Levantamento da Necessidade – Base: DFD', pergunta: 'Foi definida a quantidade estimada ou periodicidade do fornecimento/serviço?', resposta: '', observacao: '' },
      { categoria: 'Levantamento da Necessidade – Base: DFD', pergunta: 'Essa demanda está prevista no Plano Anual de Contratações (PAC)?', resposta: '', observacao: '' },
      { categoria: 'Levantamento da Necessidade – Base: DFD', pergunta: 'Essa contratação está compatível com o PPA, LDO e LOA?', resposta: '', observacao: '' },
      { categoria: 'Levantamento da Necessidade – Base: DFD', pergunta: 'Existe previsão orçamentária para a demanda, com natureza da despesa e código orçamentário?', resposta: '', observacao: '' },
      { categoria: 'Levantamento da Necessidade – Base: DFD', pergunta: 'Há dotação orçamentária disponível no momento ou previsão de alocação?', resposta: '', observacao: '' },
      { categoria: 'Levantamento da Necessidade – Base: DFD', pergunta: 'Foi definido o prazo desejado para atendimento?', resposta: '', observacao: '' },
      { categoria: 'Levantamento da Necessidade – Base: DFD', pergunta: 'Foi justificada eventual urgência?', resposta: '', observacao: '' },
      { categoria: 'Levantamento da Necessidade – Base: DFD', pergunta: 'Foram identificados e registrados riscos relevantes para prazo, custo ou qualidade?', resposta: '', observacao: '' },
      
      // 2. Estudos Técnicos Preliminares (ETP)
      { categoria: 'Estudos Técnicos Preliminares (ETP)', pergunta: 'Os estudos técnicos preliminares foram elaborados e anexados ao processo?', resposta: '', observacao: '' },
      { categoria: 'Estudos Técnicos Preliminares (ETP)', pergunta: 'As possíveis soluções disponíveis no mercado foram identificadas e analisadas?', resposta: '', observacao: '' },
      { categoria: 'Estudos Técnicos Preliminares (ETP)', pergunta: 'Os requisitos técnicos e de desempenho foram definidos de forma clara?', resposta: '', observacao: '' },
      { categoria: 'Estudos Técnicos Preliminares (ETP)', pergunta: 'Foram avaliados impactos ambientais, sociais ou econômicos, quando aplicável?', resposta: '', observacao: '' },
      { categoria: 'Estudos Técnicos Preliminares (ETP)', pergunta: 'Foram identificados riscos da contratação e previstas medidas mitigadoras?', resposta: '', observacao: '' },
      
      // 3. Pesquisa de Preços
      { categoria: 'Pesquisa de Preços', pergunta: 'Foi definida e registrada a metodologia de pesquisa de preços?', resposta: '', observacao: '' },
      { categoria: 'Pesquisa de Preços', pergunta: 'Foram obtidas no mínimo três referências válidas de mercado?', resposta: '', observacao: '' },
      { categoria: 'Pesquisa de Preços', pergunta: 'Há justificativa formal se o número de referências for inferior a três?', resposta: '', observacao: '' },
      { categoria: 'Pesquisa de Preços', pergunta: 'Foi calculado e registrado o valor estimado da contratação?', resposta: '', observacao: '' },
      { categoria: 'Pesquisa de Preços', pergunta: 'As evidências das pesquisas de preços foram arquivadas no processo?', resposta: '', observacao: '' },
      
      // 4. Termo de Referência / Projeto Básico
      { categoria: 'Termo de Referência / Projeto Básico', pergunta: 'O objeto está descrito de forma clara, precisa e suficiente para evitar interpretações ambíguas?', resposta: '', observacao: '' },
      { categoria: 'Termo de Referência / Projeto Básico', pergunta: 'Os prazos de execução ou entrega estão definidos e documentados?', resposta: '', observacao: '' },
      { categoria: 'Termo de Referência / Projeto Básico', pergunta: 'Existem critérios objetivos para medição e pagamento?', resposta: '', observacao: '' },
      { categoria: 'Termo de Referência / Projeto Básico', pergunta: 'Os padrões mínimos de qualidade e desempenho foram estabelecidos?', resposta: '', observacao: '' },
      { categoria: 'Termo de Referência / Projeto Básico', pergunta: 'Foram definidos os critérios de habilitação e julgamento da proposta?', resposta: '', observacao: '' },
      { categoria: 'Termo de Referência / Projeto Básico', pergunta: 'As obrigações do contratado e do contratante estão claramente estabelecidas?', resposta: '', observacao: '' },
      
      // 5. Verificações Legais e Formais
      { categoria: 'Verificações Legais e Formais', pergunta: 'Existe dotação orçamentária suficiente para a contratação?', resposta: '', observacao: '' },
      { categoria: 'Verificações Legais e Formais', pergunta: 'O objeto está previsto nos instrumentos de planejamento (PPA, LDO, LOA)?', resposta: '', observacao: '' },
      { categoria: 'Verificações Legais e Formais', pergunta: 'Foi definida a modalidade e o tipo de licitação adequados ao objeto?', resposta: '', observacao: '' },
      { categoria: 'Verificações Legais e Formais', pergunta: 'Se for contratação direta, existe fundamentação legal e justificativa formal conforme a Lei 14.133/21?', resposta: '', observacao: '' },
      { categoria: 'Verificações Legais e Formais', pergunta: 'Foi verificada a inexistência de vedações e impedimentos legais?', resposta: '', observacao: '' },
      { categoria: 'Verificações Legais e Formais', pergunta: 'Foram atendidos os requisitos de acessibilidade, sustentabilidade e/ou inovação, quando aplicável?', resposta: '', observacao: '' },
      
      // 6. Autorização
      { categoria: 'Autorização', pergunta: 'A autoridade competente autorizou formalmente a abertura do processo licitatório?', resposta: '', observacao: '' },
    ],
    // Campos específicos para Licitatório - Execução
    dataInicio: '',
    prazoExecucao: '',
    empenhos: [
      { numero: '', valor: '', data: '', notasFiscais: [], ordens: [] }
    ],
    // Campos específicos para Outros Processos
    natureza: '',
    legislacaoAplicavel: '',
    // Campo comum para todos os tipos
    observacoesGerais: '',
    anexos: []
  });
  
  const [errors, setErrors] = useState({});
  const [modoEdicao, setModoEdicao] = useState(false);
  
  // Carregar dados do processo para edição, se fornecido
  useEffect(() => {
    if (processoParaEditar) {
      setFormData(processoParaEditar);
      setModoEdicao(true);
      
      // Ajustar a aba ativa com base no tipo de processo
      if (processoParaEditar.tipoProcesso === 'licitatorio-primeira-fase') {
        setActiveTab('dadosLicitatorio');
      } else if (processoParaEditar.tipoProcesso === 'licitatorio-execucao') {
        setActiveTab('dadosExecucao');
      } else if (processoParaEditar.tipoProcesso === 'outros') {
        setActiveTab('dadosOutros');
      }
    }
  }, [processoParaEditar]);

  const [novoFiscal, setNovoFiscal] = useState('');
  const [novoEmpenho, setNovoEmpenho] = useState({ numero: '', valor: '', data: '' });
  const [novaNotaFiscal, setNovaNotaFiscal] = useState({ empenhoIndex: 0, numero: '', valor: '', data: '' });
  const [novaOrdemPagamento, setNovaOrdemPagamento] = useState({ empenhoIndex: 0, numero: '', valor: '', data: '' });
  const [activeTab, setActiveTab] = useState('dadosGerais');
  
  // Estados para controlar os modais de cadastro
  const [modalOrigemAberto, setModalOrigemAberto] = useState(false);
  const [modalLegislacaoAberto, setModalLegislacaoAberto] = useState(false);
  const [modalFiscalAberto, setModalFiscalAberto] = useState(false);
  const [modalModalidadeAberto, setModalModalidadeAberto] = useState(false);
  
  // Estados para novos itens
  const [novaOrigem, setNovaOrigem] = useState('');
  const [novaLegislacao, setNovaLegislacao] = useState('');
  const [novoFiscalCompleto, setNovoFiscalCompleto] = useState({ nome: '', cargo: '', matricula: '' });
  const [novaModalidade, setNovaModalidade] = useState('');

  // Dados que vêm da página de Configurações
  const [modalidadesLicitacao, setModalidadesLicitacao] = useState([]);
  const [origensProcesso, setOrigensProcesso] = useState([]);
  const [legislacoesAplicaveis, setLegislacoesAplicaveis] = useState([]);
  const [fiscaisDisponiveis, setFiscaisDisponiveis] = useState([]);
  const [responsaveisDisponiveis, setResponsaveisDisponiveis] = useState([]);
  const [secretariasDisponiveis, setSecretariasDisponiveis] = useState([]);
  
  // Carregar dados das configurações
  useEffect(() => {
    const carregarDadosConfiguracoes = async () => {
      try {
        // Carregar modalidades
        const modalidades = await configService.getModalidades();
        setModalidadesLicitacao(modalidades);
        
        // Carregar origens
        const origens = await configService.getOrigens();
        setOrigensProcesso(origens);
        
        // Carregar legislações
        const legislacoes = await configService.getLegislacoes();
        setLegislacoesAplicaveis(legislacoes);
        
        // Carregar fiscais
        const fiscais = await configService.getFiscais();
        setFiscaisDisponiveis(fiscais);
        
        // Carregar responsáveis ativos
        const responsaveis = await responsaveisService.getResponsaveisAtivos();
        setResponsaveisDisponiveis(Array.isArray(responsaveis.data.responsaveis) ? responsaveis.data.responsaveis : []);
        
        // Carregar secretarias ativas
        const secretarias = await secretariasService.getSecretariasAtivas();
        setSecretariasDisponiveis(Array.isArray(secretarias?.data?.secretarias) ? secretarias.data.secretarias : []);
      } catch (error) {
        console.error('Erro ao carregar dados de configurações:', error);
      }
    };
    
    carregarDadosConfiguracoes();
  }, []);
  
  
  // Funções para adicionar novos itens
  const handleAdicionarOrigem = async () => {
    if (novaOrigem.trim()) {
      try {
        const response = await configService.addOrigem({ nome: novaOrigem.trim() });
        if (response.success) {
          // Adicionar a nova origem à lista local
          setOrigensProcesso([...origensProcesso, response.data]);
          setNovaOrigem('');
          setModalOrigemAberto(false);
        }
      } catch (error) {
        console.error('Erro ao adicionar origem:', error);
      }
    }
  };
  
  const handleAdicionarLegislacao = async () => {
    if (novaLegislacao.trim()) {
      try {
        const response = await configService.addLegislacao({ descricao: novaLegislacao.trim() });
        if (response.success) {
          // Adicionar a nova legislação à lista local
          setLegislacoesAplicaveis([...legislacoesAplicaveis, response.data]);
          setNovaLegislacao('');
          setModalLegislacaoAberto(false);
        }
      } catch (error) {
        console.error('Erro ao adicionar legislação:', error);
      }
    }
  };
  
  const handleAdicionarFiscal = async () => {
    if (novoFiscalCompleto.nome.trim() && novoFiscalCompleto.cargo.trim() && novoFiscalCompleto.matricula.trim()) {
      try {
        const fiscal = {
          nome: novoFiscalCompleto.nome.trim(),
          cargo: novoFiscalCompleto.cargo.trim(),
          matricula: novoFiscalCompleto.matricula.trim()
        };
        const response = await configService.addFiscal(fiscal);
        if (response.success) {
          // Adicionar o novo fiscal à lista local
          setFiscaisDisponiveis([...fiscaisDisponiveis, response.data]);
          setNovoFiscalCompleto({ nome: '', cargo: '', matricula: '' });
          setModalFiscalAberto(false);
        }
      } catch (error) {
        console.error('Erro ao adicionar fiscal:', error);
      }
    }
  };
  
  const handleAdicionarModalidade = async () => {
    if (novaModalidade.trim()) {
      try {
        const response = await configService.addModalidade({ nome: novaModalidade.trim() });
        if (response.success) {
          // Adicionar a nova modalidade à lista local
          setModalidadesLicitacao([...modalidadesLicitacao, response.data]);
          setNovaModalidade('');
          setModalModalidadeAberto(false);
        }
      } catch (error) {
        console.error('Erro ao adicionar modalidade:', error);
      }
    }
  };

  // Manipuladores de eventos
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
  };

  const handleTipoProcessoChange = (e) => {
    const { value } = e.target;
    setFormData({ ...formData, tipoProcesso: value });
    // Sempre direcionar para a aba de dados gerais ao selecionar o tipo de processo
    setActiveTab('dadosGerais');
  };

  const handleChecklistChange = (index, field, value) => {
    const updatedChecklist = [...formData.checklistPreparatorio];
    updatedChecklist[index] = { ...updatedChecklist[index], [field]: value };
    setFormData({ ...formData, checklistPreparatorio: updatedChecklist });
  };

  const handleAddFiscal = () => {
    if (novoFiscal.trim()) {
      setFormData({
        ...formData,
        fiscaisDesignados: [...formData.fiscaisDesignados, novoFiscal.trim()]
      });
      setNovoFiscal('');
    }
  };

  const handleRemoveFiscal = (index) => {
    const updatedFiscais = [...formData.fiscaisDesignados];
    updatedFiscais.splice(index, 1);
    setFormData({ ...formData, fiscaisDesignados: updatedFiscais });
  };

  const handleAddEmpenho = () => {
    if (novoEmpenho.numero.trim() && novoEmpenho.valor && novoEmpenho.data) {
      setFormData({
        ...formData,
        empenhos: [...formData.empenhos, { ...novoEmpenho, notasFiscais: [], ordens: [] }]
      });
      setNovoEmpenho({ numero: '', valor: '', data: '' });
    }
  };

  const handleRemoveEmpenho = (index) => {
    const updatedEmpenhos = [...formData.empenhos];
    updatedEmpenhos.splice(index, 1);
    setFormData({ ...formData, empenhos: updatedEmpenhos });
  };

  const handleAddNotaFiscal = () => {
    if (novaNotaFiscal.numero.trim() && novaNotaFiscal.valor && novaNotaFiscal.data) {
      const updatedEmpenhos = [...formData.empenhos];
      const empenhoIndex = novaNotaFiscal.empenhoIndex;
      
      // Verificar se o valor da nota fiscal não excede o saldo do empenho
      const empenho = updatedEmpenhos[empenhoIndex];
      const totalNotasFiscais = empenho.notasFiscais.reduce((sum, nf) => sum + parseFloat(nf.valor), 0);
      const novoValorNF = parseFloat(novaNotaFiscal.valor);
      const valorEmpenho = parseFloat(empenho.valor);
      
      if (totalNotasFiscais + novoValorNF > valorEmpenho) {
        alert('O valor da nota fiscal excede o saldo disponível do empenho.');
        return;
      }
      
      updatedEmpenhos[empenhoIndex].notasFiscais.push({
        numero: novaNotaFiscal.numero,
        valor: novaNotaFiscal.valor,
        data: novaNotaFiscal.data
      });
      
      setFormData({ ...formData, empenhos: updatedEmpenhos });
      setNovaNotaFiscal({ empenhoIndex: empenhoIndex, numero: '', valor: '', data: '' });
    }
  };

  const handleRemoveNotaFiscal = (empenhoIndex, nfIndex) => {
    const updatedEmpenhos = [...formData.empenhos];
    updatedEmpenhos[empenhoIndex].notasFiscais.splice(nfIndex, 1);
    setFormData({ ...formData, empenhos: updatedEmpenhos });
  };

  const handleAddOrdemPagamento = () => {
    if (novaOrdemPagamento.numero.trim() && novaOrdemPagamento.valor && novaOrdemPagamento.data) {
      const updatedEmpenhos = [...formData.empenhos];
      const empenhoIndex = novaOrdemPagamento.empenhoIndex;
      
      // Verificar se o valor da ordem não excede o saldo do empenho
      const empenho = updatedEmpenhos[empenhoIndex];
      const totalOrdens = empenho.ordens.reduce((sum, ordem) => sum + parseFloat(ordem.valor), 0);
      const novoValorOrdem = parseFloat(novaOrdemPagamento.valor);
      const totalNotasFiscais = empenho.notasFiscais.reduce((sum, nf) => sum + parseFloat(nf.valor), 0);
      
      if (totalOrdens + novoValorOrdem > totalNotasFiscais) {
        alert('O valor da ordem de pagamento excede o valor total das notas fiscais.');
        return;
      }
      
      updatedEmpenhos[empenhoIndex].ordens.push({
        numero: novaOrdemPagamento.numero,
        valor: novaOrdemPagamento.valor,
        data: novaOrdemPagamento.data
      });
      
      setFormData({ ...formData, empenhos: updatedEmpenhos });
      setNovaOrdemPagamento({ empenhoIndex: empenhoIndex, numero: '', valor: '', data: '' });
    }
  };

  const handleRemoveOrdemPagamento = (empenhoIndex, ordemIndex) => {
    const updatedEmpenhos = [...formData.empenhos];
    updatedEmpenhos[empenhoIndex].ordens.splice(ordemIndex, 1);
    setFormData({ ...formData, empenhos: updatedEmpenhos });
  };

  const handleFileChange = (e) => {
    const files = Array.from(e.target.files);
    setFormData({
      ...formData,
      anexos: [...formData.anexos, ...files]
    });
  };

  const handleRemoveAnexo = (index) => {
    const updatedAnexos = [...formData.anexos];
    updatedAnexos.splice(index, 1);
    setFormData({ ...formData, anexos: updatedAnexos });
  };

  const validarFormulario = () => {
    const novosErros = {};
    
    // Validar campos obrigatórios comuns
    if (!formData.tipoProcesso) novosErros.tipoProcesso = 'Selecione o tipo de processo';
    if (!formData.numero) novosErros.numero = 'Informe o número do processo';
    if (!formData.origem) novosErros.origem = 'Informe a origem do processo';
    if (!formData.objeto) novosErros.objeto = 'Informe o objeto do processo';
    
    // Validações específicas por tipo de processo
    if (formData.tipoProcesso === 'licitatorio-primeira-fase') {
      if (!formData.modalidadeLicitacao) novosErros.modalidadeLicitacao = 'Selecione a modalidade de licitação';
    } else if (formData.tipoProcesso === 'licitatorio-execucao') {
      if (!formData.dataInicio) novosErros.dataInicio = 'Informe a data de início';
      if (!formData.prazoExecucao) novosErros.prazoExecucao = 'Informe o prazo de execução';
    } else if (formData.tipoProcesso === 'outros') {
      if (!formData.natureza) novosErros.natureza = 'Informe a natureza do processo';
    }
    
    setErrors(novosErros);
    return Object.keys(novosErros).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    
    // Validar apenas os campos mínimos obrigatórios (dados gerais)
    const dadosGeraisValidos = formData.tipoProcesso && formData.numero && formData.origem && formData.objeto && formData.responsavelId && formData.secretarias.length > 0;
    
    if (dadosGeraisValidos) {
      onSubmit(formData);
      
      // Se for processo licitatório primeira fase, redirecionar para a aba de dados licitatórios
      if (formData.tipoProcesso === 'licitatorio-primeira-fase') {
        setActiveTab('dadosLicitatorio');
      }
    } else {
      // Mostrar erros apenas para os campos de dados gerais
      const errosDadosGerais = {};
      if (!formData.tipoProcesso) errosDadosGerais.tipoProcesso = 'Selecione o tipo de processo';
      if (!formData.numero) errosDadosGerais.numero = 'Informe o número do processo';
      if (!formData.origem) errosDadosGerais.origem = 'Informe a origem do processo';
      if (!formData.objeto) errosDadosGerais.objeto = 'Informe o objeto do processo';
      if (!formData.responsavelId) errosDadosGerais.responsavelId = 'Selecione o responsável';
      if (formData.secretarias.length === 0) errosDadosGerais.secretarias = 'Selecione pelo menos uma secretaria';
      
      setErrors(errosDadosGerais);
      setActiveTab('dadosGerais'); // Voltar para a aba de dados gerais
      alert('Preencha todos os campos obrigatórios dos dados gerais para salvar o processo.');
    }
  };

  // Cálculos de saldos
  const calcularSaldoContrato = () => {
    // Implementação futura para contratos
    return 0;
  };

  const calcularSaldoEmpenho = (empenho) => {
    const valorEmpenho = parseFloat(empenho.valor) || 0;
    const totalNotasFiscais = empenho.notasFiscais.reduce(
      (sum, nf) => sum + (parseFloat(nf.valor) || 0), 0
    );
    return valorEmpenho - totalNotasFiscais;
  };

  const calcularSaldoPagar = (empenho) => {
    const totalNotasFiscais = empenho.notasFiscais.reduce(
      (sum, nf) => sum + (parseFloat(nf.valor) || 0), 0
    );
    const totalOrdens = empenho.ordens.reduce(
      (sum, ordem) => sum + (parseFloat(ordem.valor) || 0), 0
    );
    return totalNotasFiscais - totalOrdens;
  };

  // Formatação de valores monetários
  const formatCurrency = (value) => {
    if (!value) return 'R$ 0,00';
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(value);
  };
  
  // Formatação de valores monetários durante a digitação
  const handleCurrencyInput = (value, setter, field, obj) => {
    // Remove todos os caracteres não numéricos
    let numericValue = value.replace(/\D/g, '');
    
    // Converte para número e divide por 100 para considerar centavos
    const floatValue = numericValue ? parseFloat(numericValue) / 100 : 0;
    
    // Atualiza o estado com o valor numérico (para cálculos)
    setter({...obj, [field]: floatValue.toString()});
    
    // Retorna o valor formatado para exibição
    return floatValue.toLocaleString('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    });
  };

  return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-75 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-6xl max-h-[90vh] overflow-hidden flex flex-col">
        <div className="px-6 py-4 border-b border-gray-200 flex justify-between items-center">
          <h2 className="text-xl font-semibold text-gray-800">{modoEdicao ? 'Editar Processo' : 'Novo Processo'}</h2>
          <button
            type="button"
            className="text-gray-400 hover:text-gray-500"
            onClick={onClose}
          >
            <XMarkIcon className="h-6 w-6" />
          </button>
        </div>

        <form id="novo-processo-form" onSubmit={handleSubmit} className="flex-1 overflow-auto p-6">
          {/* Seleção do Tipo de Processo */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Tipo de Processo *
            </label>
            <div className="max-w-md">
              <select
                name="tipoProcesso"
                value={formData.tipoProcesso}
                onChange={handleTipoProcessoChange}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
                required
              >
                <option value="">Selecione o tipo de processo</option>
                <option value="licitatorio-primeira-fase">Licitatório - Primeira Fase</option>
                <option value="licitatorio-execucao">Licitatório - Execução</option>
                <option value="outros">Outros Processos</option>
              </select>
            </div>
          </div>

          {/* Abas de navegação */}
          <div className="border-b border-gray-200 mb-6">
            <nav className="-mb-px flex space-x-8">
              <button
                type="button"
                className={`${activeTab === 'dadosGerais' ? 'border-blue-500 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'} whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm`}
                onClick={() => setActiveTab('dadosGerais')}
              >
                Dados Gerais
              </button>
              
              {formData.tipoProcesso === 'licitatorio-primeira-fase' && (
                <button
                  type="button"
                  className={`${activeTab === 'dadosLicitatorio' ? 'border-blue-500 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'} whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm`}
                  onClick={() => setActiveTab('dadosLicitatorio')}
                >
                  Dados Licitatórios
                </button>
              )}
              
              {formData.tipoProcesso === 'licitatorio-execucao' && (
                <button
                  type="button"
                  className={`${activeTab === 'dadosExecucao' ? 'border-blue-500 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'} whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm`}
                  onClick={() => setActiveTab('dadosExecucao')}
                >
                  Dados de Execução
                </button>
              )}
              
              {formData.tipoProcesso === 'outros' && (
                <button
                  type="button"
                  className={`${activeTab === 'dadosOutros' ? 'border-blue-500 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'} whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm`}
                  onClick={() => setActiveTab('dadosOutros')}
                >
                  Dados Específicos
                </button>
              )}
              
              <button
                type="button"
                className={`${activeTab === 'anexos' ? 'border-blue-500 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'} whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm`}
                onClick={() => setActiveTab('anexos')}
              >
                Anexos
              </button>
            </nav>
          </div>

          {/* Conteúdo das abas */}
          <div className="space-y-6">
            {/* Aba de Dados Gerais */}
            {activeTab === 'dadosGerais' && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label htmlFor="numero" className="block text-sm font-medium text-gray-700 mb-1">
                      Número do Processo *
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        id="numero"
                        name="numero"
                        value={formData.numero}
                        onChange={handleInputChange}
                        className={`mt-1 block w-full rounded-md shadow-sm focus:ring-blue-500 sm:text-sm ${errors.numero ? 'border-red-300 focus:border-red-500' : 'border-gray-300 focus:border-blue-500'}`}
                        required
                      />
                      {errors.numero && (
                        <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
                          <ExclamationCircleIcon className="h-5 w-5 text-red-500" />
                        </div>
                      )}
                    </div>
                    {errors.numero && (
                      <p className="mt-1 text-sm text-red-600">{errors.numero}</p>
                    )}
                  </div>
                  <div>
                    <label htmlFor="origem" className="block text-sm font-medium text-gray-700 mb-1">
                      Origem do Processo *
                    </label>
                    <div className="relative">
                      <div className="flex space-x-2">
                        <select
                          id="origem"
                          name="origem"
                          value={formData.origem}
                          onChange={handleInputChange}
                          className={`mt-1 block w-full rounded-md shadow-sm focus:ring-blue-500 sm:text-sm ${errors.origem ? 'border-red-300 focus:border-red-500' : 'border-gray-300 focus:border-blue-500'}`}
                          required
                        >
                          <option value="">Selecione uma origem</option>
                          {origensProcesso.map((origem) => (
                            <option key={origem.id} value={origem.nome}>
                              {origem.nome}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() => setModalOrigemAberto(true)}
                          className="mt-1 inline-flex items-center px-3 py-2 border border-transparent text-sm leading-4 font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                        >
                          <PlusIcon className="h-4 w-4 mr-1" />
                          Cadastrar
                        </button>
                      </div>
                      {errors.origem && (
                        <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
                          <ExclamationCircleIcon className="h-5 w-5 text-red-500" />
                        </div>
                      )}
                    </div>
                    {errors.origem && (
                      <p className="mt-1 text-sm text-red-600">{errors.origem}</p>
                    )}
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label htmlFor="responsavelId" className="block text-sm font-medium text-gray-700 mb-1">
                    Responsável *
                  </label>
                  <div className="relative">
                    <select
                      id="responsavelId"
                      name="responsavelId"
                      value={formData.responsavelId}
                      onChange={handleInputChange}
                      className={`mt-1 block w-full rounded-md shadow-sm focus:ring-blue-500 sm:text-sm ${errors.responsavelId ? 'border-red-300 focus:border-red-500' : 'border-gray-300 focus:border-blue-500'}`}
                      required
                    >
                      <option value="">Selecione um responsável</option>
                      {responsaveisDisponiveis.map((responsavel) => (
                        <option key={responsavel.id} value={responsavel.id}>
                          {responsavel.nome} - {responsavel.funcao} (Mat: {responsavel.matricula})
                        </option>
                      ))}
                    </select>
                    {errors.responsavelId && (
                      <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
                        <ExclamationCircleIcon className="h-5 w-5 text-red-500" />
                      </div>
                    )}
                  </div>
                  {errors.responsavelId && (
                    <p className="mt-1 text-sm text-red-600">{errors.responsavelId}</p>
                  )}
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Secretarias *
                  </label>
                  <div className="mt-1 relative">
                    <div className="border border-gray-300 rounded-md bg-white shadow-sm">
                      <div className="p-3">
                        <div className="text-xs text-gray-500 mb-2">
                          {formData.secretarias.length > 0 
                            ? `${formData.secretarias.length} secretaria(s) selecionada(s)`
                            : 'Nenhuma secretaria selecionada'
                          }
                        </div>
                        <div className="max-h-32 overflow-y-auto border border-gray-200 rounded bg-gray-50 scrollbar-thin scrollbar-thumb-gray-400 scrollbar-track-gray-200">
                          {secretariasDisponiveis.length > 0 ? (
                            <div className="p-2 space-y-2">
                              {secretariasDisponiveis.map((secretaria) => (
                                <div key={secretaria.id} className="flex items-center p-2 hover:bg-blue-50 rounded transition-colors duration-150">
                                  <input
                                    type="checkbox"
                                    id={`secretaria-${secretaria.id}`}
                                    checked={formData.secretarias.includes(secretaria.id)}
                                    onChange={(e) => {
                                      const secretariaId = secretaria.id;
                                      if (e.target.checked) {
                                        setFormData({
                                          ...formData,
                                          secretarias: [...formData.secretarias, secretariaId]
                                        });
                                      } else {
                                        setFormData({
                                          ...formData,
                                          secretarias: formData.secretarias.filter(id => id !== secretariaId)
                                        });
                                      }
                                    }}
                                    className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded flex-shrink-0"
                                  />
                                  <label htmlFor={`secretaria-${secretaria.id}`} className="ml-3 text-sm text-gray-700 cursor-pointer flex-1">
                                    {secretaria.nome}
                                  </label>
                                  {secretaria.ativo === false && (
                                    <span className="ml-2 px-2 py-1 text-xs bg-red-100 text-red-800 rounded-full">
                                      Inativa
                                    </span>
                                  )}
                                </div>
                              ))}
                            </div>
                          ) : (
                            <div className="p-4 text-center">
                              <p className="text-sm text-gray-500">Nenhuma secretaria disponível</p>
                              <p className="text-xs text-gray-400 mt-1">Configure secretarias na aba Configurações</p>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                  {errors.secretarias && (
                    <p className="mt-1 text-sm text-red-600">{errors.secretarias}</p>
                  )}
                </div>
                <div>
                  <label htmlFor="ano" className="block text-sm font-medium text-gray-700 mb-1">
                    Ano *
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      id="ano"
                      name="ano"
                      value={formData.ano}
                      onChange={handleInputChange}
                      min="2020"
                      max="2030"
                      className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
                      required
                    />
                  </div>
                </div>
              </div>
              <div>
                <label htmlFor="objeto" className="block text-sm font-medium text-gray-700 mb-1">
                  Objeto *
                </label>
                <div className="relative">
                  <textarea
                    id="objeto"
                    name="objeto"
                    rows={4}
                    value={formData.objeto}
                    onChange={handleInputChange}
                    className={`mt-1 block w-full rounded-md shadow-sm focus:ring-blue-500 sm:text-sm ${errors.objeto ? 'border-red-300 focus:border-red-500' : 'border-gray-300 focus:border-blue-500'}`}
                    required
                  />
                  {errors.objeto && (
                    <div className="absolute top-0 right-0 flex items-center pr-3 pt-3 pointer-events-none">
                      <ExclamationCircleIcon className="h-5 w-5 text-red-500" />
                    </div>
                  )}
                </div>
                {errors.objeto && (
                   <p className="mt-1 text-sm text-red-600">{errors.objeto}</p>
                 )}
              </div>
              <div>
                  <label htmlFor="observacoesGerais" className="block text-sm font-medium text-gray-700 mb-1">
                    Observações Gerais
                  </label>
                  <textarea
                    id="observacoesGerais"
                    name="observacoesGerais"
                    rows={3}
                    value={formData.observacoesGerais}
                    onChange={handleInputChange}
                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
                  />
                </div>
              </div>
            )}

            {/* Aba de Dados Licitatórios (Primeira Fase) */}
            {activeTab === 'dadosLicitatorio' && formData.tipoProcesso === 'licitatorio-primeira-fase' && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label htmlFor="modalidadeLicitacao" className="block text-sm font-medium text-gray-700 mb-1">
                      Modalidade da Licitação *
                    </label>
                    <div className="flex space-x-2">
                      <select
                        id="modalidadeLicitacao"
                        name="modalidadeLicitacao"
                        value={formData.modalidadeLicitacao}
                        onChange={handleInputChange}
                        className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
                        required
                      >
                        <option value="">Selecione uma modalidade</option>
                        {modalidadesLicitacao.map((modalidade) => (
                          <option key={modalidade.id} value={modalidade.nome}>
                            {modalidade.nome}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => setModalModalidadeAberto(true)}
                        className="mt-1 inline-flex items-center px-3 py-2 border border-transparent text-sm leading-4 font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                      >
                        <PlusIcon className="h-4 w-4 mr-1" />
                        Cadastrar
                      </button>
                    </div>
                  </div>
                  <div>
                    <label htmlFor="numeroLicitacao" className="block text-sm font-medium text-gray-700 mb-1">
                      Número da Licitação *
                    </label>
                    <input
                      type="text"
                      id="numeroLicitacao"
                      name="numeroLicitacao"
                      value={formData.numeroLicitacao}
                      onChange={handleInputChange}
                      className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
                      required
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label htmlFor="valorMedio" className="block text-sm font-medium text-gray-700 mb-1">
                      Valor Médio *
                    </label>
                    <div className="relative mt-1 rounded-md shadow-sm">
                      <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                        <span className="text-gray-500 sm:text-sm">R$</span>
                      </div>
                      <input
                        type="text"
                        id="valorMedio"
                        name="valorMedio"
                        value={formData.valorMedio ? new Intl.NumberFormat('pt-BR', {
                          style: 'currency',
                          currency: 'BRL'
                        }).format(formData.valorMedio) : 'R$ 0,00'}
                        onChange={(e) => handleCurrencyInput(e.target.value, setFormData, 'valorMedio', formData)}
                        className="block w-full rounded-md border-gray-300 pl-10 focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
                        required
                      />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="contratoAnterior" className="block text-sm font-medium text-gray-700 mb-1">
                      Contrato Anterior Relacionado
                    </label>
                    <input
                      type="text"
                      id="contratoAnterior"
                      name="contratoAnterior"
                      value={formData.contratoAnterior}
                      onChange={handleInputChange}
                      className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
                    />
                  </div>
                </div>
                
                {/* Fiscais Designados */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Fiscais Designados *
                  </label>
                  <div className="flex items-start space-x-2 mb-2">
                    <select
                      value={novoFiscal}
                      onChange={(e) => setNovoFiscal(e.target.value)}
                      className="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
                    >
                      <option value="">Selecione um fiscal</option>
                      {fiscaisDisponiveis.map((fiscal) => (
                        <option key={fiscal.id} value={fiscal.nome}>
                          {fiscal.nome}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={handleAddFiscal}
                      className="inline-flex items-center px-3 py-2 border border-transparent text-sm leading-4 font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                    >
                      Adicionar
                    </button>
                    <button
                      type="button"
                      onClick={() => setModalFiscalAberto(true)}
                      className="inline-flex items-center px-3 py-2 border border-transparent text-sm leading-4 font-medium rounded-md shadow-sm text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500"
                    >
                      <PlusIcon className="h-4 w-4 mr-1" />
                      Cadastrar Fiscal
                    </button>
                  </div>
                  {formData.fiscaisDesignados.length > 0 ? (
                    <ul className="mt-2 divide-y divide-gray-200 border border-gray-200 rounded-md">
                      {formData.fiscaisDesignados.map((fiscal, index) => (
                        <li key={index} className="flex items-center justify-between py-2 px-3">
                          <span className="text-sm text-gray-700">{fiscal}</span>
                          <button
                            type="button"
                            onClick={() => handleRemoveFiscal(index)}
                            className="text-red-600 hover:text-red-800 text-sm"
                          >
                            Remover
                          </button>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-sm text-gray-500 mt-2">Nenhum fiscal adicionado</p>
                  )}
                </div>
                
                {/* Checklist Preparatório */}
                <div>
                  <h3 className="text-lg font-medium text-gray-900 mb-4">Checklist Preparatório - Primeira Fase do Processo Licitatório</h3>
                  <div className="space-y-6">
                    {/* Agrupar por categoria */}
                    {Object.entries(
                      formData.checklistPreparatorio.reduce((acc, item, index) => {
                        const categoria = item.categoria || 'Outros';
                        if (!acc[categoria]) acc[categoria] = [];
                        acc[categoria].push({ ...item, originalIndex: index });
                        return acc;
                      }, {})
                    ).map(([categoria, itens]) => (
                      <div key={categoria} className="bg-white border border-gray-200 rounded-lg shadow-sm">
                        <div className="bg-gray-50 px-4 py-3 border-b border-gray-200 rounded-t-lg">
                          <h4 className="text-md font-semibold text-gray-800">{categoria}</h4>
                        </div>
                        <div className="p-4 space-y-4">
                          {itens.map((item) => (
                            <div key={item.originalIndex} className="border-b border-gray-100 pb-4 last:border-b-0 last:pb-0">
                              <div className="mb-3">
                                <p className="text-sm font-medium text-gray-700 mb-3">{item.pergunta}</p>
                                
                                {/* Opções de resposta com visual melhorado */}
                                <div className="flex flex-wrap gap-3">
                                   <label className={`inline-flex items-center px-3 py-2 rounded-md border cursor-pointer transition-colors duration-200 hover:bg-gray-50 ${
                                     item.resposta === 'sim' ? 'border-green-500 bg-green-50 text-green-700' : 'border-gray-300 text-gray-700'
                                   }`}>
                                     <input
                                       type="radio"
                                       value="sim"
                                       checked={item.resposta === 'sim'}
                                       onChange={(e) => handleChecklistChange(item.originalIndex, 'resposta', e.target.value)}
                                       className="h-4 w-4 text-green-600 focus:ring-green-500 border-gray-300"
                                     />
                                     <span className="ml-2 text-sm font-medium">✓ Sim</span>
                                   </label>
                                   
                                   <label className={`inline-flex items-center px-3 py-2 rounded-md border cursor-pointer transition-colors duration-200 hover:bg-gray-50 ${
                                     item.resposta === 'nao' ? 'border-red-500 bg-red-50 text-red-700' : 'border-gray-300 text-gray-700'
                                   }`}>
                                     <input
                                       type="radio"
                                       value="nao"
                                       checked={item.resposta === 'nao'}
                                       onChange={(e) => handleChecklistChange(item.originalIndex, 'resposta', e.target.value)}
                                       className="h-4 w-4 text-red-600 focus:ring-red-500 border-gray-300"
                                     />
                                     <span className="ml-2 text-sm font-medium">✗ Não</span>
                                   </label>
                                   
                                   <label className={`inline-flex items-center px-3 py-2 rounded-md border cursor-pointer transition-colors duration-200 hover:bg-gray-50 ${
                                     item.resposta === 'na' ? 'border-yellow-500 bg-yellow-50 text-yellow-700' : 'border-gray-300 text-gray-700'
                                   }`}>
                                     <input
                                       type="radio"
                                       value="na"
                                       checked={item.resposta === 'na'}
                                       onChange={(e) => handleChecklistChange(item.originalIndex, 'resposta', e.target.value)}
                                       className="h-4 w-4 text-yellow-600 focus:ring-yellow-500 border-gray-300"
                                     />
                                     <span className="ml-2 text-sm font-medium">— Não se aplica</span>
                                   </label>
                                 </div>
                              </div>
                              
                              {/* Campo de observação - obrigatório quando resposta for "Não" */}
                              {(item.resposta === 'nao' || item.observacao) && (
                                <div className="mt-3">
                                  <label htmlFor={`observacao-${item.originalIndex}`} className="block text-sm font-medium text-gray-700 mb-1">
                                    Observações {item.resposta === 'nao' && <span className="text-red-500">*</span>}
                                  </label>
                                  <textarea
                                    id={`observacao-${item.originalIndex}`}
                                    value={item.observacao}
                                    onChange={(e) => handleChecklistChange(item.originalIndex, 'observacao', e.target.value)}
                                    rows={3}
                                    className={`block w-full rounded-md shadow-sm focus:ring-blue-500 sm:text-sm ${
                                      item.resposta === 'nao' && !item.observacao 
                                        ? 'border-red-300 focus:border-red-500' 
                                        : 'border-gray-300 focus:border-blue-500'
                                    }`}
                                    placeholder={item.resposta === 'nao' 
                                      ? 'Justifique o motivo da resposta negativa (obrigatório)' 
                                      : 'Detalhes, restrições ou justificativas (opcional)'
                                    }
                                    required={item.resposta === 'nao'}
                                  />
                                  {item.resposta === 'nao' && !item.observacao && (
                                    <p className="mt-1 text-sm text-red-600">Observação obrigatória para respostas negativas</p>
                                  )}
                                </div>
                              )}
                              
                              {/* Botão para adicionar observação quando não há resposta "Não" */}
                              {item.resposta !== 'nao' && !item.observacao && (
                                <div className="mt-3">
                                  <button
                                    type="button"
                                    onClick={() => handleChecklistChange(item.originalIndex, 'observacao', ' ')}
                                    className="text-sm text-blue-600 hover:text-blue-800 font-medium"
                                  >
                                    + Adicionar observação
                                  </button>
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Aba de Dados de Execução */}
            {activeTab === 'dadosExecucao' && formData.tipoProcesso === 'licitatorio-execucao' && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label htmlFor="dataInicio" className="block text-sm font-medium text-gray-700 mb-1">
                      Data de Início *
                    </label>
                    <input
                      type="date"
                      id="dataInicio"
                      name="dataInicio"
                      value={formData.dataInicio}
                      onChange={handleInputChange}
                      className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
                      required
                    />
                  </div>
                  <div>
                    <label htmlFor="prazoExecucao" className="block text-sm font-medium text-gray-700 mb-1">
                      Prazo de Execução (dias) *
                    </label>
                    <input
                      type="number"
                      id="prazoExecucao"
                      name="prazoExecucao"
                      value={formData.prazoExecucao}
                      onChange={handleInputChange}
                      min="1"
                      className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
                      required
                    />
                  </div>
                </div>
                
                {/* Empenhos, Notas Fiscais e Ordens de Pagamento */}
                <div>
                  <h3 className="text-lg font-medium text-gray-900 mb-3">Empenhos e Pagamentos</h3>
                  
                  {/* Adicionar Novo Empenho */}
                  <div className="mb-4 p-4 border border-gray-200 rounded-md bg-gray-50">
                    <h4 className="text-sm font-medium text-gray-700 mb-2">Adicionar Novo Empenho</h4>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div>
                        <label htmlFor="empenhoNumero" className="block text-xs font-medium text-gray-700 mb-1">
                          Número
                        </label>
                        <input
                          type="text"
                          id="empenhoNumero"
                          value={novoEmpenho.numero}
                          onChange={(e) => setNovoEmpenho({...novoEmpenho, numero: e.target.value})}
                          className="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
                        />
                      </div>
                      <div>
                        <label htmlFor="empenhoValor" className="block text-xs font-medium text-gray-700 mb-1">
                          Valor
                        </label>
                        <div className="relative rounded-md shadow-sm">
                          <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                            <span className="text-gray-500 sm:text-sm">R$</span>
                          </div>
                          <input
                            type="text"
                            id="empenhoValor"
                            value={novoEmpenho.valor ? new Intl.NumberFormat('pt-BR', {
                              style: 'currency',
                              currency: 'BRL'
                            }).format(novoEmpenho.valor) : 'R$ 0,00'}
                            onChange={(e) => handleCurrencyInput(e.target.value, setNovoEmpenho, 'valor', novoEmpenho)}
                            className="block w-full rounded-md border-gray-300 pl-10 focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
                          />
                        </div>
                      </div>
                      <div>
                        <label htmlFor="empenhoData" className="block text-xs font-medium text-gray-700 mb-1">
                          Data
                        </label>
                        <input
                          type="date"
                          id="empenhoData"
                          value={novoEmpenho.data}
                          onChange={(e) => setNovoEmpenho({...novoEmpenho, data: e.target.value})}
                          className="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
                        />
                      </div>
                    </div>
                    <div className="mt-3 text-right">
                      <button
                        type="button"
                        onClick={handleAddEmpenho}
                        className="inline-flex items-center px-3 py-2 border border-transparent text-sm leading-4 font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                      >
                        Adicionar Empenho
                      </button>
                    </div>
                  </div>
                  
                  {/* Lista de Empenhos */}
                  {formData.empenhos.length > 0 ? (
                    <div className="space-y-6">
                      {formData.empenhos.map((empenho, empenhoIndex) => (
                        <div key={empenhoIndex} className="border border-gray-200 rounded-md overflow-hidden">
                          <div className="bg-gray-100 px-4 py-3 flex justify-between items-center">
                            <h4 className="text-sm font-medium text-gray-700">
                              Empenho: {empenho.numero} - {formatCurrency(empenho.valor)} - {new Date(empenho.data).toLocaleDateString('pt-BR')}
                            </h4>
                            <button
                              type="button"
                              onClick={() => handleRemoveEmpenho(empenhoIndex)}
                              className="text-red-600 hover:text-red-800 text-sm"
                            >
                              Remover
                            </button>
                          </div>
                          
                          <div className="p-4">
                            {/* Saldos */}
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                              <div className="bg-blue-50 p-3 rounded-md">
                                <span className="block text-xs font-medium text-gray-500">Saldo do Empenho:</span>
                                <span className="text-sm font-semibold text-gray-900">
                                  {formatCurrency(calcularSaldoEmpenho(empenho))}
                                </span>
                              </div>
                              <div className="bg-green-50 p-3 rounded-md">
                                <span className="block text-xs font-medium text-gray-500">Total de Notas Fiscais:</span>
                                <span className="text-sm font-semibold text-gray-900">
                                  {formatCurrency(empenho.notasFiscais.reduce((sum, nf) => sum + parseFloat(nf.valor || 0), 0))}
                                </span>
                              </div>
                              <div className="bg-yellow-50 p-3 rounded-md">
                                <span className="block text-xs font-medium text-gray-500">Saldo a Pagar:</span>
                                <span className="text-sm font-semibold text-gray-900">
                                  {formatCurrency(calcularSaldoPagar(empenho))}
                                </span>
                              </div>
                            </div>
                            
                            {/* Adicionar Nota Fiscal */}
                            <div className="mb-4 p-3 border border-gray-200 rounded-md bg-gray-50">
                              <h5 className="text-xs font-medium text-gray-700 mb-2">Adicionar Nota Fiscal</h5>
                              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                                <div>
                                  <label htmlFor={`nfNumero-${empenhoIndex}`} className="block text-xs font-medium text-gray-700 mb-1">
                                    Número
                                  </label>
                                  <input
                                    type="text"
                                    id={`nfNumero-${empenhoIndex}`}
                                    value={novaNotaFiscal.empenhoIndex === empenhoIndex ? novaNotaFiscal.numero : ''}
                                    onChange={(e) => setNovaNotaFiscal({...novaNotaFiscal, empenhoIndex, numero: e.target.value})}
                                    className="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-xs"
                                  />
                                </div>
                                <div>
                                  <label htmlFor={`nfValor-${empenhoIndex}`} className="block text-xs font-medium text-gray-700 mb-1">
                                    Valor
                                  </label>
                                  <div className="relative rounded-md shadow-sm">
                                    <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                                      <span className="text-gray-500 sm:text-sm">R$</span>
                                    </div>
                                    <input
                                      type="text"
                                      id={`nfValor-${empenhoIndex}`}
                                      value={novaNotaFiscal.empenhoIndex === empenhoIndex ? 
                                        (novaNotaFiscal.valor ? new Intl.NumberFormat('pt-BR', {
                                          style: 'currency',
                                          currency: 'BRL'
                                        }).format(novaNotaFiscal.valor) : 'R$ 0,00') : ''}
                                      onChange={(e) => handleCurrencyInput(e.target.value, setNovaNotaFiscal, 'valor', novaNotaFiscal)}
                                      className="block w-full rounded-md border-gray-300 pl-10 focus:border-blue-500 focus:ring-blue-500 sm:text-xs"
                                    />
                                  </div>
                                </div>
                                <div>
                                  <label htmlFor={`nfData-${empenhoIndex}`} className="block text-xs font-medium text-gray-700 mb-1">
                                    Data
                                  </label>
                                  <div className="flex items-center space-x-2">
                                    <input
                                      type="date"
                                      id={`nfData-${empenhoIndex}`}
                                      value={novaNotaFiscal.empenhoIndex === empenhoIndex ? novaNotaFiscal.data : ''}
                                      onChange={(e) => setNovaNotaFiscal({...novaNotaFiscal, empenhoIndex, data: e.target.value})}
                                      className="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-xs"
                                    />
                                    <button
                                      type="button"
                                      onClick={handleAddNotaFiscal}
                                      className="inline-flex items-center px-2 py-1 border border-transparent text-xs font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                                    >
                                      Adicionar
                                    </button>
                                  </div>
                                </div>
                              </div>
                            </div>
                            
                            {/* Lista de Notas Fiscais */}
                            {empenho.notasFiscais.length > 0 && (
                              <div className="mb-4">
                                <h5 className="text-xs font-medium text-gray-700 mb-2">Notas Fiscais</h5>
                                <div className="overflow-x-auto">
                                  <table className="min-w-full divide-y divide-gray-200">
                                    <thead className="bg-gray-50">
                                      <tr>
                                        <th scope="col" className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Número</th>
                                        <th scope="col" className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Valor</th>
                                        <th scope="col" className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Data</th>
                                        <th scope="col" className="px-3 py-2 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Ações</th>
                                      </tr>
                                    </thead>
                                    <tbody className="bg-white divide-y divide-gray-200">
                                      {empenho.notasFiscais.map((nf, nfIndex) => (
                                        <tr key={nfIndex}>
                                          <td className="px-3 py-2 whitespace-nowrap text-xs text-gray-900">{nf.numero}</td>
                                          <td className="px-3 py-2 whitespace-nowrap text-xs text-gray-900">{formatCurrency(nf.valor)}</td>
                                          <td className="px-3 py-2 whitespace-nowrap text-xs text-gray-900">{new Date(nf.data).toLocaleDateString('pt-BR')}</td>
                                          <td className="px-3 py-2 whitespace-nowrap text-right text-xs font-medium">
                                            <button
                                              type="button"
                                              onClick={() => handleRemoveNotaFiscal(empenhoIndex, nfIndex)}
                                              className="text-red-600 hover:text-red-800"
                                            >
                                              Remover
                                            </button>
                                          </td>
                                        </tr>
                                      ))}
                                    </tbody>
                                  </table>
                                </div>
                              </div>
                            )}
                            
                            {/* Adicionar Ordem de Pagamento */}
                            <div className="mb-4 p-3 border border-gray-200 rounded-md bg-gray-50">
                              <h5 className="text-xs font-medium text-gray-700 mb-2">Adicionar Ordem de Pagamento</h5>
                              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                                <div>
                                  <label htmlFor={`opNumero-${empenhoIndex}`} className="block text-xs font-medium text-gray-700 mb-1">
                                    Número
                                  </label>
                                  <input
                                    type="text"
                                    id={`opNumero-${empenhoIndex}`}
                                    value={novaOrdemPagamento.empenhoIndex === empenhoIndex ? novaOrdemPagamento.numero : ''}
                                    onChange={(e) => setNovaOrdemPagamento({...novaOrdemPagamento, empenhoIndex, numero: e.target.value})}
                                    className="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-xs"
                                  />
                                </div>
                                <div>
                                  <label htmlFor={`opValor-${empenhoIndex}`} className="block text-xs font-medium text-gray-700 mb-1">
                                    Valor
                                  </label>
                                  <div className="relative rounded-md shadow-sm">
                                    <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                                      <span className="text-gray-500 sm:text-sm">R$</span>
                                    </div>
                                    <input
                                      type="text"
                                      id={`opValor-${empenhoIndex}`}
                                      value={novaOrdemPagamento.empenhoIndex === empenhoIndex ? 
                                        (novaOrdemPagamento.valor ? new Intl.NumberFormat('pt-BR', {
                                          style: 'currency',
                                          currency: 'BRL'
                                        }).format(novaOrdemPagamento.valor) : 'R$ 0,00') : ''}
                                      onChange={(e) => handleCurrencyInput(e.target.value, setNovaOrdemPagamento, 'valor', novaOrdemPagamento)}
                                      className="block w-full rounded-md border-gray-300 pl-10 focus:border-blue-500 focus:ring-blue-500 sm:text-xs"
                                    />
                                  </div>
                                </div>
                                <div>
                                  <label htmlFor={`opData-${empenhoIndex}`} className="block text-xs font-medium text-gray-700 mb-1">
                                    Data
                                  </label>
                                  <div className="flex items-center space-x-2">
                                    <input
                                      type="date"
                                      id={`opData-${empenhoIndex}`}
                                      value={novaOrdemPagamento.empenhoIndex === empenhoIndex ? novaOrdemPagamento.data : ''}
                                      onChange={(e) => setNovaOrdemPagamento({...novaOrdemPagamento, empenhoIndex, data: e.target.value})}
                                      className="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-xs"
                                    />
                                    <button
                                      type="button"
                                      onClick={handleAddOrdemPagamento}
                                      className="inline-flex items-center px-2 py-1 border border-transparent text-xs font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                                    >
                                      Adicionar
                                    </button>
                                  </div>
                                </div>
                              </div>
                            </div>
                            
                            {/* Lista de Ordens de Pagamento */}
                            {empenho.ordens.length > 0 && (
                              <div>
                                <h5 className="text-xs font-medium text-gray-700 mb-2">Ordens de Pagamento</h5>
                                <div className="overflow-x-auto">
                                  <table className="min-w-full divide-y divide-gray-200">
                                    <thead className="bg-gray-50">
                                      <tr>
                                        <th scope="col" className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Número</th>
                                        <th scope="col" className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Valor</th>
                                        <th scope="col" className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Data</th>
                                        <th scope="col" className="px-3 py-2 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Ações</th>
                                      </tr>
                                    </thead>
                                    <tbody className="bg-white divide-y divide-gray-200">
                                      {empenho.ordens.map((ordem, ordemIndex) => (
                                        <tr key={ordemIndex}>
                                          <td className="px-3 py-2 whitespace-nowrap text-xs text-gray-900">{ordem.numero}</td>
                                          <td className="px-3 py-2 whitespace-nowrap text-xs text-gray-900">{formatCurrency(ordem.valor)}</td>
                                          <td className="px-3 py-2 whitespace-nowrap text-xs text-gray-900">{new Date(ordem.data).toLocaleDateString('pt-BR')}</td>
                                          <td className="px-3 py-2 whitespace-nowrap text-right text-xs font-medium">
                                            <button
                                              type="button"
                                              onClick={() => handleRemoveOrdemPagamento(empenhoIndex, ordemIndex)}
                                              className="text-red-600 hover:text-red-800"
                                            >
                                              Remover
                                            </button>
                                          </td>
                                        </tr>
                                      ))}
                                    </tbody>
                                  </table>
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-gray-500 mt-2">Nenhum empenho adicionado</p>
                  )}
                </div>
              </div>
            )}

            {/* Aba de Outros Processos */}
            {activeTab === 'dadosOutros' && formData.tipoProcesso === 'outros' && (
              <div className="space-y-6">
                <div>
                  <label htmlFor="natureza" className="block text-sm font-medium text-gray-700 mb-1">
                    Natureza e Objeto do Processo *
                  </label>
                  <textarea
                    id="natureza"
                    name="natureza"
                    rows={4}
                    value={formData.natureza}
                    onChange={handleInputChange}
                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
                    required
                  />
                </div>
                <div>
                  <label htmlFor="legislacaoAplicavel" className="block text-sm font-medium text-gray-700 mb-1">
                    Legislação Aplicável
                  </label>
                  <div className="flex space-x-2">
                    <select
                      id="legislacaoAplicavel"
                      name="legislacaoAplicavel"
                      value={formData.legislacaoAplicavel}
                      onChange={handleInputChange}
                      className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
                    >
                      <option value="">Selecione a legislação aplicável</option>
                      {legislacoesAplicaveis.map((legislacao) => (
                        <option key={legislacao.id} value={legislacao.descricao}>
                          {legislacao.descricao}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => setModalLegislacaoAberto(true)}
                      className="mt-1 inline-flex items-center px-3 py-2 border border-transparent text-sm leading-4 font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                    >
                      <PlusIcon className="h-4 w-4 mr-1" />
                      Cadastrar
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Aba de Anexos */}
            {activeTab === 'anexos' && (
              <div className="space-y-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Anexar Documentos
                  </label>
                  <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-gray-300 border-dashed rounded-md">
                    <div className="space-y-1 text-center">
                      <PaperClipIcon className="mx-auto h-12 w-12 text-gray-400" />
                      <div className="flex text-sm text-gray-600">
                        <label
                          htmlFor="file-upload"
                          className="relative cursor-pointer bg-white rounded-md font-medium text-blue-600 hover:text-blue-500 focus-within:outline-none focus-within:ring-2 focus-within:ring-offset-2 focus-within:ring-blue-500"
                        >
                          <span>Carregar arquivos</span>
                          <input
                            id="file-upload"
                            name="file-upload"
                            type="file"
                            className="sr-only"
                            multiple
                            onChange={handleFileChange}
                            accept=".pdf,.docx,.doc,.jpg,.jpeg,.png"
                          />
                        </label>
                        <p className="pl-1">ou arraste e solte</p>
                      </div>
                      <p className="text-xs text-gray-500">PDF, DOCX, ou imagens até 10MB</p>
                    </div>
                  </div>
                </div>
                
                {/* Lista de Anexos */}
                {formData.anexos.length > 0 && (
                  <div>
                    <h3 className="text-sm font-medium text-gray-700 mb-2">Documentos Anexados</h3>
                    <ul className="divide-y divide-gray-200 border border-gray-200 rounded-md">
                      {formData.anexos.map((anexo, index) => (
                        <li key={index} className="flex items-center justify-between py-3 pl-3 pr-4 text-sm">
                          <div className="flex items-center">
                            <PaperClipIcon className="flex-shrink-0 h-5 w-5 text-gray-400 mr-2" />
                            <span className="ml-2 flex-1 w-0 truncate">{anexo.name}</span>
                          </div>
                          <div className="ml-4 flex-shrink-0">
                            <button
                              type="button"
                              onClick={() => handleRemoveAnexo(index)}
                              className="font-medium text-red-600 hover:text-red-500"
                            >
                              Remover
                            </button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>
        </form>
        
        <div className="px-6 py-4 bg-gray-50 border-t border-gray-200 flex justify-between">
          <div className="flex items-center">
            {modoEdicao && (
              <>
                <button
                  type="button"
                  className="mr-3 px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-red-600 hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
                  onClick={() => {
                    if (window.confirm('Tem certeza que deseja excluir este processo? Esta ação não pode ser desfeita.')) {
                      // Chamar a função de exclusão do componente pai
                      if (typeof onSubmit === 'function') {
                        onSubmit({ id: formData.id, _action: 'delete' });
                        onClose();
                      }
                    }
                  }}
                >
                  Excluir Processo
                </button>
                <p className="text-sm text-gray-500">* Campos obrigatórios para salvar: Tipo de Processo, Número, Origem e Objeto</p>
              </>
            )}
            {!modoEdicao && (
              <p className="text-sm text-gray-500">* Campos obrigatórios para salvar: Tipo de Processo, Número, Origem e Objeto</p>
            )}
          </div>
          <div className="flex space-x-3">
            <button
              type="button"
              className="px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
              onClick={onClose}
            >
              Cancelar
            </button>
            <button
              type="submit"
              form="novo-processo-form"
              className="inline-flex justify-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-600"
              onClick={handleSubmit}
            >
              {modoEdicao ? 'Salvar Alterações' : 'Salvar'}
            </button>
          </div>
        </div>
        
        {/* Modal para cadastro de Origem do Processo */}
        {modalOrigemAberto && (
          <div className="fixed inset-0 bg-gray-500 bg-opacity-75 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 max-w-md w-full">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-medium text-gray-900">Cadastrar Nova Origem</h3>
                <button
                  type="button"
                  onClick={() => setModalOrigemAberto(false)}
                  className="text-gray-400 hover:text-gray-500"
                >
                  <XMarkIcon className="h-6 w-6" />
                </button>
              </div>
              <div className="space-y-4">
                <div>
                  <label htmlFor="novaOrigem" className="block text-sm font-medium text-gray-700 mb-1">
                    Nome da Origem
                  </label>
                  <input
                    type="text"
                    id="novaOrigem"
                    value={novaOrigem}
                    onChange={(e) => setNovaOrigem(e.target.value)}
                    className="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
                  />
                </div>
                <div className="flex justify-end space-x-3">
                  <button
                    type="button"
                    onClick={() => setModalOrigemAberto(false)}
                    className="px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={handleAdicionarOrigem}
                    className="px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                  >
                    Salvar
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
        
        {/* Modal para cadastro de Legislação Aplicável */}
        {modalLegislacaoAberto && (
          <div className="fixed inset-0 bg-gray-500 bg-opacity-75 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 max-w-md w-full">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-medium text-gray-900">Cadastrar Nova Legislação</h3>
                <button
                  type="button"
                  onClick={() => setModalLegislacaoAberto(false)}
                  className="text-gray-400 hover:text-gray-500"
                >
                  <XMarkIcon className="h-6 w-6" />
                </button>
              </div>
              <div className="space-y-4">
                <div>
                  <label htmlFor="novaLegislacao" className="block text-sm font-medium text-gray-700 mb-1">
                    Descrição da Legislação
                  </label>
                  <input
                    type="text"
                    id="novaLegislacao"
                    value={novaLegislacao}
                    onChange={(e) => setNovaLegislacao(e.target.value)}
                    className="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
                  />
                </div>
                <div className="flex justify-end space-x-3">
                  <button
                    type="button"
                    onClick={() => setModalLegislacaoAberto(false)}
                    className="px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={handleAdicionarLegislacao}
                    className="px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                  >
                    Salvar
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
        
        {/* Modal para cadastro de Fiscal */}
        {modalFiscalAberto && (
          <div className="fixed inset-0 bg-gray-500 bg-opacity-75 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 max-w-md w-full">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-medium text-gray-900">Cadastrar Novo Fiscal</h3>
                <button
                  type="button"
                  onClick={() => setModalFiscalAberto(false)}
                  className="text-gray-400 hover:text-gray-500"
                >
                  <XMarkIcon className="h-6 w-6" />
                </button>
              </div>
              <div className="space-y-4">
                <div>
                  <label htmlFor="novoFiscalNome" className="block text-sm font-medium text-gray-700 mb-1">
                    Nome do Fiscal
                  </label>
                  <input
                    type="text"
                    id="novoFiscalNome"
                    value={novoFiscalCompleto.nome}
                    onChange={(e) => setNovoFiscalCompleto({...novoFiscalCompleto, nome: e.target.value})}
                    className="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="novoFiscalCargo" className="block text-sm font-medium text-gray-700 mb-1">
                    Cargo
                  </label>
                  <input
                    type="text"
                    id="novoFiscalCargo"
                    value={novoFiscalCompleto.cargo}
                    onChange={(e) => setNovoFiscalCompleto({...novoFiscalCompleto, cargo: e.target.value})}
                    className="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="novoFiscalMatricula" className="block text-sm font-medium text-gray-700 mb-1">
                    Matrícula
                  </label>
                  <input
                    type="text"
                    id="novoFiscalMatricula"
                    value={novoFiscalCompleto.matricula}
                    onChange={(e) => setNovoFiscalCompleto({...novoFiscalCompleto, matricula: e.target.value})}
                    className="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
                  />
                </div>
                <div className="flex justify-end space-x-3">
                  <button
                    type="button"
                    onClick={() => setModalFiscalAberto(false)}
                    className="px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={handleAdicionarFiscal}
                    className="px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                  >
                    Salvar
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
        
        {/* Modal para cadastro de Modalidade de Licitação */}
        {modalModalidadeAberto && (
          <div className="fixed inset-0 bg-gray-500 bg-opacity-75 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 max-w-md w-full">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-medium text-gray-900">Cadastrar Nova Modalidade</h3>
                <button
                  type="button"
                  onClick={() => setModalModalidadeAberto(false)}
                  className="text-gray-400 hover:text-gray-500"
                >
                  <XMarkIcon className="h-6 w-6" />
                </button>
              </div>
              <div className="space-y-4">
                <div>
                  <label htmlFor="novaModalidade" className="block text-sm font-medium text-gray-700 mb-1">
                    Nome da Modalidade
                  </label>
                  <input
                    type="text"
                    id="novaModalidade"
                    value={novaModalidade}
                    onChange={(e) => setNovaModalidade(e.target.value)}
                    className="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
                  />
                </div>
                <div className="flex justify-end space-x-3">
                  <button
                    type="button"
                    onClick={() => setModalModalidadeAberto(false)}
                    className="px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={handleAdicionarModalidade}
                    className="px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                  >
                    Salvar
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default NovoProcessoForm;