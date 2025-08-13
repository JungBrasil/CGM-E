const express = require('express')
const { body, param, validationResult } = require('express-validator')
const { prisma } = require('../config/database')
const { logger, logAudit } = require('../config/logger')
const { catchAsync, createValidationError, createNotFoundError, createForbiddenError } = require('../middleware/errorHandler')
const { authMiddleware, authorize } = require('../middleware/auth')

const router = express.Router()

// Aplicar middleware de autenticação em todas as rotas
router.use(authMiddleware)

// GET /api/aprovacoes/pendentes - Listar usuários pendentes de aprovação
router.get('/pendentes', authorize('ADMINISTRADOR', 'CONTROLADOR'), catchAsync(async (req, res) => {
  const usuariosPendentes = await prisma.usuario.findMany({
    where: {
      aprovado: false,
      ativo: true
    },
    select: {
      id: true,
      nome: true,
      email: true,
      perfil: true,
      setor: true,
      createdAt: true,
      motivoRejeicao: true
    },
    orderBy: {
      createdAt: 'asc'
    }
  })

  res.json({
    success: true,
    data: {
      usuarios: usuariosPendentes,
      total: usuariosPendentes.length
    }
  })
}))

// GET /api/aprovacoes/historico - Histórico de aprovações
router.get('/historico', authorize('ADMINISTRADOR', 'CONTROLADOR'), catchAsync(async (req, res) => {
  const { page = 1, limit = 20 } = req.query
  const skip = (page - 1) * limit

  const [usuarios, total] = await Promise.all([
    prisma.usuario.findMany({
      where: {
        OR: [
          { aprovado: true },
          { motivoRejeicao: { not: null } }
        ]
      },
      select: {
        id: true,
        nome: true,
        email: true,
        perfil: true,
        setor: true,
        aprovado: true,
        dataAprovacao: true,
        aprovadoPor: {
          select: {
            nome: true,
            email: true
          }
        },
        motivoRejeicao: true,
        createdAt: true
      },
      orderBy: {
        dataAprovacao: 'desc'
      },
      skip: parseInt(skip),
      take: parseInt(limit)
    }),
    prisma.usuario.count({
      where: {
        OR: [
          { aprovado: true },
          { motivoRejeicao: { not: null } }
        ]
      }
    })
  ])

  res.json({
    success: true,
    data: {
      usuarios,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        totalPages: Math.ceil(total / limit)
      }
    }
  })
}))

// POST /api/aprovacoes/:id/aprovar - Aprovar usuário
router.post('/:id/aprovar', authorize('ADMINISTRADOR', 'CONTROLADOR'), [
  param('id').isUUID().withMessage('ID deve ser um UUID válido')
], catchAsync(async (req, res) => {
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    throw createValidationError('ID de usuário inválido')
  }

  const { id } = req.params

  // Verificar se o usuário existe e está pendente
  const usuario = await prisma.usuario.findUnique({
    where: { id },
    select: {
      id: true,
      nome: true,
      email: true,
      aprovado: true,
      ativo: true
    }
  })

  if (!usuario) {
    throw createNotFoundError('Usuário')
  }

  if (!usuario.ativo) {
    throw createValidationError('Usuário está inativo')
  }

  if (usuario.aprovado) {
    throw createValidationError('Usuário já foi aprovado')
  }

  // Aprovar usuário
  const usuarioAprovado = await prisma.usuario.update({
    where: { id },
    data: {
      aprovado: true,
      dataAprovacao: new Date(),
      aprovadoPorId: req.user.id,
      motivoRejeicao: null // Limpar motivo de rejeição anterior, se houver
    },
    select: {
      id: true,
      nome: true,
      email: true,
      aprovado: true,
      dataAprovacao: true,
      aprovadoPor: {
        select: {
          nome: true,
          email: true
        }
      }
    }
  })

  // Log de auditoria
  logAudit(
    req.user.id,
    'APPROVE',
    'usuarios',
    id,
    { aprovado: false },
    { aprovado: true, aprovadoPorId: req.user.id },
    req.ip,
    req.get('User-Agent')
  )

  logger.info(`Usuário ${usuario.email} aprovado por ${req.user.email}`)

  res.json({
    success: true,
    message: 'Usuário aprovado com sucesso',
    data: { usuario: usuarioAprovado }
  })
}))

