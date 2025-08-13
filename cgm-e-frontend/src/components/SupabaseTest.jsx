import React, { useState, useEffect } from 'react'
import { supabase, supabaseUtils } from '../services/supabaseClient'
import supabaseService from '../services/supabaseService'

const SupabaseTest = () => {
  const [isConnected, setIsConnected] = useState(false)
  const [loading, setLoading] = useState(true)
  const [data, setData] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    testConnection()
  }, [])

  const testConnection = async () => {
    setLoading(true)
    setError(null)
    
    try {
      // Testar conexão
      const connected = await supabaseUtils.checkConnection()
      setIsConnected(connected)
      
      if (connected) {
        // Buscar algumas configurações como teste
        const configuracoes = await supabaseService.getConfiguracoes()
        setData(configuracoes)
      }
    } catch (err) {
      setError(err.message)
      setIsConnected(false)
    } finally {
      setLoading(false)
    }
  }

  const createTestConfig = async () => {
    try {
      const novaConfig = {
        chave: `teste_${Date.now()}`,
        valor: 'Valor de teste',
        descricao: 'Configuração criada via frontend',
        tipo: 'STRING'
      }
      
      const result = await supabaseService.createConfiguracao(novaConfig)
      console.log('Configuração criada:', result)
      
      // Atualizar lista
      await testConnection()
    } catch (err) {
      setError(err.message)
    }
  }

  if (loading) {
    return (
      <div className="p-6 bg-white rounded-lg shadow">
        <div className="flex items-center space-x-2">
          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
          <span>Testando conexão com Supabase...</span>
        </div>
      </div>
    )
  }

  return (
    <div className="p-6 bg-white rounded-lg shadow">
      <h3 className="text-lg font-semibold mb-4">Teste de Conexão Supabase</h3>
      
      {/* Status da Conexão */}
      <div className="mb-4">
        <div className="flex items-center space-x-2">
          <div className={`w-3 h-3 rounded-full ${
            isConnected ? 'bg-green-500' : 'bg-red-500'
          }`}></div>
          <span className={`font-medium ${
            isConnected ? 'text-green-700' : 'text-red-700'
          }`}>
            {isConnected ? 'Conectado ao Supabase' : 'Desconectado do Supabase'}
          </span>
        </div>
      </div>

      {/* Erro */}
      {error && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded">
          <p className="text-red-700 text-sm">
            <strong>Erro:</strong> {error}
          </p>
        </div>
      )}

      {/* Dados */}
      {isConnected && data && (
        <div className="mb-4">
          <h4 className="font-medium mb-2">Configurações encontradas:</h4>
          <div className="bg-gray-50 p-3 rounded text-sm">
            <pre>{JSON.stringify(data, null, 2)}</pre>
          </div>
        </div>
      )}

      {/* Ações */}
      <div className="flex space-x-2">
        <button
          onClick={testConnection}
          className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
        >
          Testar Novamente
        </button>
        
        {isConnected && (
          <button
            onClick={createTestConfig}
            className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700"
          >
            Criar Configuração Teste
          </button>
        )}
      </div>

      {/* Informações do Supabase */}
      <div className="mt-6 pt-4 border-t">
        <h4 className="font-medium mb-2">Informações da Conexão:</h4>
        <div className="text-sm text-gray-600 space-y-1">
          <p><strong>URL:</strong> https://gpysupodcxrhmmpujptu.supabase.co</p>
          <p><strong>Projeto:</strong> gpysupodcxrhmmpujptu</p>
          <p><strong>Status:</strong> {isConnected ? '✅ Ativo' : '❌ Inativo'}</p>
        </div>
      </div>
    </div>
  )
}

export default SupabaseTest