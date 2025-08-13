const express = require('express')
const { body, query, param, validationResult } = require('express-validator')
const { prisma } = require('../config/database')
const { logger, logAudit } = require('../config/logger')
const { catchAsync, createValidationError, createNotFoundError } = require('../middleware/errorHandler')
const { authorize, authorizeModule } = require('../middleware/auth')

const router = express.Router()

// Função para gerar próximo número de convênio (NUMERAÇÃO AUTOMÁTICA)
const getNextNumero = async (ano) => {
  const ultimoConvenio = await prisma.convenio.findFirst({
    where: { ano },
    orderBy: { numero: 'desc' }
  })
  
  return ultimoConvenio ? ultimoConvenio.numero + 1 : 1
}

// Validações para criação de convênio
const createConvenioValidation = [
  body('convenente')
    .notEmpty()
    .withMessage('Convenente é obrigatório')
    .isLength({ min: 3, max: 200 })
    .withMessage('Convenente deve ter entre 3 e 200 caracteres'),
  body('cnpjCpf')
    .notEmpty()
    .withMessage('CNPJ/CPF é obrigatório')
    .matches(/^\d{11}$|^\d{14}$/)
    .withMessage('CNPJ/CPF deve ter 11 ou 14 dígitos'),
  body('objeto')
    .notEmpty()
    .withMessage('Objeto é obrigatório')
    .isLength({ min: 10, max: 1000 })
    .withMessage('Objeto deve ter entre 10 e 1000 caracteres'),
  body('valorTotal')
    .isFloat({ min: 0.01 })
    .withMessage('Valor total deve ser maior que zero'),
  body('valorContrapartida')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Valor de contrapartida deve ser positivo'),
  body('dataInicio')
    .isISO8601()
    .withMessage('Data de início deve ser válida'),
  body('dataFim')
    .isISO8601()
    .withMessage('Data de fim deve ser válida'),
  body('tipo')
    .isIn(['REPASSE', 'COOPERACAO', 'PATROCINIO'])
    .withMessage('Tipo de convênio inválido'),
  body('responsavelId')
    .isUUID()
    .withMessage('ID do responsável deve ser válido')
]

// Validações para atualização de convênio
const updateConvenioValidation = [
  body('convenente')
    .optional()
    .isLength({ min: 3, max: 200 })
    .withMessage('Convenente deve ter entre 3 e 200 caracteres'),
  body('objeto')
    .optional()
    .isLength({ min: 10, max: 1000 })
    .withMessage('Objeto deve ter entre 10 e 1000 caracteres'),
  body('valorTotal')
    .optional()
    .isFloat({ min: 0.01 })
    .withMessage('Valor total deve ser maior que zero'),
  body('valorContrapartida')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Valor de contrapartida deve ser positivo'),
  body('dataFim')
    .optional()
    .isISO8601()
    .withMessage('Data de fim deve ser válida'),
  body('status')
    .optional()
    .isIn(['ATIVO', 'SUSPENSO', 'RESCINDIDO', 'FINALIZADO'])
    .withMessage('Status inválido'),
  body('responsavelId')
    .optional()
    .isUUID()
    .withMessage('ID do responsável deve ser válido')
]

// Validações para prestação de contas
const createPrestacaoValidation = [
  body('periodo')
    .notEmpty()
    .withMessage('Período é obrigatório'),
  body('valorExecutado')
    .isFloat({ min: 0 })
    .withMessage('Valor executado deve ser positivo'),
  body('dataVencimento')
    .isISO8601()
    .withMessage('Data de vencimento deve ser válida'),
  body('observacoes')
    .optional()
    .isLength({ max: 1000 })
    .withMessage('Observações devem ter no máximo 1000 caracteres')
]