// POST /api/aprovacoes/:id/rejeitar - Rejeitar usuário
router.post('/:id/rejeitar', authorize('ADMINISTRADOR', 'CONTROLADOR'), [
  param('id').isUUID().withMessage('ID deve ser um UUID válido'),
  body('motivo').notEmpty().withMessage('Motivo da rejeição é obrigatório')
], catchAsync(async (req, res) => {
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    throw createValidationError('Dados inválidos para rejeição')
  }

  const { id } = req.params
  const { motivo } = req.body

  // Verificar se o usuário existe e está pendente
  const usuario = await prisma.usuario.findUnique({
    where: { id },
    select: {
      id: true,
      nome: true,
      email: true,
      aprovado: true,
      ativo: true
    }
  })

  if (!usuario) {
    throw createNotFoundError('Usuário')
  }

  if (!usuario.ativo) {
    throw createValidationError('Usuário está inativo')
  }

  if (usuario.aprovado) {
    throw createValidationError('Usuário já foi aprovado')
  }

  // Rejeitar usuário
  const usuarioRejeitado = await prisma.usuario.update({
    where: { id },
    data: {
      motivoRejeicao: motivo,
      aprovado: false // Garantir que permanece não aprovado
    },
    select: {
      id: true,
      nome: true,
      email: true,
      motivoRejeicao: true
    }
  })

  // Log de auditoria
  logAudit(
    req.user.id,
    'REJECT',
    'usuarios',
    id,
    null,
    { motivoRejeicao: motivo },
    req.ip,
    req.get('User-Agent')
  )

  logger.info(`Usuário ${usuario.email} rejeitado por ${req.user.email}. Motivo: ${motivo}`)

  res.json({
    success: true,
    message: 'Usuário rejeitado com sucesso',
    data: { usuario: usuarioRejeitado }
  })
}))

// POST /api/aprovacoes/:id/revogar - Revogar aprovação de usuário
router.post('/:id/revogar', authorize('ADMINISTRADOR', 'CONTROLADOR'), [
  param('id').isUUID().withMessage('ID deve ser um UUID válido'),
  body('motivo').notEmpty().withMessage('Motivo da revogação é obrigatório')
], catchAsync(async (req, res) => {
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    throw createValidationError('Dados inválidos para revogação')
  }

  const { id } = req.params
  const { motivo } = req.body

  // Verificar se o usuário existe e está aprovado
  const usuario = await prisma.usuario.findUnique({
    where: { id },
    select: {
      id: true,
      nome: true,
      email: true,
      aprovado: true,
      ativo: true
    }
  })

  if (!usuario) {
    throw createNotFoundError('Usuário')
  }

  if (!usuario.ativo) {
    throw createValidationError('Usuário está inativo')
  }

  if (!usuario.aprovado) {
    throw createValidationError('Usuário não está aprovado')
  }

  // Revogar aprovação
  const usuarioRevogado = await prisma.usuario.update({
    where: { id },
    data: {
      aprovado: false,
      dataAprovacao: null,
      aprovadoPorId: null,
      motivoRejeicao: motivo
    },
    select: {
      id: true,
      nome: true,
      email: true,
      aprovado: true,
      motivoRejeicao: true
    }
  })

  // Log de auditoria
  logAudit(
    req.user.id,
    'REVOKE',
    'usuarios',
    id,
    { aprovado: true },
    { aprovado: false, motivoRejeicao: motivo },
    req.ip,
    req.get('User-Agent')
  )

  logger.info(`Aprovação do usuário ${usuario.email} revogada por ${req.user.email}. Motivo: ${motivo}`)

  res.json({
    success: true,
    message: 'Aprovação revogada com sucesso',
    data: { usuario: usuarioRevogado }
  })
}))

module.exports = router