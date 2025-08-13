const express = require('express')
const { body, validationResult } = require('express-validator')
const { prisma } = require('../config/database')
const { logger, logAudit } = require('../config/logger')
const { catchAsync, createValidationError, createNotFoundError } = require('../middleware/errorHandler')
const { authorize, authorizeModule } = require('../middleware/auth')

const router = express.Router()

// GET /api/configuracoes/origens - Listar origens de processo
router.get('/origens', authorizeModule('configuracoes', 'read'), catchAsync(async (req, res) => {
  const origens = await prisma.origemProcesso.findMany({
    orderBy: { nome: 'asc' }
  })

  res.json(origens)
}))

// POST /api/configuracoes/origens - Adicionar origem de processo
router.post('/origens', authorizeModule('configuracoes', 'create'), [
  body('nome').notEmpty().withMessage('Nome da origem é obrigatório')
], catchAsync(async (req, res) => {
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    throw createValidationError('Dados inválidos para criação da origem')
  }

  const { nome } = req.body

  // Verificar se já existe
  const existingOrigem = await prisma.origemProcesso.findFirst({
    where: { nome: { equals: nome } }
  })

  if (existingOrigem) {
    throw createValidationError(`Já existe uma origem com o nome '${nome}'`)
  }

  // Criar origem
  const origem = await prisma.origemProcesso.create({
    data: { nome }
  })

  // Log de auditoria
  logAudit(
    req.user.id,
    'CREATE',
    'origemProcesso',
    origem.id,
    null,
    { nome },
    req.ip,
    req.get('User-Agent')
  )

  res.status(201).json(origem)
}))

// GET /api/configuracoes/legislacoes - Listar legislações
router.get('/legislacoes', authorizeModule('configuracoes', 'read'), catchAsync(async (req, res) => {
  const legislacoes = await prisma.legislacao.findMany({
    orderBy: { descricao: 'asc' }
  })

  res.json(legislacoes)
}))

// POST /api/configuracoes/legislacoes - Adicionar legislação
router.post('/legislacoes', authorizeModule('configuracoes', 'create'), [
  body('descricao').notEmpty().withMessage('Descrição da legislação é obrigatória')
], catchAsync(async (req, res) => {
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    throw createValidationError('Dados inválidos para criação da legislação')
  }

  const { descricao } = req.body

  // Verificar se já existe
  const existingLegislacao = await prisma.legislacao.findFirst({
    where: { descricao: { equals: descricao } }
  })

  if (existingLegislacao) {
    throw createValidationError(`Já existe uma legislação com a descrição '${descricao}'`)
  }

  // Criar legislação
  const legislacao = await prisma.legislacao.create({
    data: { descricao }
  })

  // Log de auditoria
  logAudit(
    req.user.id,
    'CREATE',
    'legislacao',
    legislacao.id,
    null,
    { descricao },
    req.ip,
    req.get('User-Agent')
  )

  res.status(201).json(legislacao)
}))

// GET /api/configuracoes/fiscais - Listar fiscais
router.get('/fiscais', authorizeModule('configuracoes', 'read'), catchAsync(async (req, res) => {
  const fiscais = await prisma.fiscal.findMany({
    orderBy: { nome: 'asc' }
  })

  res.json(fiscais)
}))

// POST /api/configuracoes/fiscais - Adicionar fiscal
router.post('/fiscais', authorizeModule('configuracoes', 'create'), [
  body('nome').notEmpty().withMessage('Nome do fiscal é obrigatório'),
  body('cargo').notEmpty().withMessage('Cargo do fiscal é obrigatório'),
  body('matricula').notEmpty().withMessage('Matrícula do fiscal é obrigatória')
], catchAsync(async (req, res) => {
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    throw createValidationError('Dados inválidos para criação do fiscal')
  }

  const { nome, cargo, matricula } = req.body

  // Verificar se já existe fiscal com a mesma matrícula
  const existingFiscal = await prisma.fiscal.findFirst({
    where: { matricula }
  })

  if (existingFiscal) {
    throw createValidationError(`Já existe um fiscal com a matrícula '${matricula}'`)
  }

  // Criar fiscal
  const fiscal = await prisma.fiscal.create({
    data: { nome, cargo, matricula }
  })

  // Log de auditoria
  logAudit(
    req.user.id,
    'CREATE',
    'fiscal',
    fiscal.id,
    null,
    { nome, cargo, matricula },
    req.ip,
    req.get('User-Agent')
  )

  res.status(201).json(fiscal)
}))

// GET /api/configuracoes/modalidades - Listar modalidades
router.get('/modalidades', authorizeModule('configuracoes', 'read'), catchAsync(async (req, res) => {
  const modalidades = await prisma.modalidadeLicitacao.findMany({
    orderBy: { nome: 'asc' }
  })

  res.json(modalidades)
}))

// POST /api/configuracoes/modalidades - Adicionar modalidade
router.post('/modalidades', authorizeModule('configuracoes', 'create'), [
  body('nome').notEmpty().withMessage('Nome da modalidade é obrigatório')
], catchAsync(async (req, res) => {
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    throw createValidationError('Dados inválidos para criação da modalidade')
  }

  const { nome } = req.body

  // Verificar se já existe
  const existingModalidade = await prisma.modalidadeLicitacao.findFirst({
    where: { nome: { equals: nome } }
  })

  if (existingModalidade) {
    throw createValidationError(`Já existe uma modalidade com o nome '${nome}'`)
  }

  // Criar modalidade
  const modalidade = await prisma.modalidadeLicitacao.create({
    data: { nome }
  })

  // Log de auditoria
  logAudit(
    req.user.id,
    'CREATE',
    'modalidadeLicitacao',
    modalidade.id,
    null,
    { nome },
    req.ip,
    req.get('User-Agent')
  )

  res.status(201).json(modalidade)
}))

module.exports = router