// GET /api/convenios - Listar convênios
router.get('/', authorizeModule('convenios', 'read'), [
  query('page').optional().isInt({ min: 1 }).withMessage('Página deve ser um número positivo'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limite deve ser entre 1 e 100'),
  query('numero').optional().isInt(),
  query('ano').optional().isInt(),
  query('tipo').optional().isIn(['REPASSE', 'COOPERACAO', 'PATROCINIO']),
  query('status').optional().isIn(['ATIVO', 'SUSPENSO', 'RESCINDIDO', 'FINALIZADO']),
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
    tipo,
    status,
    responsavelId,
    search
  } = req.query

  const skip = (parseInt(page) - 1) * parseInt(limit)
  const take = parseInt(limit)

  // Construir filtros
  const where = {}
  
  if (numero) where.numero = parseInt(numero)
  if (ano) where.ano = parseInt(ano)
  if (tipo) where.tipo = tipo
  if (status) where.status = status
  if (responsavelId) where.responsavelId = responsavelId
  
  // Busca geral
  if (search) {
    where.OR = [
      { convenente: { contains: search, mode: 'insensitive' } },
      { objeto: { contains: search, mode: 'insensitive' } },
      { cnpjCpf: { contains: search, mode: 'insensitive' } }
    ]
  }

  // Buscar convênios
  const [convenios, total] = await Promise.all([
    prisma.convenio.findMany({
      where,
      skip,
      take,
      include: {
        responsavel: {
          select: { id: true, nome: true, email: true, setor: true }
        },
        prestacoes: {
          select: { id: true, periodo: true, status: true, dataVencimento: true, valorExecutado: true }
        },
        _count: {
          select: { anexos: true, prestacoes: true }
        }
      },
      orderBy: [
        { ano: 'desc' },
        { numero: 'desc' }
      ]
    }),
    prisma.convenio.count({ where })
  ])

  const totalPages = Math.ceil(total / take)

  res.json({
    success: true,
    data: {
      convenios,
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

// GET /api/convenios/:id - Buscar convênio por ID
router.get('/:id', authorizeModule('convenios', 'read'), [
  param('id').isUUID().withMessage('ID deve ser um UUID válido')
], catchAsync(async (req, res) => {
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    throw createValidationError('ID inválido')
  }

  const convenio = await prisma.convenio.findUnique({
    where: { id: req.params.id },
    include: {
      responsavel: {
        select: { id: true, nome: true, email: true, setor: true }
      },
      prestacoes: {
        orderBy: { dataVencimento: 'desc' }
      },
      anexos: {
        include: {
          criador: {
            select: { id: true, nome: true }
          }
        },
        orderBy: { createdAt: 'desc' }
      }
    }
  })

  if (!convenio) {
    throw createNotFoundError('Convênio')
  }

  // Calcular totais
  const totalExecutado = convenio.prestacoes.reduce((sum, prest) => sum + prest.valorExecutado, 0)
  const saldoConvenio = convenio.valorTotal - totalExecutado
  const prestacoesPendentes = convenio.prestacoes.filter(p => p.status === 'PENDENTE').length

  res.json({
    success: true,
    data: {
      convenio: {
        ...convenio,
        totalExecutado,
        saldoConvenio,
        prestacoesPendentes
      }
    }
  })
}))

// POST /api/convenios - Criar novo convênio
router.post('/', authorizeModule('convenios', 'create'), createConvenioValidation, catchAsync(async (req, res) => {
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    throw createValidationError('Dados inválidos para criação do convênio')
  }

  const {
    convenente,
    cnpjCpf,
    objeto,
    valorTotal,
    valorContrapartida = 0,
    dataInicio,
    dataFim,
    tipo,
    responsavelId,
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

  // Verificar datas
  const inicio = new Date(dataInicio)
  const fim = new Date(dataFim)
  
  if (fim <= inicio) {
    throw createValidationError('Data de fim deve ser posterior à data de início')
  }

  const anoAtual = new Date().getFullYear()

  // Gerar próximo número (NUMERAÇÃO AUTOMÁTICA)
  const proximoNumero = await getNextNumero(anoAtual)

  // Criar convênio
  const convenio = await prisma.convenio.create({
    data: {
      numero: proximoNumero,
      ano: anoAtual,
      convenente,
      cnpjCpf,
      objeto,
      valorTotal,
      valorContrapartida,
      dataInicio: inicio,
      dataFim: fim,
      tipo,
      responsavelId,
      observacoes,
      status: 'ATIVO'
    },
    include: {
      responsavel: {
        select: { id: true, nome: true, email: true, setor: true }
      }
    }
  })

  // Log de auditoria
  logAudit(
    req.user.id,
    'CREATE',
    'convenios',
    convenio.id,
    null,
    convenio,
    req.ip,
    req.get('User-Agent')
  )

  logger.info(`Convênio ${proximoNumero}/${anoAtual} criado por ${req.user.email} - ${convenente}`)

  res.status(201).json({
    success: true,
    message: 'Convênio criado com sucesso',
    data: { convenio }
  })
}))

// PUT /api/convenios/:id - Atualizar convênio
router.put('/:id', authorizeModule('convenios', 'update'), [
  param('id').isUUID().withMessage('ID deve ser um UUID válido'),
  ...updateConvenioValidation
], catchAsync(async (req, res) => {
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    throw createValidationError('Dados inválidos para atualização do convênio')
  }

  const { id } = req.params
  const updateData = req.body

  // Buscar convênio atual
  const convenioAtual = await prisma.convenio.findUnique({
    where: { id }
  })

  if (!convenioAtual) {
    throw createNotFoundError('Convênio')
  }

  // Verificar se convênio pode ser editado
  if (convenioAtual.status === 'RESCINDIDO' || convenioAtual.status === 'FINALIZADO') {
    throw createValidationError('Não é possível editar convênio rescindido ou finalizado')
  }

  // Verificar responsável se fornecido
  if (updateData.responsavelId) {
    const responsavel = await prisma.usuario.findUnique({
      where: { id: updateData.responsavelId },
      select: { id: true, ativo: true }
    })

    if (!responsavel || !responsavel.ativo) {
      throw createValidationError('Responsável não encontrado ou inativo')
    }
  }

  // Verificar datas se fornecidas
  if (updateData.dataFim) {
    const novaDataFim = new Date(updateData.dataFim)
    if (novaDataFim <= convenioAtual.dataInicio) {
      throw createValidationError('Data de fim deve ser posterior à data de início')
    }
    updateData.dataFim = novaDataFim
  }

  // Atualizar convênio
  const convenioAtualizado = await prisma.convenio.update({
    where: { id },
    data: updateData,
    include: {
      responsavel: {
        select: { id: true, nome: true, email: true, setor: true }
      }
    }
  })

  // Log de auditoria
  logAudit(
    req.user.id,
    'UPDATE',
    'convenios',
    id,
    convenioAtual,
    convenioAtualizado,
    req.ip,
    req.get('User-Agent')
  )

  logger.info(`Convênio ${convenioAtual.numero}/${convenioAtual.ano} atualizado por ${req.user.email}`)

  res.json({
    success: true,
    message: 'Convênio atualizado com sucesso',
    data: { convenio: convenioAtualizado }
  })
}))

// POST /api/convenios/:id/prestacoes - Criar prestação de contas
router.post('/:id/prestacoes', authorizeModule('convenios', 'update'), [
  param('id').isUUID().withMessage('ID deve ser um UUID válido'),
  ...createPrestacaoValidation
], catchAsync(async (req, res) => {
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    throw createValidationError('Dados inválidos para criação da prestação de contas')
  }

  const { id } = req.params
  const { periodo, valorExecutado, dataVencimento, observacoes } = req.body

  // Buscar convênio
  const convenio = await prisma.convenio.findUnique({
    where: { id },
    include: {
      prestacoes: true
    }
  })

  if (!convenio) {
    throw createNotFoundError('Convênio')
  }

  // Verificar se convênio está ativo
  if (convenio.status !== 'ATIVO') {
    throw createValidationError('Só é possível criar prestações para convênios ativos')
  }

  // Verificar se não ultrapassa o valor do convênio
  const totalExecutado = convenio.prestacoes.reduce((sum, prest) => sum + prest.valorExecutado, 0)
  if (totalExecutado + valorExecutado > convenio.valorTotal) {
    throw createValidationError('Valor executado ultrapassa o saldo disponível do convênio')
  }

  // Verificar duplicidade de período
  const prestacaoExistente = convenio.prestacoes.find(p => p.periodo === periodo)
  if (prestacaoExistente) {
    throw createValidationError('Já existe uma prestação de contas para este período')
  }

  // Criar prestação de contas
  const prestacao = await prisma.prestacaoContas.create({
    data: {
      convenioId: id,
      periodo,
      valorExecutado,
      dataVencimento: new Date(dataVencimento),
      observacoes,
      status: 'PENDENTE'
    }
  })

  // Log de auditoria
  logAudit(
    req.user.id,
    'CREATE',
    'prestacoes',
    prestacao.id,
    null,
    prestacao,
    req.ip,
    req.get('User-Agent')
  )

  logger.info(`Prestação de contas ${periodo} criada por ${req.user.email} para convênio ${convenio.numero}/${convenio.ano}`)

  res.status(201).json({
    success: true,
    message: 'Prestação de contas criada com sucesso',
    data: { prestacao }
  })
}))

// GET /api/convenios/:id/prestacoes - Listar prestações do convênio
router.get('/:id/prestacoes', authorizeModule('convenios', 'read'), [
  param('id').isUUID().withMessage('ID deve ser um UUID válido')
], catchAsync(async (req, res) => {
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    throw createValidationError('ID inválido')
  }

  const { id } = req.params

  // Verificar se convênio existe
  const convenio = await prisma.convenio.findUnique({
    where: { id },
    select: { id: true, numero: true, ano: true, valorTotal: true }
  })

  if (!convenio) {
    throw createNotFoundError('Convênio')
  }

  // Buscar prestações
  const prestacoes = await prisma.prestacaoContas.findMany({
    where: { convenioId: id },
    orderBy: { dataVencimento: 'desc' }
  })

  // Calcular totais
  const totalExecutado = prestacoes.reduce((sum, prest) => sum + prest.valorExecutado, 0)
  const saldoConvenio = convenio.valorTotal - totalExecutado

  res.json({
    success: true,
    data: {
      convenio: {
        id: convenio.id,
        numero: convenio.numero,
        ano: convenio.ano,
        valorTotal: convenio.valorTotal,
        totalExecutado,
        saldoConvenio
      },
      prestacoes
    }
  })
}))

// PUT /api/convenios/prestacoes/:prestacaoId/status - Alterar status da prestação
router.put('/prestacoes/:prestacaoId/status', authorizeModule('convenios', 'update'), [
  param('prestacaoId').isUUID().withMessage('ID deve ser um UUID válido'),
  body('status').isIn(['PENDENTE', 'APROVADA', 'REJEITADA']).withMessage('Status inválido'),
  body('observacoes').optional().isLength({ max: 500 }).withMessage('Observações devem ter no máximo 500 caracteres')
], catchAsync(async (req, res) => {
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    throw createValidationError('Dados inválidos')
  }

  const { prestacaoId } = req.params
  const { status, observacoes } = req.body

  // Buscar prestação
  const prestacao = await prisma.prestacaoContas.findUnique({
    where: { id: prestacaoId },
    include: {
      convenio: {
        select: { numero: true, ano: true }
      }
    }
  })

  if (!prestacao) {
    throw createNotFoundError('Prestação de contas')
  }

  // Verificar se mudança é válida
  if (prestacao.status === status) {
    throw createValidationError('Prestação já possui este status')
  }

  // Atualizar status
  const prestacaoAtualizada = await prisma.prestacaoContas.update({
    where: { id: prestacaoId },
    data: {
      status,
      observacoes: observacoes || prestacao.observacoes,
      dataAnalise: new Date()
    }
  })

  // Log de auditoria
  logAudit(
    req.user.id,
    'UPDATE',
    'prestacoes',
    prestacaoId,
    { status: prestacao.status },
    { status },
    req.ip,
    req.get('User-Agent')
  )

  logger.info(`Status da prestação ${prestacao.periodo} alterado para ${status} por ${req.user.email}`)

  res.json({
    success: true,
    message: 'Status da prestação alterado com sucesso',
    data: { prestacao: prestacaoAtualizada }
  })
}))

