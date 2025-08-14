import axios from 'axios'
import { API_URL, getAuthHeaders } from '../config/api.js'

// Configurar interceptor para adicionar token automaticamente
axios.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

// Interceptor para lidar com respostas de erro
axios.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Limpar dados de autenticação e redirecionar para login
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      window.location.href = '/login'
    }
    return Promise.reject(error)
  }
)

export const authService = {
  async login(email, senha) {
    try {
      const response = await axios.post(`${API_URL}/auth/login`, {
        email,
        senha
      })
      return response.data
    } catch (error) {
      console.error('Erro no login:', error)
      if (error.response?.data) {
        return error.response.data
      }
      return {
        success: false,
        message: 'Erro de conexão com o servidor'
      }
    }
  },

  async getProfile() {
    try {
      const response = await axios.get(`${API_URL}/auth/validate-token`)
      return response.data.data.user
    } catch (error) {
      console.error('Erro ao obter perfil:', error)
      throw error
    }
  },

  async refreshToken() {
    try {
      const response = await axios.post(`${API_URL}/auth/refresh-token`)
      return response.data
    } catch (error) {
      console.error('Erro ao renovar token:', error)
      throw error
    }
  },

  logout() {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
  }
}

export default authService