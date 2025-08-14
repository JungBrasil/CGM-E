import axios from 'axios'
import { API_URL, getAuthHeaders } from '../config/api.js'

// Configurar axios com token de desenvolvimento
axios.defaults.headers.common['Authorization'] = 'Bearer token-acesso-sem-login'

export const secretariasService = {
  // Listar secretarias
  async getSecretarias(params = {}) {
    try {
      const response = await axios.get(`${API_URL}/secretarias`, { params })
      return response.data
    } catch (error) {
      console.error('Erro ao buscar secretarias:', error)
      throw error
    }
  },

  // Listar secretarias ativas
  async getSecretariasAtivas() {
    try {
      const response = await axios.get(`${API_URL}/secretarias/ativas`)
      return response.data
    } catch (error) {
      console.error('Erro ao buscar secretarias ativas:', error)
      throw error
    }
  },

  // Buscar secretaria por ID
  async getSecretaria(id) {
    try {
      const response = await axios.get(`${API_URL}/secretarias/${id}`)
      return response.data
    } catch (error) {
      console.error('Erro ao buscar secretaria:', error)
      throw error
    }
  },

  // Criar nova secretaria
  async createSecretaria(secretariaData) {
    try {
      const response = await axios.post(`${API_URL}/secretarias`, secretariaData)
      return response.data
    } catch (error) {
      console.error('Erro ao criar secretaria:', error)
      throw error
    }
  },

  // Atualizar secretaria
  async updateSecretaria(id, secretariaData) {
    try {
      const response = await axios.put(`${API_URL}/secretarias/${id}`, secretariaData)
      return response.data
    } catch (error) {
      console.error('Erro ao atualizar secretaria:', error)
      throw error
    }
  },

  // Excluir secretaria
  async deleteSecretaria(id) {
    try {
      const response = await axios.delete(`${API_URL}/secretarias/${id}`)
      return response.data
    } catch (error) {
      console.error('Erro ao excluir secretaria:', error)
      throw error
    }
  }
}

export default secretariasService