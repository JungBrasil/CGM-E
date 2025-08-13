import { createClient } from '@supabase/supabase-js'

// Configurações do Supabase
const supabaseUrl = 'https://gpysupodcxrhmmpujptu.supabase.co'
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImdweXN1cG9kY3hyaG1tcHVqcHR1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTUxMDkzNjAsImV4cCI6MjA3MDY4NTM2MH0.oUceThgYseUfnSwpS9XHuODVhBSGpaRxechh-ihP3uk'

// Criar cliente Supabase
export const supabase = createClient(supabaseUrl, supabaseKey)

// Configurações opcionais
export const supabaseConfig = {
  url: supabaseUrl,
  key: supabaseKey,
  options: {
    auth: {
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: true
    },
    realtime: {
      params: {
        eventsPerSecond: 10
      }
    }
  }
}

// Funções utilitárias para o Supabase
export const supabaseUtils = {
  // Verificar se está conectado
  async checkConnection() {
    try {
      const { data, error } = await supabase.from('configuracoes').select('count').limit(1)
      return !error
    } catch (error) {
      console.error('Erro ao verificar conexão com Supabase:', error)
      return false
    }
  },

  // Obter informações da sessão
  async getSession() {
    const { data: { session } } = await supabase.auth.getSession()
    return session
  },

  // Fazer logout
  async signOut() {
    const { error } = await supabase.auth.signOut()
    return { error }
  }
}

export default supabase