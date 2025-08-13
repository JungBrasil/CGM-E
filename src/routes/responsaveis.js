const express = require('express')
const { body, param, validationResult } = require('express-validator')
const { prisma } = require('../config/database')
const { logger, logAudit } = require('../config/logger')
const { catchAsync, createValidationError, createNotFoundError } = require('../middleware/errorHandler')
const { authMiddleware, authorize } = require('../middleware/auth')

const router = express.Router()

// Aplicar middleware de autenticação em todas as rotas
router.use(authMiddleware)

// Validações
const createResponsavelValidation = [
  body('nome')
    .notEmpty()
    .withMessage('Nome é obrigatório')
    .isLength({ min: 2, max: 100 })
    .withMessage('Nome deve ter entre 2 e 100 caracteres'),
  body('funcao')
    .notEmpty()
    .withMessage('Função é obrigatória')
    .isLength({ min: 2, max: 100 })
    .withMessage('Função deve ter entre 2 e 100 caracteres'),
  body('matricula')
    .notEmpty()
    .withMessage('Matrícula é obrigatória')
    .isLength({ min: 1, max: 20 })
    .withMessage('Matrícula deve ter entre 1 e 20 caracteres')
]

const updateResponsavelValidation = [
  body('nome')
    .optional()
    .isLength({ min: 2, max: 100 })
    .withMessage('Nome deve ter entre 2 e 100 caracteres'),
  body('funcao')
    .optional()
    .isLength({ min: 2, max: 100 })
    .withMessage('Função deve ter entre 2 e 100 caracteres'),
  body('matricula')
    .optional()
    .isLength({ min: 1, max: 20 })
    .withMessage('Matrícula deve ter entre 1 e 20 caracteres'),
  body('ativo')
    .optional()
    .isBoolean()
    .withMessage('Ativo deve ser um valor booleano')
]

// GET /api/responsaveis - Listar responsáveis
router.get('/', catchAsync(async (req, res) => {
  const { page = 1, limit = 50, search, ativo } = req.query
  const skip = (page - 1) * limit

  const where = {}
  
  if (search) {
    where.OR = [
      { nome: { contains: search, mode: 'insensitive' } },
      { funcao: { contains: search, mode: 'insensitive' } },
      { matricula: { contains: search, mode: 'insensitive' } }
    ]
  }

  if (ativo !== undefined) {
    where.ativo = ativo === 'true'
  }

  const [responsaveis, total] = await Promise.all([
    prisma.responsavel.findMany({
      where,
      skip: parseInt(skip),
      take: parseInt(limit),
      orderBy: { nome: 'asc' }
    }),
    prisma.responsavel.count({ where })
  ])

  res.json({
    success: true,
    data: {
      responsaveis,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    }
  })
}))

// GET /api/responsaveis/ativos - Listar apenas responsáveis ativos
router.get('/ativos', catchAsync(async (req, res) => {
  const responsaveis = await prisma.responsavel.findMany({
    where: { ativo: true },
    orderBy: { nome: 'asc' },
    select: {
      id: true,
      nome: true,
      funcao: true,
      matricula: true
    }
  })

  res.json({
    success: true,
    data: { responsaveis }
  })
}))

// GET /api/responsaveis/:id - Buscar responsável por ID
router.get('/:id', [
  param('id').isLength({ min: 25, max: 25 }).withMessage('ID deve ser válido')
], catchAsync(async (req, res) => {
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    throw createValidationError('ID inválido')
  }

  const { id } = req.params

  const responsavel = await prisma.responsavel.findUnique({
    where: { id }
  })

  if (!responsavel) {
    throw createNotFoundError('Responsável não encontrado')
  }

  res.json({
    success: true,
    data: { responsavel }
  })
}))

