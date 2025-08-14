const express = require('express')
const { body, query, param, validationResult } = require('express-validator')
const { prisma } = require('../config/database')
const { logger, logAudit } = require('../config/logger')
const { catchAsync, createValidationError, createNotFoundError } = require('../middleware/errorHandler')
const { authorize, authorizeModule } = require('../middleware/auth')

const router = express.Router()

// Validações para criação de processo
const createProcessoValidation = [
  body('numero')
    .notEmpty()
    .withMessage('Número do processo é obrigatório')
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

// Validações para atualização de processo
const updateProcessoValidation = [
  body('objeto')
    .optional()
    .isLength({ min: 10, max: 1000 })
    .withMessage('Objeto deve ter entre 10 e 1000 caracteres'),
  body('setor')
    .optional()
    .notEmpty()
    .withMessage('Setor não pode estar vazio'),
  body('responsavelId')
    .optional()
    .isUUID()
    .withMessage('ID do responsável deve ser válido'),
  body('dataLimite')
    .optional()
    .isISO8601()
    .withMessage('Data limite deve ser válida'),
  body('status')
    .optional()
    .isIn(['ABERTO', 'EM_ANALISE', 'PARECER_EMITIDO', 'FINALIZADO', 'ARQUIVADO'])
    .withMessage('Status inválido')
]

// GET /api/processos - Listar processos
router.get('/', authorizeModule('processos', 'read'), [
  query('page').optional().isInt({ min: 1 }).withMessage('Página deve ser um número positivo'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limite deve ser entre 1 e 100'),
  query('numero').optional().isString(),
  query('ano').optional().isInt(),
  query('status').optional().isIn(['ABERTO', 'EM_ANALISE', 'PARECER_EMITIDO', 'FINALIZADO', 'ARQUIVADO']),
  query('setor').optional().isString(),
  query('responsavelId').optional().isUUID()
], catchAsync(async (req, res) => {
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    throw createValidationError('Parâmetros de consulta inválidos')
  }

  const {
    page = 1,
    limit = 20,
    numero,
    ano,
    status,
    setor,
    responsavelId,
    search
  } = req.query

  const skip = (parseInt(page) - 1) * parseInt(limit)
  const take = parseInt(limit)

  // Construir filtros
  const where = {}
  
  if (numero) where.numero = { contains: numero }
  if (ano) where.ano = parseInt(ano)
  if (status) where.status = status
  if (setor) where.setor = { contains: setor }
  if (responsavelId) where.responsavelId = responsavelId
  
  // Busca geral
  if (search) {
    where.OR = [
      { numero: { contains: search } },
      { objeto: { contains: search } },
      { setor: { contains: search } },
      { observacoes: { contains: search } }
    ]
  }

  // Buscar processos
  const [processos, total] = await Promise.all([
    prisma.processo.findMany({
      where,
      skip,
      take,
      include: {
        responsavel: {
          select: { id: true, nome: true, email: true, setor: true }
        }
      },
      orderBy: [
        { ano: 'desc' },
        { numero: 'desc' }
      ]
    }),
    prisma.processo.count({ where })
  ])

  const totalPages = Math.ceil(total / take)

  res.json({
    success: true,
    data: {
      processos,
      pagination: {
        page: parseInt(page),
        limit: take,
        total,
        totalPages,
        hasNext: parseInt(page) < totalPages,
        hasPrev: parseInt(page) > 1
      }
    }
  })
}))

// GET /api/processos/:id - Buscar processo por ID
router.get('/:id', authorizeModule('processos', 'read'), [
  param('id').isUUID().withMessage('ID deve ser um UUID válido')
], catchAsync(async (req, res) => {
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    throw createValidationError('ID inválido')
  }

  const processo = await prisma.processo.findUnique({
    where: { id: req.params.id },
    include: {
      responsavel: {
        select: { id: true, nome: true, email: true, setor: true }
      }
    }
  })

  if (!processo) {
    throw createNotFoundError('Processo')
  }

  res.json({
    success: true,
    data: { processo }
  })
}))

