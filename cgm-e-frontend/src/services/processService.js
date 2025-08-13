import axios from 'axios'

const API_URL = 'http://localhost:5000/api'

// Configurar axios com token de desenvolvimento
axios.defaults.headers.common['Authorization'] = 'Bearer token-acesso-sem-login'

export const processService = {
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
        setor: processData.setor?.trim() || 'CGM',
        origem: processData.origem?.trim(),
        responsavelId: 'cme8z7236000010i3t192h5ge', // ID do usuário administrador criado
        dataAbertura: processData.dataAbertura || new Date().toISOString(),
        dataLimite: processData.dataLimite || null,
        status: processData.status || 'ABERTO',
        observacoes: processData.observacoesGerais?.trim() || null,
        tipoProcesso: processData.tipoProcesso,
        modalidadeLicitacao: processData.modalidadeLicitacao,
        numeroLicitacao: processData.numeroLicitacao,
        valorMedio: processData.valorMedio,
        fiscaisDesignados: processData.fiscaisDesignados ? JSON.stringify(processData.fiscaisDesignados) : null,
        checklistPreparatorio: processData.checklistPreparatorio ? JSON.stringify(processData.checklistPreparatorio) : null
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