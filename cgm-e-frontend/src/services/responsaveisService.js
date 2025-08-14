import axios from 'axios'
import { API_URL, getAuthHeaders } from '../config/api.js'

// Configurar axios com token de desenvolvimento
axios.defaults.headers.common['Authorization'] = 'Bearer token-acesso-sem-login'

export const responsaveisService = {
  // Listar responsáveis
  async getResponsaveis(params = {}) {
    try {
      const response = await axios.get(`${API_URL}/responsaveis`, { params })
      return response.data
    } catch (error) {
      console.error('Erro ao buscar responsáveis:', error)
      throw error
    }
  },

  // Buscar responsável por ID
  async getResponsavel(id) {
    try {
      const response = await axios.get(`${API_URL}/responsaveis/${id}`)
      return response.data
    } catch (error) {
      console.error('Erro ao buscar responsável:', error)
      throw error
    }
  },

  // Criar responsável
  async createResponsavel(data) {
    try {
      const response = await axios.post(`${API_URL}/responsaveis`, data)
      return response.data
    } catch (error) {
      console.error('Erro ao criar responsável:', error)
      throw error
    }
  },

  // Atualizar responsável
  async updateResponsavel(id, data) {
    try {
      const response = await axios.put(`${API_URL}/responsaveis/${id}`, data)
      return response.data
    } catch (error) {
      console.error('Erro ao atualizar responsável:', error)
      throw error
    }
  },

  // Listar responsáveis ativos
  async getResponsaveisAtivos() {
    try {
      const response = await axios.get(`${API_URL}/responsaveis/ativos`)
      return response.data
    } catch (error) {
      console.error('Erro ao buscar responsáveis ativos:', error)
      throw error
    }
  },

  // Excluir responsável
  async deleteResponsavel(id) {
    try {
      const response = await axios.delete(`${API_URL}/responsaveis/${id}`)
      return response.data
    } catch (error) {
      console.error('Erro ao excluir responsável:', error)
      throw error
    }
  }
}