// POST /api/processos - Criar novo processo
router.post('/', authorizeModule('processos', 'create'), createProcessoValidation, catchAsync(async (req, res) => {
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    throw createValidationError('Dados inválidos para criação do processo')
  }

  const {
    numero,
    ano,
    objeto,
    setor,
    responsavelId,
    dataAbertura,
    dataLimite,
    status = 'ABERTO',
    observacoes
  } = req.body

  // Verificar se o responsável existe
  const responsavel = await prisma.usuario.findUnique({
    where: { id: responsavelId },
    select: { id: true, ativo: true }
  })

  if (!responsavel || !responsavel.ativo) {
    throw createValidationError('Responsável não encontrado ou inativo')
  }

  // Verificar duplicidade de número (NUMERAÇÃO MANUAL)
  const existingProcesso = await prisma.processo.findUnique({
    where: {
      numero: numero
    }
  })

  if (existingProcesso) {
    throw createValidationError(`Já existe um processo com número ${numero}/${ano}`)
  }

  // Criar processo
  const processo = await prisma.processo.create({
    data: {
      numero,
      ano,
      objeto,
      setor,
      responsavelId,
      dataAbertura: new Date(dataAbertura),
      dataLimite: dataLimite ? new Date(dataLimite) : null,
      status,
      observacoes
    },
    include: {
      responsavel: {
        select: { id: true, nome: true, email: true, setor: true }
      }
    }
  })

  // Histórico será implementado futuramente

  // Log de auditoria
  logAudit(
    req.user.id,
    'CREATE',
    'processos',
    processo.id,
    null,
    processo,
    req.ip,
    req.get('User-Agent')
  )

  logger.info(`Processo ${numero}/${ano} criado por ${req.user.email}`)

  res.status(201).json({
    success: true,
    message: 'Processo criado com sucesso',
    data: { processo }
  })
}))

// PUT /api/processos/:id - Atualizar processo
router.put('/:id', authorizeModule('processos', 'update'), [
  param('id').isUUID().withMessage('ID deve ser um UUID válido'),
  ...updateProcessoValidation
], catchAsync(async (req, res) => {
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    throw createValidationError('Dados inválidos para atualização do processo')
  }

  const { id } = req.params
  const updateData = req.body

  // Buscar processo atual
  const processoAtual = await prisma.processo.findUnique({
    where: { id }
  })

  if (!processoAtual) {
    throw createNotFoundError('Processo')
  }

  // Verificar se o responsável existe (se fornecido)
  if (updateData.responsavelId) {
    const responsavel = await prisma.usuario.findUnique({
      where: { id: updateData.responsavelId },
      select: { id: true, ativo: true }
    })

    if (!responsavel || !responsavel.ativo) {
      throw createValidationError('Responsável não encontrado ou inativo')
    }
  }

  // Preparar dados para atualização
  const dadosAtualizacao = { ...updateData }
  if (dadosAtualizacao.dataLimite) {
    dadosAtualizacao.dataLimite = new Date(dadosAtualizacao.dataLimite)
  }

  // Atualizar processo
  const processoAtualizado = await prisma.processo.update({
    where: { id },
    data: dadosAtualizacao,
    include: {
      responsavel: {
        select: { id: true, nome: true, email: true, setor: true }
      }
    }
  })

  // Histórico será implementado futuramente

  // Log de auditoria
  logAudit(
    req.user.id,
    'UPDATE',
    'processos',
    id,
    processoAtual,
    processoAtualizado,
    req.ip,
    req.get('User-Agent')
  )

  logger.info(`Processo ${processoAtual.numero}/${processoAtual.ano} atualizado por ${req.user.email}`)

  res.json({
    success: true,
    message: 'Processo atualizado com sucesso',
    data: { processo: processoAtualizado }
  })
}))

