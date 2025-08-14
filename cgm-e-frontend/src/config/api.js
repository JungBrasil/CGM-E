// Configuração da API baseada no ambiente
const getApiUrl = () => {
  // Em produção, usar a URL relativa (mesmo domínio)
  if (import.meta.env.PROD) {
    return '/api'
  }
  
  // Em desenvolvimento, usar localhost
  return 'http://localhost:5000/api'
}

export const API_URL = getApiUrl()

// Token de desenvolvimento (apenas para desenvolvimento)
export const DEV_TOKEN = 'Bearer token-acesso-sem-login'

// Configuração do axios baseada no ambiente
export const getAuthHeaders = () => {
  if (import.meta.env.PROD) {
    // Em produção, usar autenticação real
    const token = localStorage.getItem('authToken')
    return token ? { 'Authorization': `Bearer ${token}` } : {}
  }
  
  // Em desenvolvimento, usar token fixo
  return { 'Authorization': DEV_TOKEN }
}

export default {
  API_URL,
  DEV_TOKEN,
  getAuthHeaders
}