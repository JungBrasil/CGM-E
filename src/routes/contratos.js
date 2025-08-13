const express = require('express')
const { body, query, param, validationResult } = require('express-validator')
const { prisma } = require('../config/database')
const { logger, logAudit } = require('../config/logger')
const { catchAsync, createValidationError, createNotFoundError } = require('../middleware/errorHandler')
const { authorize, authorizeModule } = require('../middleware/auth')

const router = express.Router()

// Função para gerar próximo número de contrato (NUMERAÇÃO AUTOMÁTICA)
const getNextNumero = async (ano) => {
  const ultimoContrato = await prisma.contrato.findFirst({
    where: { ano },
    orderBy: { numero: 'desc' }
  })
  
  return ultimoContrato ? ultimoContrato.numero + 1 : 1
}

// Validações para criação de contrato
const createContratoValidation = [
  body('processoId')
    .isUUID()
    .withMessage('ID do processo deve ser válido'),
  body('fornecedor')
    .notEmpty()
    .withMessage('Fornecedor é obrigatório')
    .isLength({ min: 3, max: 200 })
    .withMessage('Fornecedor deve ter entre 3 e 200 caracteres'),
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
  body('valor')
    .isFloat({ min: 0.01 })
    .withMessage('Valor deve ser maior que zero'),
  body('dataInicio')
    .isISO8601()
    .withMessage('Data de início deve ser válida'),
  body('dataFim')
    .isISO8601()
    .withMessage('Data de fim deve ser válida'),
  body('tipo')
    .isIn(['SERVICO', 'FORNECIMENTO', 'OBRA', 'CONCESSAO'])
    .withMessage('Tipo de contrato inválido'),
  body('modalidade')
    .isIn(['PREGAO', 'CONCORRENCIA', 'TOMADA_PRECOS', 'CONVITE', 'DISPENSA', 'INEXIGIBILIDADE'])
    .withMessage('Modalidade inválida')
]

// Validações para atualização de contrato
const updateContratoValidation = [
  body('fornecedor')
    .optional()
    .isLength({ min: 3, max: 200 })
    .withMessage('Fornecedor deve ter entre 3 e 200 caracteres'),
  body('objeto')
    .optional()
    .isLength({ min: 10, max: 1000 })
    .withMessage('Objeto deve ter entre 10 e 1000 caracteres'),
  body('valor')
    .optional()
    .isFloat({ min: 0.01 })
    .withMessage('Valor deve ser maior que zero'),
  body('dataFim')
    .optional()
    .isISO8601()
    .withMessage('Data de fim deve ser válida'),
  body('status')
    .optional()
    .isIn(['ATIVO', 'SUSPENSO', 'RESCINDIDO', 'FINALIZADO'])
    .withMessage('Status inválido')
]

// Validações para empenho
const createEmpenhoValidation = [
  body('numeroEmpenho')
    .notEmpty()
    .withMessage('Número do empenho é obrigatório'),
  body('valor')
    .isFloat({ min: 0.01 })
    .withMessage('Valor deve ser maior que zero'),
  body('dataEmpenho')
    .isISO8601()
    .withMessage('Data do empenho deve ser válida'),
  body('dotacaoOrcamentaria')
    .notEmpty()
    .withMessage('Dotação orçamentária é obrigatória')
]