// PUT /api/convenios/:id/status - Alterar status do convênio
router.put('/:id/status', authorizeModule('convenios', 'update'), [
  param('id').isUUID().withMessage('ID deve ser um UUID válido'),
  body('status').isIn(['ATIVO', 'SUSPENSO', 'RESCINDIDO', 'FINALIZADO']).withMessage('Status inválido'),
  body('motivoAlteracao').optional().isLength({ max: 500 }).withMessage('Motivo deve ter no máximo 500 caracteres')
], catchAsync(async (req, res) => {
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    throw createValidationError('Dados inválidos')
  }

  const { id } = req.params
  const { status, motivoAlteracao } = req.body

  // Buscar convênio
  const convenio = await prisma.convenio.findUnique({
    where: { id }
  })

  if (!convenio) {
    throw createNotFoundError('Convênio')
  }

  // Verificar se mudança é válida
  if (convenio.status === status) {
    throw createValidationError('Convênio já possui este status')
  }

  if (convenio.status === 'FINALIZADO' || convenio.status === 'RESCINDIDO') {
    throw createValidationError('Não é possível alterar status de convênio finalizado ou rescindido')
  }

  // Atualizar status
  const convenioAtualizado = await prisma.convenio.update({
    where: { id },
    data: { status }
  })

  // Log de auditoria
  logAudit(
    req.user.id,
    'UPDATE',
    'convenios',
    id,
    { status: convenio.status },
    { status },
    req.ip,
    req.get('User-Agent')
  )

  logger.info(`Status do convênio ${convenio.numero}/${convenio.ano} alterado para ${status} por ${req.user.email}`)

  res.json({
    success: true,
    message: 'Status do convênio alterado com sucesso',
    data: { convenio: convenioAtualizado }
  })
}))

