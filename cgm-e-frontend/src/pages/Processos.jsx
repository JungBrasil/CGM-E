import React, { useState, useEffect } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { MagnifyingGlassIcon, PlusIcon } from '@heroicons/react/24/outline'
import NovoProcessoForm from '../components/forms/NovoProcessoForm'
import { processService } from '../services/processService'

const Processos = () => {
  const { user } = useAuth()
  const [loading, setLoading] = useState(true)
  const [processos, setProcessos] = useState([])
  const [searchTerm, setSearchTerm] = useState('')
  const [showNovoProcessoForm, setShowNovoProcessoForm] = useState(false)
  const [processoParaEditar, setProcessoParaEditar] = useState(null)

  const loadProcessos = async () => {
    try {
      setLoading(true)
      const response = await processService.getProcesses()
      if (response.success && response.data) {
        // Mapear os dados do backend para o formato esperado pelo frontend
        const processosFormatados = response.data.processos.map(processo => ({
          id: processo.id,
          numero: processo.numero,
          assunto: processo.objeto,
          status: processo.status,
          responsavel: processo.responsavel?.nome || 'Não definido',
          dataAbertura: processo.dataAbertura || processo.createdAt,
          prazo: processo.dataLimite,
          origem: processo.origem,
          observacoes: processo.observacoes
        }))
        setProcessos(processosFormatados)
      }
    } catch (error) {
      console.error('Erro ao carregar processos:', error)
      // Em caso de erro, usar dados simulados como fallback
      const dadosSimulados = [
        {
          id: 1,
          numero: '2023/001234',
          assunto: 'Aquisição de Equipamentos de Informática',
          status: 'Em Análise',
          responsavel: 'Ana Silva',
          dataAbertura: '2023-10-15',
          prazo: '2023-11-30',
        },
        {
          id: 2,
          numero: '2023/002345',
          assunto: 'Contratação de Serviços de Limpeza',
          status: 'Pendente',
          responsavel: 'Carlos Oliveira',
          dataAbertura: '2023-09-20',
          prazo: '2023-11-20',
        }
      ]
      setProcessos(dadosSimulados)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadProcessos()
  }, [])

  const handleSearch = (e) => {
    setSearchTerm(e.target.value)
  }

  const handleNovoProcesso = () => {
    setShowNovoProcessoForm(true)
  }

  const handleCloseNovoProcessoForm = () => {
    setShowNovoProcessoForm(false)
    setProcessoParaEditar(null) // Limpar o processo em edição
  }

  const handleSubmitNovoProcesso = async (formData) => {
    console.log('Processo submetido:', formData)
    setLoading(true)
    
    try {
      // Verificar se é uma exclusão, edição ou um novo processo
      if (formData._action === 'delete' && processoParaEditar) {
        // Excluir processo existente
        await processService.deleteProcess(processoParaEditar.id)
        alert('Processo excluído com sucesso!')
        setShowNovoProcessoForm(false)
        setProcessoParaEditar(null)
        // Recarregar a lista de processos
        await loadProcessos()
      } else if (processoParaEditar) {
        // Atualizar processo existente
        await processService.updateProcess(processoParaEditar.id, formData)
        alert('Processo atualizado com sucesso!')
        setShowNovoProcessoForm(false)
        setProcessoParaEditar(null)
        // Recarregar a lista de processos
        await loadProcessos()
      } else {
        // Criar novo processo
        const response = await processService.createProcess(formData)
        if (response.success) {
          alert('Processo criado com sucesso!')
          setShowNovoProcessoForm(false)
          // Recarregar a lista de processos
          await loadProcessos()
        } else {
          alert('Erro ao criar processo: ' + (response.message || 'Erro desconhecido'))
        }
      }
    } catch (error) {
      console.error('Erro ao salvar processo:', error)
      alert('Erro ao salvar processo: ' + (error.response?.data?.message || error.message || 'Erro desconhecido'))
    } finally {
      setLoading(false)
    }
  }

  const handleVerProcesso = (processo) => {
    // Simular a exibição de detalhes do processo
    const opcao = window.confirm(`Detalhes do processo ${processo.numero}\n\nDeseja editar este processo?`)
    if (opcao) {
      handleEditarProcesso(processo)
    }
  }
  
  const handleEditarProcesso = (processo) => {
    // Simular a obtenção dos dados completos do processo para edição
    // Em um ambiente real, aqui seria feita uma requisição ao backend
    const processoCompleto = {
      id: processo.id,
      tipoProcesso: processo.tipoProcesso || 'outros', // Valor padrão para processos existentes
      numero: processo.numero,
      origem: processo.origem || 'Origem não especificada',
      objeto: processo.assunto, // Usando o assunto como objeto para simulação
      observacoesGerais: processo.observacoes || '',
      // Outros campos com valores padrão
      modalidadeLicitacao: '',
      numeroLicitacao: '',
      valorMedio: '',
      fiscaisDesignados: [],
      contratoAnterior: '',
      checklistPreparatorio: [
        { pergunta: 'Estudo técnico preliminar realizado?', resposta: '', observacao: '' },
        { pergunta: 'Pesquisa de preços efetuada?', resposta: '', observacao: '' },
        { pergunta: 'Termo de referência elaborado?', resposta: '', observacao: '' },
        { pergunta: 'Critérios de julgamento definidos?', resposta: '', observacao: '' },
        { pergunta: 'Equipe de apoio designada?', resposta: '', observacao: '' },
      ],
      dataInicio: '',
      prazoExecucao: '',
      empenhos: [],
      natureza: '',
      legislacaoAplicavel: '',
      anexos: []
    }
    
    setProcessoParaEditar(processoCompleto)
    setShowNovoProcessoForm(true)
  }

  const filteredProcessos = processos.filter((processo) => {
    const searchTermLower = searchTerm.toLowerCase()
    return (
      processo.numero.toLowerCase().includes(searchTermLower) ||
      processo.assunto.toLowerCase().includes(searchTermLower) ||
      processo.responsavel.toLowerCase().includes(searchTermLower)
    )
  })

  const getStatusColor = (status) => {
    switch (status) {
      case 'Em Análise':
        return 'bg-yellow-100 text-yellow-800'
      case 'Pendente':
        return 'bg-red-100 text-red-800'
      case 'Concluído':
        return 'bg-green-100 text-green-800'
      case 'Aprovado':
        return 'bg-blue-100 text-blue-800'
      default:
        return 'bg-gray-100 text-gray-800'
    }
  }

  const formatDate = (dateString) => {
    const date = new Date(dateString)
    return date.toLocaleDateString('pt-BR')
  }

  return (
    <div className="space-y-6">
      <div className="sm:flex sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">Processos</h1>
          <p className="mt-1 text-sm text-gray-500">Lista de processos em andamento no sistema</p>
        </div>
        <div className="mt-4 sm:mt-0">
          <button
            type="button"
            className="inline-flex items-center rounded-md bg-blue-600 px-3 py-2 text-sm font-semibold text-white shadow-sm hover:bg-blue-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
            onClick={handleNovoProcesso}
          >
            <PlusIcon className="-ml-0.5 mr-1.5 h-5 w-5" />
            Novo Processo
          </button>
        </div>
      </div>

      {/* Barra de pesquisa */}
      <div className="relative rounded-md shadow-sm max-w-md">
        <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
          <MagnifyingGlassIcon className="h-5 w-5 text-gray-400" aria-hidden="true" />
        </div>
        <input
          type="text"
          name="search"
          id="search"
          className="block w-full rounded-md border-0 py-2 pl-10 text-gray-900 ring-1 ring-inset ring-gray-300 placeholder:text-gray-400 focus:ring-2 focus:ring-inset focus:ring-blue-600 sm:text-sm"
          placeholder="Buscar por número, assunto ou responsável"
          value={searchTerm}
          onChange={handleSearch}
        />
      </div>

      {/* Tabela de processos */}
      <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white shadow">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th
                scope="col"
                className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500"
              >
                Número
              </th>
              <th
                scope="col"
                className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500"
              >
                Assunto
              </th>
              <th
                scope="col"
                className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500"
              >
                Status
              </th>
              <th
                scope="col"
                className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500"
              >
                Responsável
              </th>
              <th
                scope="col"
                className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500"
              >
                Data de Abertura
              </th>
              <th
                scope="col"
                className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500"
              >
                Prazo
              </th>
              <th scope="col" className="relative px-4 py-3">
                <span className="sr-only">Ações</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200 bg-white">
            {loading ? (
              <tr>
                <td colSpan="7" className="px-4 py-4 text-center text-sm text-gray-500">
                  Carregando processos...
                </td>
              </tr>
            ) : filteredProcessos.length === 0 ? (
              <tr>
                <td colSpan="7" className="px-4 py-4 text-center text-sm text-gray-500">
                  Nenhum processo encontrado
                </td>
              </tr>
            ) : (
              filteredProcessos.map((processo) => (
                <tr key={processo.id} className="hover:bg-gray-50 cursor-pointer" onClick={() => handleVerProcesso(processo)}>
                  <td className="whitespace-nowrap px-4 py-4 text-sm font-medium text-gray-900">
                    {processo.numero}
                  </td>
                  <td className="px-4 py-4 text-sm text-gray-500 max-w-xs truncate">
                    {processo.assunto}
                  </td>
                  <td className="px-4 py-4 text-sm">
                    <span
                      className={`inline-flex rounded-full px-2 py-1 text-xs font-semibold ${getStatusColor(
                        processo.status
                      )}`}
                    >
                      {processo.status}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-4 py-4 text-sm text-gray-500">
                    {processo.responsavel}
                  </td>
                  <td className="whitespace-nowrap px-4 py-4 text-sm text-gray-500">
                    {formatDate(processo.dataAbertura)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-4 text-sm text-gray-500">
                    {formatDate(processo.prazo)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-4 text-right text-sm font-medium">
                    <div className="flex space-x-3 justify-end">
                      <button 
                        onClick={(e) => {
                          e.stopPropagation();
                          handleVerProcesso(processo);
                        }} 
                        className="text-blue-600 hover:text-blue-900"
                      >
                        Ver
                      </button>
                      <button 
                        onClick={(e) => {
                          e.stopPropagation();
                          handleEditarProcesso(processo);
                        }} 
                        className="text-green-600 hover:text-green-900"
                      >
                        Editar
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      {/* Modal de Novo Processo ou Edição */}
      {showNovoProcessoForm && (
        <NovoProcessoForm 
          onClose={handleCloseNovoProcessoForm} 
          onSubmit={handleSubmitNovoProcesso}
          processoParaEditar={processoParaEditar}
        />
      )}
    </div>
  )
}

export default Processos