// GET /api/contratos - Listar contratos
router.get('/', authorizeModule('contratos', 'read'), [
  query('page').optional().isInt({ min: 1 }).withMessage('Página deve ser um número positivo'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limite deve ser entre 1 e 100'),
  query('numero').optional().isInt(),
  query('ano').optional().isInt(),
  query('tipo').optional().isIn(['SERVICO', 'FORNECIMENTO', 'OBRA', 'CONCESSAO']),
  query('status').optional().isIn(['ATIVO', 'SUSPENSO', 'RESCINDIDO', 'FINALIZADO']),
  query('modalidade').optional().isIn(['PREGAO', 'CONCORRENCIA', 'TOMADA_PRECOS', 'CONVITE', 'DISPENSA', 'INEXIGIBILIDADE']),
  query('processoId').optional().isUUID()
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
    modalidade,
    processoId,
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
  if (modalidade) where.modalidade = modalidade
  if (processoId) where.processoId = processoId
  
  // Busca geral
  if (search) {
    where.OR = [
      { fornecedor: { contains: search, mode: 'insensitive' } },
      { objeto: { contains: search, mode: 'insensitive' } },
      { cnpjCpf: { contains: search, mode: 'insensitive' } }
    ]
  }

  // Buscar contratos
  const [contratos, total] = await Promise.all([
    prisma.contrato.findMany({
      where,
      skip,
      take,
      include: {
        processo: {
          select: { id: true, numero: true, ano: true, objeto: true }
        },
        empenhos: {
          select: { id: true, numeroEmpenho: true, valor: true, dataEmpenho: true }
        },
        _count: {
          select: { anexos: true, empenhos: true }
        }
      },
      orderBy: [
        { ano: 'desc' },
        { numero: 'desc' }
      ]
    }),
    prisma.contrato.count({ where })
  ])

  const totalPages = Math.ceil(total / take)

  res.json({
    success: true,
    data: {
      contratos,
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

// GET /api/contratos/:id - Buscar contrato por ID
router.get('/:id', authorizeModule('contratos', 'read'), [
  param('id').isUUID().withMessage('ID deve ser um UUID válido')
], catchAsync(async (req, res) => {
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    throw createValidationError('ID inválido')
  }

  const contrato = await prisma.contrato.findUnique({
    where: { id: req.params.id },
    include: {
      processo: {
        include: {
          responsavel: {
            select: { id: true, nome: true, email: true, setor: true }
          }
        }
      },
      empenhos: {
        orderBy: { dataEmpenho: 'desc' }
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

  if (!contrato) {
    throw createNotFoundError('Contrato')
  }

  // Calcular totais
  const totalEmpenhos = contrato.empenhos.reduce((sum, emp) => sum + emp.valor, 0)
  const saldoContrato = contrato.valor - totalEmpenhos

  res.json({
    success: true,
    data: {
      contrato: {
        ...contrato,
        totalEmpenhos,
        saldoContrato
      }
    }
  })
}))

// POST /api/contratos - Criar novo contrato
router.post('/', authorizeModule('contratos', 'create'), createContratoValidation, catchAsync(async (req, res) => {
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    throw createValidationError('Dados inválidos para criação do contrato')
  }

  const {
    processoId,
    fornecedor,
    cnpjCpf,
    objeto,
    valor,
    dataInicio,
    dataFim,
    tipo,
    modalidade,
    observacoes
  } = req.body

  // Verificar se o processo existe
  const processo = await prisma.processo.findUnique({
    where: { id: processoId },
    select: { id: true, numero: true, ano: true, status: true }
  })

  if (!processo) {
    throw createValidationError('Processo não encontrado')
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

  // Criar contrato
  const contrato = await prisma.contrato.create({
    data: {
      numero: proximoNumero,
      ano: anoAtual,
      processoId,
      fornecedor,
      cnpjCpf,
      objeto,
      valor,
      dataInicio: inicio,
      dataFim: fim,
      tipo,
      modalidade,
      observacoes,
      status: 'ATIVO'
    },
    include: {
      processo: {
        select: { id: true, numero: true, ano: true, objeto: true }
      }
    }
  })

  // Criar entrada no histórico do processo
  await prisma.historicoProcesso.create({
    data: {
      processoId,
      acao: 'CONTRATO_CRIADO',
      observacao: `Contrato ${proximoNumero}/${anoAtual} criado - ${fornecedor}`,
      usuarioId: req.user.id
    }
  })

  // Log de auditoria
  logAudit(
    req.user.id,
    'CREATE',
    'contratos',
    contrato.id,
    null,
    contrato,
    req.ip,
    req.get('User-Agent')
  )

  logger.info(`Contrato ${proximoNumero}/${anoAtual} criado por ${req.user.email} para processo ${processo.numero}/${processo.ano}`)

  res.status(201).json({
    success: true,
    message: 'Contrato criado com sucesso',
    data: { contrato }
  })
}))

// PUT /api/contratos/:id - Atualizar contrato
router.put('/:id', authorizeModule('contratos', 'update'), [
  param('id').isUUID().withMessage('ID deve ser um UUID válido'),
  ...updateContratoValidation
], catchAsync(async (req, res) => {
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    throw createValidationError('Dados inválidos para atualização do contrato')
  }

  const { id } = req.params
  const updateData = req.body

  // Buscar contrato atual
  const contratoAtual = await prisma.contrato.findUnique({
    where: { id }
  })

  if (!contratoAtual) {
    throw createNotFoundError('Contrato')
  }

  // Verificar se contrato pode ser editado
  if (contratoAtual.status === 'RESCINDIDO' || contratoAtual.status === 'FINALIZADO') {
    throw createValidationError('Não é possível editar contrato rescindido ou finalizado')
  }

  // Verificar datas se fornecidas
  if (updateData.dataFim) {
    const novaDataFim = new Date(updateData.dataFim)
    if (novaDataFim <= contratoAtual.dataInicio) {
      throw createValidationError('Data de fim deve ser posterior à data de início')
    }
    updateData.dataFim = novaDataFim
  }

  // Atualizar contrato
  const contratoAtualizado = await prisma.contrato.update({
    where: { id },
    data: updateData,
    include: {
      processo: {
        select: { id: true, numero: true, ano: true }
      }
    }
  })

  // Criar entrada no histórico do processo
  await prisma.historicoProcesso.create({
    data: {
      processoId: contratoAtual.processoId,
      acao: 'CONTRATO_ATUALIZADO',
      observacao: `Contrato ${contratoAtual.numero}/${contratoAtual.ano} atualizado`,
      usuarioId: req.user.id
    }
  })

  // Log de auditoria
  logAudit(
    req.user.id,
    'UPDATE',
    'contratos',
    id,
    contratoAtual,
    contratoAtualizado,
    req.ip,
    req.get('User-Agent')
  )

  logger.info(`Contrato ${contratoAtual.numero}/${contratoAtual.ano} atualizado por ${req.user.email}`)

  res.json({
    success: true,
    message: 'Contrato atualizado com sucesso',
    data: { contrato: contratoAtualizado }
  })
}))

// POST /api/contratos/:id/empenhos - Criar empenho
router.post('/:id/empenhos', authorizeModule('contratos', 'update'), [
  param('id').isUUID().withMessage('ID deve ser um UUID válido'),
  ...createEmpenhoValidation
], catchAsync(async (req, res) => {
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    throw createValidationError('Dados inválidos para criação do empenho')
  }

  const { id } = req.params
  const { numeroEmpenho, valor, dataEmpenho, dotacaoOrcamentaria, observacoes } = req.body

  // Buscar contrato
  const contrato = await prisma.contrato.findUnique({
    where: { id },
    include: {
      empenhos: true
    }
  })

  if (!contrato) {
    throw createNotFoundError('Contrato')
  }

  // Verificar se contrato está ativo
  if (contrato.status !== 'ATIVO') {
    throw createValidationError('Só é possível criar empenhos para contratos ativos')
  }

  // Verificar se não ultrapassa o valor do contrato
  const totalEmpenhos = contrato.empenhos.reduce((sum, emp) => sum + emp.valor, 0)
  if (totalEmpenhos + valor > contrato.valor) {
    throw createValidationError('Valor do empenho ultrapassa o saldo disponível do contrato')
  }

  // Verificar duplicidade de número de empenho
  const empenhoExistente = await prisma.empenho.findFirst({
    where: { numeroEmpenho }
  })

  if (empenhoExistente) {
    throw createValidationError('Já existe um empenho com este número')
  }

  // Criar empenho
  const empenho = await prisma.empenho.create({
    data: {
      contratoId: id,
      numeroEmpenho,
      valor,
      dataEmpenho: new Date(dataEmpenho),
      dotacaoOrcamentaria,
      observacoes
    }
  })

  // Criar entrada no histórico do processo
  await prisma.historicoProcesso.create({
    data: {
      processoId: contrato.processoId,
      acao: 'EMPENHO_CRIADO',
      observacao: `Empenho ${numeroEmpenho} criado - R$ ${valor.toFixed(2)}`,
      usuarioId: req.user.id
    }
  })

  // Log de auditoria
  logAudit(
    req.user.id,
    'CREATE',
    'empenhos',
    empenho.id,
    null,
    empenho,
    req.ip,
    req.get('User-Agent')
  )

  logger.info(`Empenho ${numeroEmpenho} criado por ${req.user.email} para contrato ${contrato.numero}/${contrato.ano}`)

  res.status(201).json({
    success: true,
    message: 'Empenho criado com sucesso',
    data: { empenho }
  })
}))

// GET /api/contratos/:id/empenhos - Listar empenhos do contrato
router.get('/:id/empenhos', authorizeModule('contratos', 'read'), [
  param('id').isUUID().withMessage('ID deve ser um UUID válido')
], catchAsync(async (req, res) => {
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    throw createValidationError('ID inválido')
  }

  const { id } = req.params

  // Verificar se contrato existe
  const contrato = await prisma.contrato.findUnique({
    where: { id },
    select: { id: true, numero: true, ano: true, valor: true }
  })

  if (!contrato) {
    throw createNotFoundError('Contrato')
  }

  // Buscar empenhos
  const empenhos = await prisma.empenho.findMany({
    where: { contratoId: id },
    orderBy: { dataEmpenho: 'desc' }
  })

  // Calcular totais
  const totalEmpenhos = empenhos.reduce((sum, emp) => sum + emp.valor, 0)
  const saldoContrato = contrato.valor - totalEmpenhos

  res.json({
    success: true,
    data: {
      contrato: {
        id: contrato.id,
        numero: contrato.numero,
        ano: contrato.ano,
        valor: contrato.valor,
        totalEmpenhos,
        saldoContrato
      },
      empenhos
    }
  })
}))

// PUT /api/contratos/:id/status - Alterar status do contrato
router.put('/:id/status', authorizeModule('contratos', 'update'), [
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

  // Buscar contrato
  const contrato = await prisma.contrato.findUnique({
    where: { id }
  })

  if (!contrato) {
    throw createNotFoundError('Contrato')
  }

  // Verificar se mudança é válida
  if (contrato.status === status) {
    throw createValidationError('Contrato já possui este status')
  }

  if (contrato.status === 'FINALIZADO' || contrato.status === 'RESCINDIDO') {
    throw createValidationError('Não é possível alterar status de contrato finalizado ou rescindido')
  }

  // Atualizar status
  const contratoAtualizado = await prisma.contrato.update({
    where: { id },
    data: { status }
  })

  // Criar entrada no histórico do processo
  await prisma.historicoProcesso.create({
    data: {
      processoId: contrato.processoId,
      acao: 'CONTRATO_STATUS_ALTERADO',
      observacao: `Status alterado de ${contrato.status} para ${status}. ${motivoAlteracao || ''}`,
      usuarioId: req.user.id
    }
  })

  // Log de auditoria
  logAudit(
    req.user.id,
    'UPDATE',
    'contratos',
    id,
    { status: contrato.status },
    { status },
    req.ip,
    req.get('User-Agent')
  )

  logger.info(`Status do contrato ${contrato.numero}/${contrato.ano} alterado para ${status} por ${req.user.email}`)

  res.json({
    success: true,
    message: 'Status do contrato alterado com sucesso',
    data: { contrato: contratoAtualizado }
  })
}))

// GET /api/contratos/stats/dashboard - Estatísticas de contratos
router.get('/stats/dashboard', authorizeModule('contratos', 'read'), catchAsync(async (req, res) => {
  const anoAtual = new Date().getFullYear()
  
  const [totalAno, porStatus, porTipo, vencendoEm30Dias, valorTotal] = await Promise.all([
    // Total no ano
    prisma.contrato.count({
      where: { ano: anoAtual }
    }),
    
    // Por status
    prisma.contrato.groupBy({
      by: ['status'],
      where: { ano: anoAtual },
      _count: { id: true }
    }),
    
    // Por tipo
    prisma.contrato.groupBy({
      by: ['tipo'],
      where: { ano: anoAtual },
      _count: { id: true }
    }),
    
    // Vencendo em 30 dias
    prisma.contrato.count({
      where: {
        status: 'ATIVO',
        dataFim: {
          lte: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
        }
      }
    }),
    
    // Valor total
    prisma.contrato.aggregate({
      where: { ano: anoAtual },
      _sum: { valor: true }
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
      vencendoEm30Dias,
      valorTotal: valorTotal._sum.valor || 0
    }
  })
}))

module.exports = router