// GET /api/convenios/stats/dashboard - Estatísticas de convênios
router.get('/stats/dashboard', authorizeModule('convenios', 'read'), catchAsync(async (req, res) => {
  const anoAtual = new Date().getFullYear()
  
  const [totalAno, porStatus, porTipo, prestacoesPendentes, valorTotal] = await Promise.all([
    // Total no ano
    prisma.convenio.count({
      where: { ano: anoAtual }
    }),
    
    // Por status
    prisma.convenio.groupBy({
      by: ['status'],
      where: { ano: anoAtual },
      _count: { id: true }
    }),
    
    // Por tipo
    prisma.convenio.groupBy({
      by: ['tipo'],
      where: { ano: anoAtual },
      _count: { id: true }
    }),
    
    // Prestações pendentes
    prisma.prestacaoContas.count({
      where: {
        status: 'PENDENTE',
        convenio: {
          ano: anoAtual
        }
      }
    }),
    
    // Valor total
    prisma.convenio.aggregate({
      where: { ano: anoAtual },
      _sum: { valorTotal: true }
    })
  ])

  res.json({
    success: true,
    data: {
      totalAno,
      porStatus: porStatus.map(item => ({
        status: item.status,
        total: item._count.id
      })),
      porTipo: porTipo.map(item => ({
        tipo: item.tipo,
        total: item._count.id
      })),
      prestacoesPendentes,
      valorTotal: valorTotal._sum.valorTotal || 0
    }
  })
}))

module.exports = router