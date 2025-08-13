import React, { useState, useEffect } from 'react'
import { PlusIcon, PencilIcon, TrashIcon } from '@heroicons/react/24/outline'
import { configService } from '../services/configService'
import { responsaveisService } from '../services/responsaveisService'
import { secretariasService } from '../services/secretariasService'

const Configuracoes = () => {
  // Estados para cada tipo de configuração
  const [origens, setOrigens] = useState([])
  const [legislacoes, setLegislacoes] = useState([])
  const [fiscais, setFiscais] = useState([])
  const [modalidades, setModalidades] = useState([])
  const [responsaveis, setResponsaveis] = useState([])
  const [secretarias, setSecretarias] = useState([])
  
  // Estados para novos itens
  const [novaOrigem, setNovaOrigem] = useState('')
  const [novaLegislacao, setNovaLegislacao] = useState('')
  const [novoFiscal, setNovoFiscal] = useState({ nome: '', cargo: '', matricula: '' })
  const [novaModalidade, setNovaModalidade] = useState('')
  const [novoResponsavel, setNovoResponsavel] = useState({ nome: '', funcao: '', matricula: '' })
  const [novaSecretaria, setNovaSecretaria] = useState('')
  
  // Estados para edição
  const [editandoOrigem, setEditandoOrigem] = useState(null)
  const [editandoLegislacao, setEditandoLegislacao] = useState(null)
  const [editandoFiscal, setEditandoFiscal] = useState(null)
  const [editandoModalidade, setEditandoModalidade] = useState(null)
  const [editandoResponsavel, setEditandoResponsavel] = useState(null)
  const [editandoSecretaria, setEditandoSecretaria] = useState(null)
  const [mensagem, setMensagem] = useState({ tipo: '', texto: '' })
  
  // Estado para controlar a aba ativa
  const [abaAtiva, setAbaAtiva] = useState('origens')

  // Carregar dados do serviço de configurações
  useEffect(() => {
    const carregarDados = async () => {
      try {
        // Carregar origens
        const origensData = await configService.getOrigens();
        setOrigens(Array.isArray(origensData) ? origensData : []);
        
        // Carregar legislações
        const legislacoesData = await configService.getLegislacoes();
        setLegislacoes(Array.isArray(legislacoesData) ? legislacoesData : []);
        
        // Carregar fiscais
        const fiscaisData = await configService.getFiscais();
        setFiscais(Array.isArray(fiscaisData) ? fiscaisData : []);
        
        // Carregar modalidades
        const modalidadesData = await configService.getModalidades();
        setModalidades(Array.isArray(modalidadesData) ? modalidadesData : []);
        
        // Carregar responsáveis
        const responsaveisData = await responsaveisService.getResponsaveis();
        setResponsaveis(Array.isArray(responsaveisData?.data?.responsaveis) ? responsaveisData.data.responsaveis : []);
        
        // Carregar secretarias
        const secretariasData = await secretariasService.getSecretarias();
        setSecretarias(Array.isArray(secretariasData?.data?.secretarias) ? secretariasData.data.secretarias : []);
      } catch (error) {
        console.error('Erro ao carregar configurações:', error);
        // Garantir que os estados permaneçam como arrays em caso de erro
        setOrigens([]);
        setLegislacoes([]);
        setFiscais([]);
        setModalidades([]);
        setResponsaveis([]);
        setSecretarias([]);
      }
    };
    
    carregarDados();
  }, [])

  // Funções para adicionar novos itens
  const adicionarOrigem = async () => {
    if (novaOrigem.trim()) {
      if (editandoOrigem !== null) {
        // Editar origem existente
        // Em uma implementação real, aqui seria feita uma chamada à API para atualizar
        const origensAtualizadas = origens.map(origem => 
          origem.id === editandoOrigem ? { ...origem, nome: novaOrigem } : origem
        )
        setOrigens(origensAtualizadas)
        setEditandoOrigem(null)
      } else {
        // Adicionar nova origem
        try {
          const response = await configService.addOrigem({ nome: novaOrigem.trim() })
          if (response.success) {
            setOrigens([...origens, response.data])
          }
        } catch (error) {
          console.error('Erro ao adicionar origem:', error)
        }
      }
      setNovaOrigem('')
    }
  }

  const adicionarLegislacao = async () => {
    if (novaLegislacao.trim()) {
      if (editandoLegislacao !== null) {
        // Editar legislação existente
        // Em uma implementação real, aqui seria feita uma chamada à API para atualizar
        const legislacoesAtualizadas = legislacoes.map(legislacao => 
          legislacao.id === editandoLegislacao ? { ...legislacao, descricao: novaLegislacao } : legislacao
        )
        setLegislacoes(legislacoesAtualizadas)
        setEditandoLegislacao(null)
      } else {
        // Adicionar nova legislação
        try {
          const response = await configService.addLegislacao({ descricao: novaLegislacao.trim() })
          if (response.success) {
            setLegislacoes([...legislacoes, response.data])
          }
        } catch (error) {
          console.error('Erro ao adicionar legislação:', error)
        }
      }
      setNovaLegislacao('')
    }
  }

  const adicionarFiscal = async () => {
    if (novoFiscal.nome.trim() && novoFiscal.cargo.trim() && novoFiscal.matricula.trim()) {
      if (editandoFiscal !== null) {
        // Editar fiscal existente
        const fiscaisAtualizados = fiscais.map(fiscal => 
          fiscal.id === editandoFiscal ? { ...fiscal, ...novoFiscal } : fiscal
        )
        setFiscais(fiscaisAtualizados)
        setEditandoFiscal(null)
      } else {
        // Adicionar novo fiscal
        try {
          const response = await configService.addFiscal(novoFiscal)
          if (response.success) {
            setFiscais([...fiscais, response.data])
          }
        } catch (error) {
          console.error('Erro ao adicionar fiscal:', error)
        }
      }
      setNovoFiscal({ nome: '', cargo: '', matricula: '' })
    }
  }

  const adicionarModalidade = async () => {
    if (novaModalidade.trim()) {
      if (editandoModalidade !== null) {
        // Editar modalidade existente
        // Em uma implementação real, aqui seria feita uma chamada à API para atualizar
        const modalidadesAtualizadas = modalidades.map(modalidade => 
          modalidade.id === editandoModalidade ? { ...modalidade, nome: novaModalidade } : modalidade
        )
        setModalidades(modalidadesAtualizadas)
        setEditandoModalidade(null)
      } else {
        // Adicionar nova modalidade
        try {
          const response = await configService.addModalidade({ nome: novaModalidade.trim() })
          if (response.success) {
            setModalidades([...modalidades, response.data])
          }
        } catch (error) {
          console.error('Erro ao adicionar modalidade:', error)
        }
      }
      setNovaModalidade('')
    }
  }

  const adicionarResponsavel = async () => {
    // Para edição, exige pelo menos um campo; para criação, exige todos os campos
    const todosPreenchidos = novoResponsavel.nome.trim() && novoResponsavel.funcao.trim() && novoResponsavel.matricula.trim()
    const algumPreenchido = novoResponsavel.nome.trim() || novoResponsavel.funcao.trim() || novoResponsavel.matricula.trim()
    const podeEditar = editandoResponsavel !== null && algumPreenchido
    
    if (todosPreenchidos || podeEditar) {
      if (editandoResponsavel !== null) {
        // Editar responsável existente
        try {
          // Enviar apenas campos não vazios
          const dadosParaAtualizar = {}
          if (novoResponsavel.nome.trim()) dadosParaAtualizar.nome = novoResponsavel.nome.trim()
          if (novoResponsavel.funcao.trim()) dadosParaAtualizar.funcao = novoResponsavel.funcao.trim()
          if (novoResponsavel.matricula.trim()) dadosParaAtualizar.matricula = novoResponsavel.matricula.trim()
          
          const response = await responsaveisService.updateResponsavel(editandoResponsavel, dadosParaAtualizar)
          if (response.success) {
            const responsaveisAtualizados = responsaveis.map(responsavel => 
              responsavel.id === editandoResponsavel ? response.data.responsavel : responsavel
            )
            setResponsaveis(responsaveisAtualizados)
            setEditandoResponsavel(null)
            setMensagem({ tipo: 'sucesso', texto: 'Responsável atualizado com sucesso!' })
            setTimeout(() => setMensagem({ tipo: '', texto: '' }), 3000)
          }
        } catch (error) {
          console.error('Erro ao atualizar responsável:', error)
          setMensagem({ tipo: 'erro', texto: 'Erro ao atualizar responsável. Tente novamente.' })
          setTimeout(() => setMensagem({ tipo: '', texto: '' }), 3000)
        }
      } else {
        // Adicionar novo responsável
        try {
          const response = await responsaveisService.createResponsavel(novoResponsavel)
          if (response.success) {
            setResponsaveis([...responsaveis, response.data.responsavel])
            setMensagem({ tipo: 'sucesso', texto: 'Responsável adicionado com sucesso!' })
            setTimeout(() => setMensagem({ tipo: '', texto: '' }), 3000)
          }
        } catch (error) {
          console.error('Erro ao adicionar responsável:', error)
          let mensagemErro = 'Erro ao adicionar responsável. Tente novamente.'
          
          if (error.response?.data?.message) {
            mensagemErro = error.response.data.message
          } else if (error.response?.status === 400) {
            mensagemErro = 'Dados inválidos. Verifique se a matrícula já não existe.'
          }
          
          setMensagem({ tipo: 'erro', texto: mensagemErro })
          setTimeout(() => setMensagem({ tipo: '', texto: '' }), 3000)
        }
      }
      setNovoResponsavel({ nome: '', funcao: '', matricula: '' })
    } else {
      if (editandoResponsavel === null) {
        setMensagem({ tipo: 'erro', texto: 'Preencha todos os campos obrigatórios para criar um novo responsável.' })
      } else {
        setMensagem({ tipo: 'erro', texto: 'Preencha pelo menos um campo para atualizar o responsável.' })
      }
      setTimeout(() => setMensagem({ tipo: '', texto: '' }), 3000)
    }
  }

  const adicionarSecretaria = async () => {
    if (novaSecretaria.trim()) {
      if (editandoSecretaria !== null) {
        // Editar secretaria existente
        try {
          const response = await secretariasService.updateSecretaria(editandoSecretaria, { nome: novaSecretaria.trim() })
          if (response.success) {
            const secretariasAtualizadas = secretarias.map(secretaria => 
              secretaria.id === editandoSecretaria ? response.data.secretaria : secretaria
            )
            setSecretarias(secretariasAtualizadas)
            setEditandoSecretaria(null)
            setMensagem({ tipo: 'sucesso', texto: 'Secretaria atualizada com sucesso!' })
            setTimeout(() => setMensagem({ tipo: '', texto: '' }), 3000)
          }
        } catch (error) {
          console.error('Erro ao atualizar secretaria:', error)
          setMensagem({ tipo: 'erro', texto: 'Erro ao atualizar secretaria. Tente novamente.' })
          setTimeout(() => setMensagem({ tipo: '', texto: '' }), 3000)
        }
      } else {
        // Adicionar nova secretaria
        try {
          const response = await secretariasService.createSecretaria({ nome: novaSecretaria.trim() })
          if (response.success) {
            setSecretarias([...secretarias, response.data.secretaria])
            setMensagem({ tipo: 'sucesso', texto: 'Secretaria adicionada com sucesso!' })
            setTimeout(() => setMensagem({ tipo: '', texto: '' }), 3000)
          }
        } catch (error) {
          console.error('Erro ao adicionar secretaria:', error)
          let mensagemErro = 'Erro ao adicionar secretaria. Tente novamente.'
          
          if (error.response?.data?.message) {
            mensagemErro = error.response.data.message
          } else if (error.response?.status === 400) {
            mensagemErro = 'Dados inválidos. Verifique se o nome já não existe.'
          }
          
          setMensagem({ tipo: 'erro', texto: mensagemErro })
          setTimeout(() => setMensagem({ tipo: '', texto: '' }), 3000)
        }
      }
      setNovaSecretaria('')
    } else {
      setMensagem({ tipo: 'erro', texto: 'Preencha o nome da secretaria.' })
      setTimeout(() => setMensagem({ tipo: '', texto: '' }), 3000)
    }
  }

  // Funções para editar itens
  const editarOrigem = (id) => {
    const origem = origens.find(o => o.id === id)
    if (origem) {
      setNovaOrigem(origem.nome)
      setEditandoOrigem(id)
    }
  }

  const editarLegislacao = (id) => {
    const legislacao = legislacoes.find(l => l.id === id)
    if (legislacao) {
      setNovaLegislacao(legislacao.descricao)
      setEditandoLegislacao(id)
    }
  }

  const editarFiscal = (id) => {
    const fiscal = fiscais.find(f => f.id === id)
    if (fiscal) {
      setNovoFiscal({
        nome: fiscal.nome,
        cargo: fiscal.cargo,
        matricula: fiscal.matricula
      })
      setEditandoFiscal(id)
    }
  }

  const editarModalidade = (id) => {
    const modalidade = modalidades.find(m => m.id === id)
    if (modalidade) {
      setNovaModalidade(modalidade.nome)
      setEditandoModalidade(id)
    }
  }

  const editarResponsavel = (id) => {
    const responsavel = responsaveis.find(r => r.id === id)
    if (responsavel) {
      setNovoResponsavel({
        nome: responsavel.nome,
        funcao: responsavel.funcao,
        matricula: responsavel.matricula
      })
      setEditandoResponsavel(id)
    }
  }

  const editarSecretaria = (id) => {
    const secretaria = secretarias.find(s => s.id === id)
    if (secretaria) {
      setNovaSecretaria(secretaria.nome)
      setEditandoSecretaria(id)
    }
  }

  // Funções para remover itens
  const removerOrigem = (id) => {
    if (window.confirm('Tem certeza que deseja remover esta origem?')) {
      setOrigens(origens.filter(origem => origem.id !== id))
    }
  }

  const removerLegislacao = (id) => {
    if (window.confirm('Tem certeza que deseja remover esta legislação?')) {
      setLegislacoes(legislacoes.filter(legislacao => legislacao.id !== id))
    }
  }

  const removerFiscal = (id) => {
    if (window.confirm('Tem certeza que deseja remover este fiscal?')) {
      setFiscais(fiscais.filter(fiscal => fiscal.id !== id))
    }
  }

  const removerModalidade = (id) => {
    if (window.confirm('Tem certeza que deseja remover esta modalidade?')) {
      setModalidades(modalidades.filter(modalidade => modalidade.id !== id))
    }
  }

  const removerResponsavel = async (id) => {
    if (window.confirm('Tem certeza que deseja remover este responsável?')) {
      try {
        const response = await responsaveisService.deleteResponsavel(id)
        if (response.success) {
          setResponsaveis(responsaveis.filter(responsavel => responsavel.id !== id))
          setMensagem({ tipo: 'sucesso', texto: 'Responsável removido com sucesso!' })
          setTimeout(() => setMensagem({ tipo: '', texto: '' }), 3000)
        }
      } catch (error) {
        console.error('Erro ao remover responsável:', error)
        setMensagem({ tipo: 'erro', texto: 'Erro ao remover responsável. Tente novamente.' })
        setTimeout(() => setMensagem({ tipo: '', texto: '' }), 3000)
      }
    }
  }

  const removerSecretaria = async (id) => {
    if (window.confirm('Tem certeza que deseja remover esta secretaria?')) {
      try {
        const response = await secretariasService.deleteSecretaria(id)
        if (response.success) {
          setSecretarias(secretarias.filter(secretaria => secretaria.id !== id))
          setMensagem({ tipo: 'sucesso', texto: 'Secretaria removida com sucesso!' })
          setTimeout(() => setMensagem({ tipo: '', texto: '' }), 3000)
        }
      } catch (error) {
        console.error('Erro ao remover secretaria:', error)
        setMensagem({ tipo: 'erro', texto: 'Erro ao remover secretaria. Tente novamente.' })
        setTimeout(() => setMensagem({ tipo: '', texto: '' }), 3000)
      }
    }
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Configurações</h1>
      
      {/* Abas de navegação */}
      <div className="border-b border-gray-200 mb-6">
        <nav className="-mb-px flex space-x-8">
          <button
            onClick={() => setAbaAtiva('origens')}
            className={`${abaAtiva === 'origens' ? 'border-blue-500 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'} whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm`}
          >
            Origens de Processo
          </button>
          <button
            onClick={() => setAbaAtiva('legislacoes')}
            className={`${abaAtiva === 'legislacoes' ? 'border-blue-500 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'} whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm`}
          >
            Legislações Aplicáveis
          </button>
          <button
            onClick={() => setAbaAtiva('fiscais')}
            className={`${abaAtiva === 'fiscais' ? 'border-blue-500 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'} whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm`}
          >
            Fiscais de Contrato
          </button>
          <button
            onClick={() => setAbaAtiva('modalidades')}
            className={`${abaAtiva === 'modalidades' ? 'border-blue-500 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'} whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm`}
          >
            Modalidades de Licitação
          </button>
          <button
            onClick={() => setAbaAtiva('responsaveis')}
            className={`${abaAtiva === 'responsaveis' ? 'border-blue-500 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'} whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm`}
          >
            Responsáveis
          </button>
          <button
            onClick={() => setAbaAtiva('secretarias')}
            className={`${abaAtiva === 'secretarias' ? 'border-blue-500 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'} whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm`}
          >
            Secretarias
          </button>
        </nav>
      </div>
      
      {/* Conteúdo da aba Origens */}
      {abaAtiva === 'origens' && (
        <div>
          <h2 className="text-lg font-medium text-gray-900 mb-4">Origens de Processo</h2>
          
          <div className="mb-6 flex">
            <input
              type="text"
              value={novaOrigem}
              onChange={(e) => setNovaOrigem(e.target.value)}
              placeholder="Nome da origem"
              className="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm mr-2"
            />
            <button
              onClick={adicionarOrigem}
              className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
            >
              {editandoOrigem !== null ? 'Atualizar' : 'Adicionar'}
            </button>
          </div>
          
          <div className="bg-white shadow overflow-hidden sm:rounded-md">
            <ul className="divide-y divide-gray-200">
              {origens.map((origem) => (
                <li key={origem.id} className="px-4 py-4 flex items-center justify-between">
                  <div className="text-sm font-medium text-gray-900">{origem.nome}</div>
                  <div className="flex space-x-2">
                    <button
                      onClick={() => editarOrigem(origem.id)}
                      className="text-blue-600 hover:text-blue-900"
                    >
                      <PencilIcon className="h-5 w-5" />
                    </button>
                    <button
                      onClick={() => removerOrigem(origem.id)}
                      className="text-red-600 hover:text-red-900"
                    >
                      <TrashIcon className="h-5 w-5" />
                    </button>
                  </div>
                </li>
              ))}
              {origens.length === 0 && (
                <li className="px-4 py-4 text-sm text-gray-500">Nenhuma origem cadastrada.</li>
              )}
            </ul>
          </div>
        </div>
      )}
      
      {/* Conteúdo da aba Legislações */}
      {abaAtiva === 'legislacoes' && (
        <div>
          <h2 className="text-lg font-medium text-gray-900 mb-4">Legislações Aplicáveis</h2>
          
          <div className="mb-6 flex">
            <input
              type="text"
              value={novaLegislacao}
              onChange={(e) => setNovaLegislacao(e.target.value)}
              placeholder="Descrição da legislação"
              className="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm mr-2"
            />
            <button
              onClick={adicionarLegislacao}
              className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
            >
              {editandoLegislacao !== null ? 'Atualizar' : 'Adicionar'}
            </button>
          </div>
          
          <div className="bg-white shadow overflow-hidden sm:rounded-md">
            <ul className="divide-y divide-gray-200">
              {legislacoes.map((legislacao) => (
                <li key={legislacao.id} className="px-4 py-4 flex items-center justify-between">
                  <div className="text-sm font-medium text-gray-900">{legislacao.descricao}</div>
                  <div className="flex space-x-2">
                    <button
                      onClick={() => editarLegislacao(legislacao.id)}
                      className="text-blue-600 hover:text-blue-900"
                    >
                      <PencilIcon className="h-5 w-5" />
                    </button>
                    <button
                      onClick={() => removerLegislacao(legislacao.id)}
                      className="text-red-600 hover:text-red-900"
                    >
                      <TrashIcon className="h-5 w-5" />
                    </button>
                  </div>
                </li>
              ))}
              {legislacoes.length === 0 && (
                <li className="px-4 py-4 text-sm text-gray-500">Nenhuma legislação cadastrada.</li>
              )}
            </ul>
          </div>
        </div>
      )}
      
      {/* Conteúdo da aba Fiscais */}
      {abaAtiva === 'fiscais' && (
        <div>
          <h2 className="text-lg font-medium text-gray-900 mb-4">Fiscais de Contrato</h2>
          
          <div className="mb-6 grid grid-cols-1 gap-y-2 gap-x-3 sm:grid-cols-3">
            <div>
              <input
                type="text"
                value={novoFiscal.nome}
                onChange={(e) => setNovoFiscal({...novoFiscal, nome: e.target.value})}
                placeholder="Nome do fiscal"
                className="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
              />
            </div>
            <div>
              <input
                type="text"
                value={novoFiscal.cargo}
                onChange={(e) => setNovoFiscal({...novoFiscal, cargo: e.target.value})}
                placeholder="Cargo"
                className="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
              />
            </div>
            <div className="flex">
              <input
                type="text"
                value={novoFiscal.matricula}
                onChange={(e) => setNovoFiscal({...novoFiscal, matricula: e.target.value})}
                placeholder="Matrícula"
                className="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm mr-2"
              />
              <button
                onClick={adicionarFiscal}
                className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
              >
                {editandoFiscal !== null ? 'Atualizar' : 'Adicionar'}
              </button>
            </div>
          </div>
          
          <div className="bg-white shadow overflow-hidden sm:rounded-md">
            <ul className="divide-y divide-gray-200">
              {fiscais.map((fiscal) => (
                <li key={fiscal.id} className="px-4 py-4 flex items-center justify-between">
                  <div>
                    <div className="text-sm font-medium text-gray-900">{fiscal.nome}</div>
                    <div className="text-sm text-gray-500">{fiscal.cargo} - Matrícula: {fiscal.matricula}</div>
                  </div>
                  <div className="flex space-x-2">
                    <button
                      onClick={() => editarFiscal(fiscal.id)}
                      className="text-blue-600 hover:text-blue-900"
                    >
                      <PencilIcon className="h-5 w-5" />
                    </button>
                    <button
                      onClick={() => removerFiscal(fiscal.id)}
                      className="text-red-600 hover:text-red-900"
                    >
                      <TrashIcon className="h-5 w-5" />
                    </button>
                  </div>
                </li>
              ))}
              {fiscais.length === 0 && (
                <li className="px-4 py-4 text-sm text-gray-500">Nenhum fiscal cadastrado.</li>
              )}
            </ul>
          </div>
        </div>
      )}
      
      {/* Conteúdo da aba Modalidades */}
      {abaAtiva === 'modalidades' && (
        <div>
          <h2 className="text-lg font-medium text-gray-900 mb-4">Modalidades de Licitação</h2>
          
          <div className="mb-6 flex">
            <input
              type="text"
              value={novaModalidade}
              onChange={(e) => setNovaModalidade(e.target.value)}
              placeholder="Nome da modalidade"
              className="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm mr-2"
            />
            <button
              onClick={adicionarModalidade}
              className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
            >
              {editandoModalidade !== null ? 'Atualizar' : 'Adicionar'}
            </button>
          </div>
          
          <div className="bg-white shadow overflow-hidden sm:rounded-md">
            <ul className="divide-y divide-gray-200">
              {modalidades.map((modalidade) => (
                <li key={modalidade.id} className="px-4 py-4 flex items-center justify-between">
                  <div className="text-sm font-medium text-gray-900">{modalidade.nome}</div>
                  <div className="flex space-x-2">
                    <button
                      onClick={() => editarModalidade(modalidade.id)}
                      className="text-blue-600 hover:text-blue-900"
                    >
                      <PencilIcon className="h-5 w-5" />
                    </button>
                    <button
                      onClick={() => removerModalidade(modalidade.id)}
                      className="text-red-600 hover:text-red-900"
                    >
                      <TrashIcon className="h-5 w-5" />
                    </button>
                  </div>
                </li>
              ))}
              {modalidades.length === 0 && (
                <li className="px-4 py-4 text-sm text-gray-500">Nenhuma modalidade cadastrada.</li>
              )}
            </ul>
          </div>
        </div>
      )}

      {/* Conteúdo da aba Responsáveis */}
      {abaAtiva === 'responsaveis' && (
        <div>
          <h2 className="text-lg font-medium text-gray-900 mb-4">Responsáveis</h2>
          
          {/* Mensagem de feedback */}
          {mensagem.texto && (
            <div className={`mb-4 p-3 rounded-md ${
              mensagem.tipo === 'sucesso' 
                ? 'bg-green-50 border border-green-200 text-green-800' 
                : 'bg-red-50 border border-red-200 text-red-800'
            }`}>
              {mensagem.texto}
            </div>
          )}
          
          <div className="mb-6 grid grid-cols-1 md:grid-cols-4 gap-4">
            <input
              type="text"
              value={novoResponsavel.nome}
              onChange={(e) => setNovoResponsavel({...novoResponsavel, nome: e.target.value})}
              placeholder="Nome do responsável"
              className="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
            />
            <input
              type="text"
              value={novoResponsavel.funcao}
              onChange={(e) => setNovoResponsavel({...novoResponsavel, funcao: e.target.value})}
              placeholder="Função"
              className="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
            />
            <input
              type="text"
              value={novoResponsavel.matricula}
              onChange={(e) => setNovoResponsavel({...novoResponsavel, matricula: e.target.value})}
              placeholder="Matrícula"
              className="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
            />
            <div className="flex space-x-2">
              <button
                onClick={adicionarResponsavel}
                className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
              >
                <PlusIcon className="h-5 w-5 mr-2" />
                {editandoResponsavel !== null ? 'Atualizar' : 'Adicionar'}
              </button>
              {editandoResponsavel !== null && (
                <button
                  onClick={() => {
                    setEditandoResponsavel(null)
                    setNovoResponsavel({ nome: '', funcao: '', matricula: '' })
                  }}
                  className="inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md shadow-sm text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                >
                  Cancelar
                </button>
              )}
            </div>
          </div>
          
          <div className="bg-white shadow overflow-hidden sm:rounded-md">
            <ul className="divide-y divide-gray-200">
              {responsaveis.map((responsavel) => (
                <li key={responsavel.id} className="px-4 py-4 flex items-center justify-between">
                  <div className="flex-1">
                    <div className="text-sm font-medium text-gray-900">{responsavel.nome}</div>
                    <div className="text-sm text-gray-500">{responsavel.funcao} - Matrícula: {responsavel.matricula}</div>
                  </div>
                  <div className="flex space-x-2">
                    <button
                      onClick={() => editarResponsavel(responsavel.id)}
                      className="text-blue-600 hover:text-blue-900"
                    >
                      <PencilIcon className="h-5 w-5" />
                    </button>
                    <button
                      onClick={() => removerResponsavel(responsavel.id)}
                      className="text-red-600 hover:text-red-900"
                    >
                      <TrashIcon className="h-5 w-5" />
                    </button>
                  </div>
                </li>
              ))}
              {responsaveis.length === 0 && (
                <li className="px-4 py-4 text-sm text-gray-500">Nenhum responsável cadastrado.</li>
              )}
            </ul>
          </div>
        </div>
      )}
      
      {/* Conteúdo da aba Secretarias */}
      {abaAtiva === 'secretarias' && (
        <div>
          <h2 className="text-lg font-medium text-gray-900 mb-4">Secretarias</h2>
          
          <div className="mb-6 flex">
            <input
              type="text"
              value={novaSecretaria}
              onChange={(e) => setNovaSecretaria(e.target.value)}
              placeholder="Nome da secretaria"
              className="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm mr-2"
            />
            <div className="flex space-x-2">
              <button
                onClick={adicionarSecretaria}
                className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
              >
                <PlusIcon className="h-5 w-5 mr-2" />
                {editandoSecretaria !== null ? 'Atualizar' : 'Adicionar'}
              </button>
              {editandoSecretaria !== null && (
                <button
                  onClick={() => {
                    setEditandoSecretaria(null)
                    setNovaSecretaria('')
                  }}
                  className="inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md shadow-sm text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                >
                  Cancelar
                </button>
              )}
            </div>
          </div>
          
          <div className="bg-white shadow overflow-hidden sm:rounded-md">
            <ul className="divide-y divide-gray-200">
              {secretarias.map((secretaria) => (
                <li key={secretaria.id} className="px-4 py-4 flex items-center justify-between">
                  <div className="flex-1">
                    <div className="text-sm font-medium text-gray-900">{secretaria.nome}</div>
                    <div className="text-sm text-gray-500">
                      Status: {secretaria.ativo ? 'Ativa' : 'Inativa'}
                    </div>
                  </div>
                  <div className="flex space-x-2">
                    <button
                      onClick={() => editarSecretaria(secretaria.id)}
                      className="text-blue-600 hover:text-blue-900"
                    >
                      <PencilIcon className="h-5 w-5" />
                    </button>
                    <button
                      onClick={() => removerSecretaria(secretaria.id)}
                      className="text-red-600 hover:text-red-900"
                    >
                      <TrashIcon className="h-5 w-5" />
                    </button>
                  </div>
                </li>
              ))}
              {secretarias.length === 0 && (
                <li className="px-4 py-4 text-sm text-gray-500">Nenhuma secretaria cadastrada.</li>
              )}
            </ul>
          </div>
        </div>
      )}
    </div>
  )
}

export default Configuracoes