// POST /api/responsaveis - Criar responsável
router.post('/', authorize('ADMINISTRADOR', 'CONTROLADOR'), createResponsavelValidation, catchAsync(async (req, res) => {
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    throw createValidationError('Dados inválidos para criação do responsável')
  }

  const { nome, funcao, matricula } = req.body

  // Verificar se a matrícula já existe em responsáveis ativos
  const responsavelExistente = await prisma.responsavel.findFirst({
    where: { 
      matricula,
      ativo: true
    }
  })

  if (responsavelExistente) {
    return res.status(400).json({
      success: false,
      message: 'Já existe um responsável ativo com esta matrícula'
    })
  }

  const novoResponsavel = await prisma.responsavel.create({
    data: {
      nome,
      funcao,
      matricula
    }
  })

  // Log de auditoria
  logAudit(
    req.user.id,
    'CREATE',
    'responsaveis',
    novoResponsavel.id,
    null,
    novoResponsavel,
    req.ip,
    req.get('User-Agent')
  )

  logger.info(`Responsável ${nome} (${matricula}) criado por ${req.user.email}`)

  res.status(201).json({
    success: true,
    message: 'Responsável criado com sucesso',
    data: { responsavel: novoResponsavel }
  })
}))

// PUT /api/responsaveis/:id - Atualizar responsável
router.put('/:id', authorize('ADMINISTRADOR', 'CONTROLADOR'), [
  param('id').isLength({ min: 25, max: 25 }).withMessage('ID deve ser válido'),
  ...updateResponsavelValidation
], catchAsync(async (req, res) => {
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    throw createValidationError('Dados inválidos para atualização do responsável')
  }

  const { id } = req.params
  const dadosAtualizacao = req.body

  // Buscar responsável atual
  const responsavelAtual = await prisma.responsavel.findUnique({
    where: { id }
  })

  if (!responsavelAtual) {
    throw createNotFoundError('Responsável não encontrado')
  }

  // Se a matrícula está sendo alterada, verificar se não existe outra igual em responsáveis ativos
  if (dadosAtualizacao.matricula && dadosAtualizacao.matricula !== responsavelAtual.matricula) {
    const responsavelExistente = await prisma.responsavel.findFirst({
      where: { 
        matricula: dadosAtualizacao.matricula,
        ativo: true
      }
    })

    if (responsavelExistente) {
      return res.status(400).json({
        success: false,
        message: 'Já existe um responsável ativo com esta matrícula'
      })
    }
  }

  const responsavelAtualizado = await prisma.responsavel.update({
    where: { id },
    data: dadosAtualizacao
  })

  // Log de auditoria
  logAudit(
    req.user.id,
    'UPDATE',
    'responsaveis',
    id,
    responsavelAtual,
    responsavelAtualizado,
    req.ip,
    req.get('User-Agent')
  )

  logger.info(`Responsável ${responsavelAtualizado.nome} (${responsavelAtualizado.matricula}) atualizado por ${req.user.email}`)

  res.json({
    success: true,
    message: 'Responsável atualizado com sucesso',
    data: { responsavel: responsavelAtualizado }
  })
}))

// DELETE /api/responsaveis/:id - Excluir responsável (soft delete)
router.delete('/:id', authorize('ADMINISTRADOR', 'CONTROLADOR'), [
  param('id').isLength({ min: 25, max: 25 }).withMessage('ID deve ser válido')
], catchAsync(async (req, res) => {
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    throw createValidationError('ID inválido')
  }

  const { id } = req.params

  const responsavel = await prisma.responsavel.findUnique({
    where: { id }
  })

  if (!responsavel) {
    throw createNotFoundError('Responsável não encontrado')
  }

  // Soft delete - marcar como inativo
  const responsavelInativado = await prisma.responsavel.update({
    where: { id },
    data: { ativo: false }
  })

  // Log de auditoria
  logAudit(
    req.user.id,
    'DELETE',
    'responsaveis',
    id,
    responsavel,
    responsavelInativado,
    req.ip,
    req.get('User-Agent')
  )

  logger.info(`Responsável ${responsavel.nome} (${responsavel.matricula}) inativado por ${req.user.email}`)

  res.json({
    success: true,
    message: 'Responsável inativado com sucesso'
  })
}))

module.exports = router