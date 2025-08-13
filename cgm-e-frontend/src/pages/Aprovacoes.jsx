import React, { useState, useEffect } from 'react'
import { CheckIcon, XMarkIcon, ClockIcon, UserIcon } from '@heroicons/react/24/outline'
import { useAuth } from '../contexts/AuthContext'
import axios from 'axios'

const Aprovacoes = () => {
  const { user } = useAuth()
  const [usuariosPendentes, setUsuariosPendentes] = useState([])
  const [historicoAprovacoes, setHistoricoAprovacoes] = useState([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('pendentes')
  const [motivoRejeicao, setMotivoRejeicao] = useState('')
  const [usuarioSelecionado, setUsuarioSelecionado] = useState(null)
  const [showRejectModal, setShowRejectModal] = useState(false)

  useEffect(() => {
    carregarDados()
  }, [])

  const carregarDados = async () => {
    try {
      setLoading(true)
      const [pendentesRes, historicoRes] = await Promise.all([
        axios.get('/api/aprovacoes/pendentes'),
        axios.get('/api/aprovacoes/historico')
      ])
      setUsuariosPendentes(pendentesRes.data.data || [])
      setHistoricoAprovacoes(historicoRes.data.data || [])
    } catch (error) {
      console.error('Erro ao carregar dados:', error)
      setUsuariosPendentes([])
      setHistoricoAprovacoes([])
    } finally {
      setLoading(false)
    }
  }

  const aprovarUsuario = async (usuarioId) => {
    try {
      await axios.post(`/api/aprovacoes/${usuarioId}/aprovar`)
      await carregarDados()
      alert('Usuário aprovado com sucesso!')
    } catch (error) {
      console.error('Erro ao aprovar usuário:', error)
      alert('Erro ao aprovar usuário')
    }
  }

  const rejeitarUsuario = async () => {
    if (!motivoRejeicao.trim()) {
      alert('Por favor, informe o motivo da rejeição')
      return
    }

    try {
      await axios.post(`/api/aprovacoes/${usuarioSelecionado.id}/rejeitar`, {
        motivo: motivoRejeicao
      })
      await carregarDados()
      setShowRejectModal(false)
      setMotivoRejeicao('')
      setUsuarioSelecionado(null)
      alert('Usuário rejeitado com sucesso!')
    } catch (error) {
      console.error('Erro ao rejeitar usuário:', error)
      alert('Erro ao rejeitar usuário')
    }
  }

  const revogarAprovacao = async (usuarioId) => {
    if (confirm('Tem certeza que deseja revogar a aprovação deste usuário?')) {
      try {
        await axios.post(`/api/aprovacoes/${usuarioId}/revogar`)
        await carregarDados()
        alert('Aprovação revogada com sucesso!')
      } catch (error) {
        console.error('Erro ao revogar aprovação:', error)
        alert('Erro ao revogar aprovação')
      }
    }
  }

  const formatarData = (data) => {
    return new Date(data).toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const getStatusBadge = (aprovado, motivoRejeicao) => {
    if (aprovado) {
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
          <CheckIcon className="w-3 h-3 mr-1" />
          Aprovado
        </span>
      )
    } else if (motivoRejeicao) {
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
          <XMarkIcon className="w-3 h-3 mr-1" />
          Rejeitado
        </span>
      )
    } else {
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
          <ClockIcon className="w-3 h-3 mr-1" />
          Pendente
        </span>
      )
    }
  }

  if (!['ADMINISTRADOR', 'CONTROLADOR'].includes(user?.perfil)) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <UserIcon className="mx-auto h-12 w-12 text-gray-400" />
          <h3 className="mt-2 text-sm font-medium text-gray-900">Acesso Negado</h3>
          <p className="mt-1 text-sm text-gray-500">
            Você não tem permissão para acessar esta página.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="py-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="md:flex md:items-center md:justify-between">
            <div className="flex-1 min-w-0">
              <h2 className="text-2xl font-bold leading-7 text-gray-900 sm:text-3xl sm:truncate">
                Aprovações de Usuários
              </h2>
              <p className="mt-1 text-sm text-gray-500">
                Gerencie aprovações de acesso ao sistema
              </p>
            </div>
          </div>

          {/* Tabs */}
          <div className="mt-6">
            <div className="border-b border-gray-200">
              <nav className="-mb-px flex space-x-8">
                <button
                  onClick={() => setActiveTab('pendentes')}
                  className={`py-2 px-1 border-b-2 font-medium text-sm ${
                    activeTab === 'pendentes'
                      ? 'border-blue-500 text-blue-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
                >
                  Pendentes ({usuariosPendentes.length})
                </button>
                <button
                  onClick={() => setActiveTab('historico')}
                  className={`py-2 px-1 border-b-2 font-medium text-sm ${
                    activeTab === 'historico'
                      ? 'border-blue-500 text-blue-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
                >
                  Histórico
                </button>
              </nav>
            </div>
          </div>

          {/* Conteúdo das Tabs */}
          <div className="mt-6">
            {activeTab === 'pendentes' && (
              <div className="bg-white shadow overflow-hidden sm:rounded-md">
                {loading ? (
                  <div className="p-6 text-center">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
                    <p className="mt-2 text-sm text-gray-500">Carregando...</p>
                  </div>
                ) : usuariosPendentes.length === 0 ? (
                  <div className="p-6 text-center">
                    <UserIcon className="mx-auto h-12 w-12 text-gray-400" />
                    <h3 className="mt-2 text-sm font-medium text-gray-900">Nenhum usuário pendente</h3>
                    <p className="mt-1 text-sm text-gray-500">
                      Todos os usuários foram aprovados ou rejeitados.
                    </p>
                  </div>
                ) : (
                <ul className="divide-y divide-gray-200">
                  {Array.isArray(usuariosPendentes) && usuariosPendentes.map((usuario) => (
                      <li key={usuario.id} className="p-6">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center">
                            <div className="flex-shrink-0">
                              <div className="h-10 w-10 rounded-full bg-gray-300 flex items-center justify-center">
                                <UserIcon className="h-6 w-6 text-gray-600" />
                              </div>
                            </div>
                            <div className="ml-4">
                              <div className="text-sm font-medium text-gray-900">{usuario.nome}</div>
                              <div className="text-sm text-gray-500">{usuario.email}</div>
                              <div className="text-sm text-gray-500">
                                {usuario.perfil} • {usuario.setor}
                              </div>
                              <div className="text-xs text-gray-400">
                                Cadastrado em: {formatarData(usuario.createdAt)}
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center space-x-2">
                            <button
                              onClick={() => aprovarUsuario(usuario.id)}
                              className="inline-flex items-center px-3 py-2 border border-transparent text-sm leading-4 font-medium rounded-md text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500"
                            >
                              <CheckIcon className="h-4 w-4 mr-1" />
                              Aprovar
                            </button>
                            <button
                              onClick={() => {
                                setUsuarioSelecionado(usuario)
                                setShowRejectModal(true)
                              }}
                              className="inline-flex items-center px-3 py-2 border border-transparent text-sm leading-4 font-medium rounded-md text-white bg-red-600 hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
                            >
                              <XMarkIcon className="h-4 w-4 mr-1" />
                              Rejeitar
                            </button>
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            {activeTab === 'historico' && (
              <div className="bg-white shadow overflow-hidden sm:rounded-md">
                {loading ? (
                  <div className="p-6 text-center">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
                    <p className="mt-2 text-sm text-gray-500">Carregando...</p>
                  </div>
                ) : historicoAprovacoes.length === 0 ? (
                  <div className="p-6 text-center">
                    <UserIcon className="mx-auto h-12 w-12 text-gray-400" />
                    <h3 className="mt-2 text-sm font-medium text-gray-900">Nenhum histórico</h3>
                    <p className="mt-1 text-sm text-gray-500">
                      Ainda não há aprovações ou rejeições registradas.
                    </p>
                  </div>
                ) : (
                  <ul className="divide-y divide-gray-200">
                    {Array.isArray(historicoAprovacoes) && historicoAprovacoes.map((usuario) => (
                      <li key={usuario.id} className="p-6">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center">
                            <div className="flex-shrink-0">
                              <div className="h-10 w-10 rounded-full bg-gray-300 flex items-center justify-center">
                                <UserIcon className="h-6 w-6 text-gray-600" />
                              </div>
                            </div>
                            <div className="ml-4">
                              <div className="text-sm font-medium text-gray-900">{usuario.nome}</div>
                              <div className="text-sm text-gray-500">{usuario.email}</div>
                              <div className="text-sm text-gray-500">
                                {usuario.perfil} • {usuario.setor}
                              </div>
                              {usuario.dataAprovacao && (
                                <div className="text-xs text-gray-400">
                                  Aprovado em: {formatarData(usuario.dataAprovacao)}
                                  {usuario.aprovadoPor && ` por ${usuario.aprovadoPor.nome}`}
                                </div>
                              )}
                              {usuario.motivoRejeicao && (
                                <div className="text-xs text-red-600 mt-1">
                                  Motivo da rejeição: {usuario.motivoRejeicao}
                                </div>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center space-x-2">
                            {getStatusBadge(usuario.aprovado, usuario.motivoRejeicao)}
                            {usuario.aprovado && (
                              <button
                                onClick={() => revogarAprovacao(usuario.id)}
                                className="inline-flex items-center px-3 py-2 border border-gray-300 text-sm leading-4 font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                              >
                                Revogar
                              </button>
                            )}
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Modal de Rejeição */}
      {showRejectModal && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
            <div className="mt-3">
              <h3 className="text-lg font-medium text-gray-900 mb-4">
                Rejeitar Usuário: {usuarioSelecionado?.nome}
              </h3>
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Motivo da rejeição *
                </label>
                <textarea
                  value={motivoRejeicao}
                  onChange={(e) => setMotivoRejeicao(e.target.value)}
                  rows={4}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="Descreva o motivo da rejeição..."
                />
              </div>
              <div className="flex justify-end space-x-3">
                <button
                  onClick={() => {
                    setShowRejectModal(false)
                    setMotivoRejeicao('')
                    setUsuarioSelecionado(null)
                  }}
                  className="px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                >
                  Cancelar
                </button>
                <button
                  onClick={rejeitarUsuario}
                  className="px-4 py-2 border border-transparent rounded-md text-sm font-medium text-white bg-red-600 hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
                >
                  Rejeitar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default Aprovacoes