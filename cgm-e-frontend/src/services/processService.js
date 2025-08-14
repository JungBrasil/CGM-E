import axios from 'axios'
import { API_URL, getAuthHeaders } from '../config/api.js'

// Configurar axios com headers baseados no ambiente
axios.defaults.headers.common = {
  ...axios.defaults.headers.common,
  ...getAuthHeaders()
}

export const processService = {
  // Buscar ID do usuário administrador
  async getAdminUserId() {
    try {
      const response = await axios.get(`${API_URL}/usuarios?perfil=ADMINISTRADOR&limit=1`)
      if (response.data.success && response.data.data.usuarios.length > 0) {
        return response.data.data.usuarios[0].id
      }
      // Fallback para o UUID do usuário administrador
      return 'cmebd7olo0000xdxale0j1jco'
    } catch (error) {
      console.error('Erro ao buscar admin:', error)
      // Usar o UUID do usuário administrador
      return 'cmebd7olo0000xdxale0j1jco'
    }
  },

  // Criar novo processo
  async createProcess(processData) {
    try {
      console.log('Dados recebidos do formulário:', processData)
      
      // Validar campos obrigatórios antes de enviar
      if (!processData.numero || processData.numero.trim() === '') {
        throw new Error('Número do processo é obrigatório')
      }
      
      if (!processData.objeto || processData.objeto.trim().length < 10) {
        throw new Error('Objeto deve ter pelo menos 10 caracteres')
      }
      
      // Mapear os dados do formulário para o formato esperado pela API
      const mappedData = {
        numero: processData.numero.toString().trim(),
        ano: parseInt(processData.ano) || new Date().getFullYear(),
        objeto: processData.objeto.trim(),
        setor: processData.secretarias && processData.secretarias.length > 0 ? processData.secretarias[0] : 'CGM',
        responsavelId: processData.responsavelId || await this.getAdminUserId(), // ID do usuário administrador
        dataAbertura: processData.dataAbertura ? new Date(processData.dataAbertura).toISOString() : new Date().toISOString(),
        dataLimite: processData.dataLimite || null,
        status: processData.status || 'ABERTO',
        observacoes: processData.observacoesGerais?.trim() || null
      }
      
      console.log('Dados mapeados para envio:', mappedData)
      
      // Validar dados mapeados
      console.log('Validações:')
      console.log('- numero:', typeof mappedData.numero, mappedData.numero)
      console.log('- ano:', typeof mappedData.ano, mappedData.ano)
      console.log('- objeto:', typeof mappedData.objeto, mappedData.objeto?.length)
      console.log('- setor:', typeof mappedData.setor, mappedData.setor)
      console.log('- responsavelId:', typeof mappedData.responsavelId, mappedData.responsavelId)
      console.log('- dataAbertura:', typeof mappedData.dataAbertura, mappedData.dataAbertura)
      
      const response = await axios.post(`${API_URL}/processos`, mappedData)
      return response.data
    } catch (error) {
      console.error('Erro ao criar processo:', error)
      if (error.response) {
        console.error('Resposta do servidor:', error.response.data)
        console.error('Status:', error.response.status)
      }
      throw error
    }
  },

  // Buscar todos os processos
  async getProcesses(params = {}) {
    try {
      const response = await axios.get(`${API_URL}/processos`, { params })
      return response.data
    } catch (error) {
      console.error('Erro ao buscar processos:', error)
      // Retorna dados simulados em caso de erro na API
      return {
        success: true,
        data: {
          processos: [
            {
              id: 1,
              numero: '2023/001234',
              objeto: 'Aquisição de Equipamentos de Informática',
              status: 'EM_ANALISE',
              responsavel: { nome: 'Ana Silva' },
              dataAbertura: '2023-10-15',
              dataLimite: '2023-11-30',
            },
            {
              id: 2,
              numero: '2023/002345',
              objeto: 'Contratação de Serviços de Limpeza',
              status: 'ABERTO',
              responsavel: { nome: 'Carlos Oliveira' },
              dataAbertura: '2023-09-20',
              dataLimite: '2023-11-20',
            }
          ],
          pagination: {
            total: 2,
            page: 1,
            totalPages: 1
          }
        }
      }
    }
  },

  // Buscar processo por ID
  async getProcessById(id) {
    try {
      const response = await axios.get(`${API_URL}/processos/${id}`)
      return response.data
    } catch (error) {
      console.error('Erro ao buscar processo:', error)
      throw error
    }
  },

  // Atualizar processo
  async updateProcess(id, processData) {
    try {
      const response = await axios.put(`${API_URL}/processos/${id}`, processData)
      return response.data
    } catch (error) {
      console.error('Erro ao atualizar processo:', error)
      throw error
    }
  },

  // Excluir processo
  async deleteProcess(id) {
    try {
      const response = await axios.delete(`${API_URL}/processos/${id}`)
      return response.data
    } catch (error) {
      console.error('Erro ao excluir processo:', error)
      throw error
    }
  }
}

export default processService