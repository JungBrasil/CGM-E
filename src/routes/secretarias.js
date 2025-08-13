const express = require('express')
const { body, param, validationResult } = require('express-validator')
const { prisma } = require('../config/database')
const { logger, logAudit } = require('../config/logger')
const { catchAsync, createValidationError, createNotFoundError } = require('../middleware/errorHandler')
const { authorize, authorizeModule } = require('../middleware/auth')

const router = express.Router()

// GET /api/secretarias - Listar secretarias
router.get('/', authorizeModule('configuracoes', 'read'), catchAsync(async (req, res) => {
  const { ativo, search } = req.query
  
  const where = {}
  
  if (ativo !== undefined) {
    where.ativo = ativo === 'true'
  }
  
  if (search) {
    where.nome = {
      contains: search,
      mode: 'insensitive'
    }
  }
  
  const secretarias = await prisma.secretaria.findMany({
    where,
    orderBy: { nome: 'asc' }
  })
  
  res.json({
    success: true,
    data: {
      secretarias,
      total: secretarias.length
    }
  })
}))

// GET /api/secretarias/ativas - Listar apenas secretarias ativas
router.get('/ativas', authorizeModule('configuracoes', 'read'), catchAsync(async (req, res) => {
  const secretarias = await prisma.secretaria.findMany({
    where: { ativo: true },
    select: {
      id: true,
      nome: true
    },
    orderBy: { nome: 'asc' }
  })
  
  res.json({
    success: true,
    data: {
      secretarias
    }
  })
}))

// GET /api/secretarias/:id - Buscar secretaria por ID
router.get('/:id', [
  param('id').isLength({ min: 25, max: 25 }).withMessage('ID deve ser válido')
], authorizeModule('configuracoes', 'read'), catchAsync(async (req, res) => {
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    throw createValidationError('ID inválido')
  }
  
  const { id } = req.params
  
  const secretaria = await prisma.secretaria.findUnique({
    where: { id }
  })
  
  if (!secretaria) {
    return res.status(404).json({
      success: false,
      message: 'Secretaria não encontrada'
    })
  }
  
  res.json({
    success: true,
    data: { secretaria }
  })
}))

// POST /api/secretarias - Criar nova secretaria
router.post('/', [
  body('nome').notEmpty().withMessage('Nome da secretaria é obrigatório')
], authorizeModule('configuracoes', 'create'), catchAsync(async (req, res) => {
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    throw createValidationError('Dados inválidos para criação da secretaria')
  }
  
  const { nome } = req.body
  
  // Verificar se já existe secretaria com o mesmo nome
  const existingSecretaria = await prisma.secretaria.findFirst({
    where: { nome }
  })
  
  if (existingSecretaria) {
    throw createValidationError(`Já existe uma secretaria com o nome '${nome}'`)
  }
  
  // Criar secretaria
  const secretaria = await prisma.secretaria.create({
    data: { nome }
  })
  
  // Log de auditoria
  logAudit(
    req.user.id,
    'CREATE',
    'secretaria',
    secretaria.id,
    null,
    { nome },
    req.ip,
    req.get('User-Agent')
  )
  
  res.status(201).json({
    success: true,
    data: { secretaria }
  })
}))

// PUT /api/secretarias/:id - Atualizar secretaria
router.put('/:id', [
  param('id').isLength({ min: 25, max: 25 }).withMessage('ID deve ser válido'),
  body('nome').notEmpty().withMessage('Nome da secretaria é obrigatório')
], authorizeModule('configuracoes', 'update'), catchAsync(async (req, res) => {
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    throw createValidationError('Dados inválidos para atualização da secretaria')
  }
  
  const { id } = req.params
  const { nome, ativo } = req.body
  
  // Verificar se a secretaria existe
  const existingSecretaria = await prisma.secretaria.findUnique({
    where: { id }
  })
  
  if (!existingSecretaria) {
    return res.status(404).json({
      success: false,
      message: 'Secretaria não encontrada'
    })
  }
  
  // Verificar se já existe outra secretaria com o mesmo nome
  const duplicateSecretaria = await prisma.secretaria.findFirst({
    where: {
      nome,
      id: { not: id }
    }
  })
  
  if (duplicateSecretaria) {
    throw createValidationError(`Já existe uma secretaria com o nome '${nome}'`)
  }
  
  // Atualizar secretaria
  const secretaria = await prisma.secretaria.update({
    where: { id },
    data: {
      nome,
      ativo: ativo !== undefined ? ativo : existingSecretaria.ativo
    }
  })
  
  // Log de auditoria
  logAudit(
    req.user.id,
    'UPDATE',
    'secretaria',
    secretaria.id,
    existingSecretaria,
    { nome, ativo },
    req.ip,
    req.get('User-Agent')
  )
  
  res.json({
    success: true,
    data: { secretaria }
  })
}))

// DELETE /api/secretarias/:id - Excluir secretaria
router.delete('/:id', [
  param('id').isLength({ min: 25, max: 25 }).withMessage('ID deve ser válido')
], authorizeModule('configuracoes', 'delete'), catchAsync(async (req, res) => {
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    throw createValidationError('ID inválido')
  }
  
  const { id } = req.params
  
  // Verificar se a secretaria existe
  const existingSecretaria = await prisma.secretaria.findUnique({
    where: { id }
  })
  
  if (!existingSecretaria) {
    return res.status(404).json({
      success: false,
      message: 'Secretaria não encontrada'
    })
  }
  
  // Verificar se a secretaria está sendo usada em processos
  const processosCount = await prisma.processoSecretaria.count({
    where: { secretariaId: id }
  })
  
  if (processosCount > 0) {
    throw createValidationError('Não é possível excluir esta secretaria pois ela está sendo utilizada em processos')
  }
  
  // Excluir secretaria
  await prisma.secretaria.delete({
    where: { id }
  })
  
  // Log de auditoria
  logAudit(
    req.user.id,
    'DELETE',
    'secretaria',
    id,
    existingSecretaria,
    null,
    req.ip,
    req.get('User-Agent')
  )
  
  res.json({
    success: true,
    message: 'Secretaria excluída com sucesso'
  })
}))

module.exports = router