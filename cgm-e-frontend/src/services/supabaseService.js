import { supabase } from './supabaseClient'

// Serviço para interagir com o Supabase
export const supabaseService = {
  // Configurações
  async getConfiguracoes() {
    try {
      const { data, error } = await supabase
        .from('configuracoes')
        .select('*')
        .order('chave')
      
      if (error) throw error
      return data
    } catch (error) {
      console.error('Erro ao buscar configurações:', error)
      throw error
    }
  },

  async createConfiguracao(configuracao) {
    try {
      const { data, error } = await supabase
        .from('configuracoes')
        .insert([configuracao])
        .select()
      
      if (error) throw error
      return data[0]
    } catch (error) {
      console.error('Erro ao criar configuração:', error)
      throw error
    }
  },

  // Usuários
  async getUsuarios() {
    try {
      const { data, error } = await supabase
        .from('usuarios')
        .select('*')
        .order('nome')
      
      if (error) throw error
      return data
    } catch (error) {
      console.error('Erro ao buscar usuários:', error)
      throw error
    }
  },

  async createUsuario(usuario) {
    try {
      const { data, error } = await supabase
        .from('usuarios')
        .insert([usuario])
        .select()
      
      if (error) throw error
      return data[0]
    } catch (error) {
      console.error('Erro ao criar usuário:', error)
      throw error
    }
  },

  // Processos
  async getProcessos() {
    try {
      const { data, error } = await supabase
        .from('processos')
        .select(`
          *,
          responsavel:usuarios(id, nome, email)
        `)
        .order('createdAt', { ascending: false })
      
      if (error) throw error
      return data
    } catch (error) {
      console.error('Erro ao buscar processos:', error)
      throw error
    }
  },

  async createProcesso(processo) {
    try {
      const { data, error } = await supabase
        .from('processos')
        .insert([processo])
        .select()
      
      if (error) throw error
      return data[0]
    } catch (error) {
      console.error('Erro ao criar processo:', error)
      throw error
    }
  },

  // Secretarias
  async getSecretarias() {
    try {
      const { data, error } = await supabase
        .from('secretarias')
        .select('*')
        .order('nome')
      
      if (error) throw error
      return data
    } catch (error) {
      console.error('Erro ao buscar secretarias:', error)
      throw error
    }
  },

  async createSecretaria(secretaria) {
    try {
      const { data, error } = await supabase
        .from('secretarias')
        .insert([secretaria])
        .select()
      
      if (error) throw error
      return data[0]
    } catch (error) {
      console.error('Erro ao criar secretaria:', error)
      throw error
    }
  },

  // Responsáveis
  async getResponsaveis() {
    try {
      const { data, error } = await supabase
        .from('responsaveis')
        .select('*')
        .order('nome')
      
      if (error) throw error
      return data
    } catch (error) {
      console.error('Erro ao buscar responsáveis:', error)
      throw error
    }
  },

  async createResponsavel(responsavel) {
    try {
      const { data, error } = await supabase
        .from('responsaveis')
        .insert([responsavel])
        .select()
      
      if (error) throw error
      return data[0]
    } catch (error) {
      console.error('Erro ao criar responsável:', error)
      throw error
    }
  },

  // Funções utilitárias
  async testConnection() {
    try {
      const { data, error } = await supabase
        .from('configuracoes')
        .select('count')
        .limit(1)
      
      return !error
    } catch (error) {
      console.error('Erro ao testar conexão:', error)
      return false
    }
  },

  // Subscrições em tempo real
  subscribeToTable(table, callback) {
    return supabase
      .channel(`public:${table}`)
      .on('postgres_changes', 
        { event: '*', schema: 'public', table }, 
        callback
      )
      .subscribe()
  },

  // Remover subscrição
  unsubscribe(subscription) {
    if (subscription) {
      supabase.removeChannel(subscription)
    }
  }
}

export default supabaseService