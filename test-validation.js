const express = require('express')
const { body, validationResult } = require('express-validator')

const app = express()
app.use(express.json())

// Validações idênticas às do arquivo processos.js
const createProcessoValidation = [
  body('numero')
    .notEmpty()
    .withMessage('Número é obrigatório')
    .isLength({ min: 1, max: 20 })
    .withMessage('Número deve ter entre 1 e 20 caracteres'),
  body('ano')
    .isInt({ min: 2000, max: 2100 })
    .withMessage('Ano deve ser válido'),
  body('objeto')
    .notEmpty()
    .withMessage('Objeto é obrigatório')
    .isLength({ min: 10, max: 1000 })
    .withMessage('Objeto deve ter entre 10 e 1000 caracteres'),
  body('setor')
    .notEmpty()
    .withMessage('Setor é obrigatório'),
  body('responsavelId')
    .isLength({ min: 25, max: 25 })
    .matches(/^[a-z0-9]+$/)
    .withMessage('ID do responsável deve ser válido'),
  body('dataAbertura')
    .isISO8601()
    .withMessage('Data de abertura deve ser válida'),
  body('dataLimite')
    .optional()
    .isISO8601()
    .withMessage('Data limite deve ser válida'),
  body('status')
    .optional()
    .isIn(['ABERTO', 'EM_ANALISE', 'PARECER_EMITIDO', 'FINALIZADO', 'ARQUIVADO'])
    .withMessage('Status inválido')
]

app.post('/test', createProcessoValidation, (req, res) => {
  console.log('=== DADOS RECEBIDOS ===')
  console.log('Body:', JSON.stringify(req.body, null, 2))
  
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    console.log('=== ERROS DE VALIDAÇÃO ===')
    console.log('Erros:', JSON.stringify(errors.array(), null, 2))
    return res.status(400).json({
      success: false,
      errors: errors.array()
    })
  }
  
  console.log('=== VALIDAÇÃO PASSOU ===')
  res.json({
    success: true,
    message: 'Validação passou com sucesso',
    data: req.body
  })
})

app.listen(3002, () => {
  console.log('Servidor de teste rodando na porta 3002')
})