// DELETE /api/processos/:id - Excluir processo
router.delete('/:id', authorize('ADMINISTRADOR'), [
  param('id').isUUID().withMessage('ID deve ser um UUID válido')
], catchAsync(async (req, res) => {
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    throw createValidationError('ID inválido')
  }

  const { id } = req.params

  // Buscar processo
  const processo = await prisma.processo.findUnique({
    where: { id },
    include: {
      pareceres: true,
      contratos: true,
      anexos: true
    }
  })

  if (!processo) {
    throw createNotFoundError('Processo')
  }

  // Verificar se há dependências
  if (processo.pareceres.length > 0 || processo.contratos.length > 0) {
    throw createValidationError('Não é possível excluir processo com pareceres ou contratos vinculados')
  }

  // Excluir processo (cascade irá remover histórico e anexos)
  await prisma.processo.delete({
    where: { id }
  })

  // Log de auditoria
  logAudit(
    req.user.id,
    'DELETE',
    'processos',
    id,
    processo,
    null,
    req.ip,
    req.get('User-Agent')
  )

  logger.info(`Processo ${processo.numero}/${processo.ano} excluído por ${req.user.email}`)

  res.json({
    success: true,
    message: 'Processo excluído com sucesso'
  })
}))

// GET /api/processos/:id/historico - Buscar histórico do processo
router.get('/:id/historico', authorizeModule('processos', 'read'), [
  param('id').isUUID().withMessage('ID deve ser um UUID válido'),
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 })
], catchAsync(async (req, res) => {
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    throw createValidationError('Parâmetros inválidos')
  }

  const { id } = req.params
  const { page = 1, limit = 20 } = req.query

  const skip = (parseInt(page) - 1) * parseInt(limit)
  const take = parseInt(limit)

  // Verificar se processo existe
  const processo = await prisma.processo.findUnique({
    where: { id },
    select: { id: true, numero: true, ano: true }
  })

  if (!processo) {
    throw createNotFoundError('Processo')
  }

  // Histórico será implementado futuramente
  const historico = []
  const total = 0

  const totalPages = Math.ceil(total / take)

  res.json({
    success: true,
    data: {
      processo: {
        id: processo.id,
        numero: processo.numero,
        ano: processo.ano
      },
      historico,
      pagination: {
        page: parseInt(page),
        limit: take,
        total,
        totalPages,
        hasNext: parseInt(page) < totalPages,
        hasPrev: parseInt(page) > 1
      }
    }
  })
}))

// POST /api/processos/:id/encaminhar - Encaminhar processo
router.post('/:id/encaminhar', authorizeModule('processos', 'update'), [
  param('id').isUUID().withMessage('ID deve ser um UUID válido'),
  body('novoResponsavelId').isUUID().withMessage('ID do novo responsável deve ser válido'),
  body('observacao').optional().isLength({ max: 500 }).withMessage('Observação deve ter no máximo 500 caracteres')
], catchAsync(async (req, res) => {
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    throw createValidationError('Dados inválidos para encaminhamento')
  }

  const { id } = req.params
  const { novoResponsavelId, observacao } = req.body

  // Verificar se processo existe
  const processo = await prisma.processo.findUnique({
    where: { id },
    include: {
      responsavel: {
        select: { nome: true, email: true }
      }
    }
  })

  if (!processo) {
    throw createNotFoundError('Processo')
  }

  // Verificar se o novo responsável existe
  const novoResponsavel = await prisma.usuario.findUnique({
    where: { id: novoResponsavelId },
    select: { id: true, nome: true, email: true, ativo: true }
  })

  if (!novoResponsavel || !novoResponsavel.ativo) {
    throw createValidationError('Novo responsável não encontrado ou inativo')
  }

  // Atualizar responsável
  const processoAtualizado = await prisma.processo.update({
    where: { id },
    data: { responsavelId: novoResponsavelId },
    include: {
      responsavel: {
        select: { id: true, nome: true, email: true }
      }
    }
  })

  // Histórico será implementado futuramente

  // Log de auditoria
  logAudit(
    req.user.id,
    'UPDATE',
    'processos',
    id,
    { responsavelId: processo.responsavelId },
    { responsavelId: novoResponsavelId },
    req.ip,
    req.get('User-Agent')
  )

  logger.info(`Processo ${processo.numero}/${processo.ano} encaminhado para ${novoResponsavel.email} por ${req.user.email}`)

  res.json({
    success: true,
    message: 'Processo encaminhado com sucesso',
    data: { processo: processoAtualizado }
  })
}))

module.exports = router