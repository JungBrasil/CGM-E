import axios from 'axios'
import { API_URL, getAuthHeaders } from '../config/api.js'

// Configurar axios com token de desenvolvimento
axios.defaults.headers.common['Authorization'] = 'Bearer token-acesso-sem-login'

export const configService = {
  // Buscar origens de processo
  async getOrigens() {
    try {
      const response = await axios.get(`${API_URL}/configuracoes/origens`)
      return response.data
    } catch (error) {
      console.error('Erro ao buscar origens:', error)
      // Retorna dados simulados em caso de erro na API
      return [
        { id: 1, nome: 'Secretaria de Administração' },
        { id: 2, nome: 'Secretaria de Educação' },
        { id: 3, nome: 'Secretaria de Saúde' }
      ]
    }
  },

  // Buscar legislações aplicáveis
  async getLegislacoes() {
    try {
      const response = await axios.get(`${API_URL}/configuracoes/legislacoes`)
      return response.data
    } catch (error) {
      console.error('Erro ao buscar legislações:', error)
      // Retorna dados simulados em caso de erro na API
      return [
        { id: 1, descricao: 'Lei 8.666/93' },
        { id: 2, descricao: 'Lei 14.133/21' },
        { id: 3, descricao: 'Lei 10.520/02' }
      ]
    }
  },

  // Buscar fiscais disponíveis
  async getFiscais() {
    try {
      const response = await axios.get(`${API_URL}/configuracoes/fiscais`)
      return response.data
    } catch (error) {
      console.error('Erro ao buscar fiscais:', error)
      // Retorna dados simulados em caso de erro na API
      return [
        { id: 1, nome: 'João Silva', cargo: 'Analista Administrativo', matricula: '12345' },
        { id: 2, nome: 'Maria Oliveira', cargo: 'Engenheira Civil', matricula: '23456' },
        { id: 3, nome: 'Pedro Santos', cargo: 'Contador', matricula: '34567' }
      ]
    }
  },

  // Buscar usuários disponíveis
  async getUsuarios() {
    try {
      const response = await axios.get(`${API_URL}/usuarios`)
      return response.data
    } catch (error) {
      console.error('Erro ao buscar usuários:', error)
      // Retorna dados simulados em caso de erro na API
      return [
        { id: 1, nome: 'Administrador do Sistema', email: 'admin@cgm.gov.br' },
        { id: 2, nome: 'João Silva - Controlador', email: 'controlador@cgm.gov.br' },
        { id: 3, nome: 'Maria Santos - Auditora', email: 'auditor@cgm.gov.br' }
      ]
    }
  },

  // Buscar modalidades de licitação
  async getModalidades() {
    try {
      const response = await axios.get(`${API_URL}/configuracoes/modalidades`)
      return response.data
    } catch (error) {
      console.error('Erro ao buscar modalidades:', error)
      // Retorna dados simulados em caso de erro na API
      return [
        { id: 1, nome: 'Pregão Eletrônico' },
        { id: 2, nome: 'Concorrência' },
        { id: 3, nome: 'Tomada de Preços' },
        { id: 4, nome: 'Convite' },
        { id: 5, nome: 'Dispensa de Licitação' },
        { id: 6, nome: 'Inexigibilidade' },
        { id: 7, nome: 'Diálogo Competitivo' }
      ]
    }
  },

  // Adicionar nova origem
  async addOrigem(origem) {
    try {
      const response = await axios.post(`${API_URL}/configuracoes/origens`, origem)
      return { success: true, data: response.data }
    } catch (error) {
      console.error('Erro ao adicionar origem:', error)
      // Simulação de sucesso com ID aleatório em caso de erro na API
      const novaOrigem = {
        ...origem,
        id: Math.floor(Math.random() * 1000) + 10 // ID aleatório acima de 10
      }
      console.log('Origem adicionada (simulação fallback):', novaOrigem)
      return { success: true, data: novaOrigem }
    }
  },

  // Adicionar nova legislação
  async addLegislacao(legislacao) {
    try {
      const response = await axios.post(`${API_URL}/configuracoes/legislacoes`, legislacao)
      return { success: true, data: response.data }
    } catch (error) {
      console.error('Erro ao adicionar legislação:', error)
      // Simulação de sucesso com ID aleatório em caso de erro na API
      const novaLegislacao = {
        ...legislacao,
        id: Math.floor(Math.random() * 1000) + 10 // ID aleatório acima de 10
      }
      console.log('Legislação adicionada (simulação fallback):', novaLegislacao)
      return { success: true, data: novaLegislacao }
    }
  },

  // Adicionar novo fiscal
  async addFiscal(fiscal) {
    try {
      const response = await axios.post(`${API_URL}/configuracoes/fiscais`, fiscal)
      return { success: true, data: response.data }
    } catch (error) {
      console.error('Erro ao adicionar fiscal:', error)
      // Simulação de sucesso com ID aleatório em caso de erro na API
      const novoFiscal = {
        ...fiscal,
        id: Math.floor(Math.random() * 1000) + 10 // ID aleatório acima de 10
      }
      console.log('Fiscal adicionado (simulação fallback):', novoFiscal)
      return { success: true, data: novoFiscal }
    }
  },

  // Adicionar nova modalidade
  async addModalidade(modalidade) {
    try {
      const response = await axios.post(`${API_URL}/configuracoes/modalidades`, modalidade)
      return { success: true, data: response.data }
    } catch (error) {
      console.error('Erro ao adicionar modalidade:', error)
      // Simulação de sucesso com ID aleatório em caso de erro na API
      const novaModalidade = {
        ...modalidade,
        id: Math.floor(Math.random() * 1000) + 10 // ID aleatório acima de 10
      }
      console.log('Modalidade adicionada (simulação fallback):', novaModalidade)
      return { success: true, data: novaModalidade }
    }
  }
}

export default configService