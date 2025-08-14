const axios = require('axios')

// Configurar axios
axios.defaults.headers.common['Authorization'] = 'Bearer token-acesso-sem-login'

const testData = {
  numero: '2025001',
  ano: 2025,
  objeto: 'Teste de criação de processo para debug',
  setor: 'CGM',
  responsavelId: 'cmebd7olo0000xdxale0j1jco',
  dataAbertura: new Date().toISOString(),
  dataLimite: null,
  status: 'ABERTO',
  observacoes: null
}

console.log('=== DADOS DE TESTE ===')
console.log(JSON.stringify(testData, null, 2))

axios.post('http://localhost:5000/api/processos', testData)
  .then(response => {
    console.log('=== SUCESSO ===')
    console.log(response.data)
  })
  .catch(error => {
    console.log('=== ERRO ===')
    console.log('Status:', error.response?.status)
    console.log('Data:', error.response?.data)
    console.log('Headers:', error.response?.headers)
  })