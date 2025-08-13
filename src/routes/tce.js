const express = require('express')
const { body, query, param, validationResult } = require('express-validator')
const { prisma } = require('../config/database')
const { logger, logAudit } = require('../config/logger')
const { catchAsync, createValidationError, createNotFoundError } = require('../middleware/errorHandler')
const { authorize, authorizeModule } = require('../middleware/auth')

const router = express.Router()

// Validações para criação de TCE
const createTceValidation = [
  body('processoId')
    .isUUID()
    .withMessage('ID do processo deve ser válido'),
  body('tipo')
    .isIn(['TCE', 'PA'])
    .withMessage('Tipo deve ser TCE ou PA'),
  body('responsavel')
    .notEmpty()
    .isLength({ max: 200 })
    .withMessage('Responsável é obrigatório e deve ter no máximo 200 caracteres'),
  body('cpfCnpj')
    .notEmpty()
    .matches(/^\d{11}$|^\d{14}$/)
    .withMessage('CPF deve ter 11 dígitos ou CNPJ deve ter 14 dígitos'),
  body('valorDano')
    .isFloat({ min: 0.01 })
    .withMessage('Valor do dano deve ser maior que zero'),
  body('dataFato')
    .isISO8601()
    .withMessage('Data do fato deve ser uma data válida'),
  body('dataInstauracao')
    .isISO8601()
    .withMessage('Data de instauração deve ser uma data válida'),
  body('prazoDefesa')
    .optional()
    .isISO8601()
    .withMessage('Prazo para defesa deve ser uma data válida'),
  body('descricaoFato')
    .notEmpty()
    .isLength({ max: 2000 })
    .withMessage('Descrição do fato é obrigatória e deve ter no máximo 2000 caracteres'),
  body('fundamentacaoLegal')
    .optional()
    .isLength({ max: 1000 })
    .withMessage('Fundamentação legal deve ter no máximo 1000 caracteres'),
  body('observacoes')
    .optional()
    .isLength({ max: 1000 })
    .withMessage('Observações devem ter no máximo 1000 caracteres')
]

// Validações para atualização de TCE
const updateTceValidation = [
  body('responsavel')
    .optional()
    .isLength({ max: 200 })
    .withMessage('Responsável deve ter no máximo 200 caracteres'),
  body('cpfCnpj')
    .optional()
    .matches(/^\d{11}$|^\d{14}$/)
    .withMessage('CPF deve ter 11 dígitos ou CNPJ deve ter 14 dígitos'),
  body('valorDano')
    .optional()
    .isFloat({ min: 0.01 })
    .withMessage('Valor do dano deve ser maior que zero'),
  body('dataFato')
    .optional()
    .isISO8601()
    .withMessage('Data do fato deve ser uma data válida'),
  body('dataInstauracao')
    .optional()
    .isISO8601()
    .withMessage('Data de instauração deve ser uma data válida'),
  body('prazoDefesa')
    .optional()
    .isISO8601()
    .withMessage('Prazo para defesa deve ser uma data válida'),
  body('descricaoFato')
    .optional()
    .isLength({ max: 2000 })
    .withMessage('Descrição do fato deve ter no máximo 2000 caracteres'),
  body('fundamentacaoLegal')
    .optional()
    .isLength({ max: 1000 })
    .withMessage('Fundamentação legal deve ter no máximo 1000 caracteres'),
  body('observacoes')
    .optional()
    .isLength({ max: 1000 })
    .withMessage('Observações devem ter no máximo 1000 caracteres')
]

// GET /api/tce - Listar TCEs
router.get('/', authorizeModule('tce', 'read'), [
  query('page').optional().isInt({ min: 1 }).withMessage('Página deve ser um número positivo'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limite deve ser entre 1 e 100'),
  query('tipo').optional().isIn(['TCE', 'PA']),
  query('status').optional().isIn(['INSTAURADO', 'EM_ANDAMENTO', 'AGUARDANDO_DEFESA', 'DEFESA_APRESENTADA', 'JULGADO', 'ARQUIVADO']),
  query('responsavel').optional().isString(),
  query('processoId').optional().isUUID()
], catchAsync(async (req, res) => {
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    throw createValidationError('Parâmetros de consulta inválidos')
  }

  const {
    page = 1,
    limit = 20,
    tipo,
    status,
    responsavel,
    processoId,
    search
  } = req.query

  const skip = (parseInt(page) - 1) * parseInt(limit)
  const take = parseInt(limit)

  // Construir filtros
  const where = {}
  
  if (tipo) where.tipo = tipo
  if (status) where.status = status
  if (processoId) where.processoId = processoId
  
  if (responsavel) {
    where.responsavel = {
      contains: responsavel,
      mode: 'insensitive'
    }
  }
  
  // Busca geral
  if (search) {
    where.OR = [
      { numero: { contains: search, mode: 'insensitive' } },
      { responsavel: { contains: search, mode: 'insensitive' } },
      { cpfCnpj: { contains: search } },
      { descricaoFato: { contains: search, mode: 'insensitive' } }
    ]
  }

  // Buscar TCEs
  const [tces, total] = await Promise.all([
    prisma.tce.findMany({
      where,
      skip,
      take,
      include: {
        processo: {
          select: {
            id: true,
            numero: true,
            assunto: true
          }
        },
        criador: {
          select: { id: true, nome: true, email: true }
        },
        anexos: {
          select: {
            id: true,
            nomeOriginal: true,
            tamanho: true,
            createdAt: true
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    }),
    prisma.tce.count({ where })
  ])

  const totalPages = Math.ceil(total / take)

  res.json({
    success: true,
    data: {
      tces,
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

// GET /api/tce/:id - Buscar TCE por ID
router.get('/:id', authorizeModule('tce', 'read'), [
  param('id').isUUID().withMessage('ID deve ser um UUID válido')
], catchAsync(async (req, res) => {
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    throw createValidationError('ID inválido')
  }

  const tce = await prisma.tce.findUnique({
    where: { id: req.params.id },
    include: {
      processo: {
        select: {
          id: true,
          numero: true,
          assunto: true,
          interessado: true
        }
      },
      criador: {
        select: { id: true, nome: true, email: true }
      },
      anexos: {
        select: {
          id: true,
          nomeOriginal: true,
          tamanho: true,
          descricao: true,
          createdAt: true,
          criador: {
            select: { nome: true }
          }
        },
        orderBy: { createdAt: 'desc' }
      }
    }
  })

  if (!tce) {
    throw createNotFoundError('TCE')
  }

  res.json({
    success: true,
    data: { tce }
  })
}))

// POST /api/tce - Criar novo TCE
router.post('/', authorizeModule('tce', 'create'), createTceValidation, catchAsync(async (req, res) => {
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    throw createValidationError('Dados inválidos para criação do TCE')
  }

  const {
    processoId,
    tipo,
    responsavel,
    cpfCnpj,
    valorDano,
    dataFato,
    dataInstauracao,
    prazoDefesa,
    descricaoFato,
    fundamentacaoLegal,
    observacoes
  } = req.body

  // Verificar se o processo existe
  const processo = await prisma.processo.findUnique({
    where: { id: processoId },
    select: { id: true, numero: true }
  })

  if (!processo) {
    throw createValidationError('Processo não encontrado')
  }

  // Verificar se já existe TCE para este processo
  const tceExistente = await prisma.tce.findFirst({
    where: { processoId }
  })

  if (tceExistente) {
    throw createValidationError('Já existe um TCE/PA para este processo')
  }

  // Validar datas
  const dataFatoDate = new Date(dataFato)
  const dataInstauracaoDate = new Date(dataInstauracao)
  
  if (dataInstauracaoDate < dataFatoDate) {
    throw createValidationError('Data de instauração não pode ser anterior à data do fato')
  }

  if (prazoDefesa) {
    const prazoDefesaDate = new Date(prazoDefesa)
    if (prazoDefesaDate <= dataInstauracaoDate) {
      throw createValidationError('Prazo para defesa deve ser posterior à data de instauração')
    }
  }

  // Gerar número automático
  const ano = new Date().getFullYear()
  const ultimoTce = await prisma.tce.findFirst({
    where: {
      numero: {
        startsWith: `${tipo}/${ano}/`
      }
    },
    orderBy: { numero: 'desc' }
  })

  let proximoSequencial = 1
  if (ultimoTce) {
    const match = ultimoTce.numero.match(new RegExp(`${tipo}/${ano}/(\\d+)`))
    if (match) {
      proximoSequencial = parseInt(match[1]) + 1
    }
  }

  const numero = `${tipo}/${ano}/${proximoSequencial.toString().padStart(4, '0')}`

  // Criar TCE
  const novoTce = await prisma.tce.create({
    data: {
      numero,
      processoId,
      tipo,
      responsavel,
      cpfCnpj,
      valorDano,
      dataFato: dataFatoDate,
      dataInstauracao: dataInstauracaoDate,
      prazoDefesa: prazoDefesa ? new Date(prazoDefesa) : null,
      descricaoFato,
      fundamentacaoLegal,
      observacoes,
      status: 'INSTAURADO',
      criadorId: req.user.id
    },
    include: {
      processo: {
        select: {
          id: true,
          numero: true,
          assunto: true
        }
      },
      criador: {
        select: { id: true, nome: true, email: true }
      }
    }
  })

  // Atualizar status do processo
  await prisma.processo.update({
    where: { id: processoId },
    data: { status: 'TCE_INSTAURADO' }
  })

  // Log de auditoria
  logAudit(
    req.user.id,
    'CREATE',
    'tce',
    novoTce.id,
    null,
    novoTce,
    req.ip,
    req.get('User-Agent')
  )

  logger.info(`TCE ${numero} criado por ${req.user.email} para processo ${processo.numero}`)

  res.status(201).json({
    success: true,
    message: 'TCE criado com sucesso',
    data: { tce: novoTce }
  })
}))

// PUT /api/tce/:id - Atualizar TCE
router.put('/:id', authorizeModule('tce', 'update'), [
  param('id').isUUID().withMessage('ID deve ser um UUID válido'),
  ...updateTceValidation
], catchAsync(async (req, res) => {
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    throw createValidationError('Dados inválidos para atualização do TCE')
  }

  const { id } = req.params
  const dadosAtualizacao = req.body

  // Buscar TCE atual
  const tceAtual = await prisma.tce.findUnique({
    where: { id }
  })

  if (!tceAtual) {
    throw createNotFoundError('TCE')
  }

  // Verificar se pode ser editado
  if (tceAtual.status === 'JULGADO' || tceAtual.status === 'ARQUIVADO') {
    throw createValidationError('TCE julgado ou arquivado não pode ser editado')
  }

  // Validar datas se fornecidas
  if (dadosAtualizacao.dataFato || dadosAtualizacao.dataInstauracao) {
    const dataFato = dadosAtualizacao.dataFato ? new Date(dadosAtualizacao.dataFato) : tceAtual.dataFato
    const dataInstauracao = dadosAtualizacao.dataInstauracao ? new Date(dadosAtualizacao.dataInstauracao) : tceAtual.dataInstauracao
    
    if (dataInstauracao < dataFato) {
      throw createValidationError('Data de instauração não pode ser anterior à data do fato')
    }
  }

  if (dadosAtualizacao.prazoDefesa) {
    const prazoDefesa = new Date(dadosAtualizacao.prazoDefesa)
    const dataInstauracao = dadosAtualizacao.dataInstauracao ? new Date(dadosAtualizacao.dataInstauracao) : tceAtual.dataInstauracao
    
    if (prazoDefesa <= dataInstauracao) {
      throw createValidationError('Prazo para defesa deve ser posterior à data de instauração')
    }
  }

  // Preparar dados para atualização
  const dadosParaAtualizar = { ...dadosAtualizacao }
  
  // Converter datas
  if (dadosParaAtualizar.dataFato) {
    dadosParaAtualizar.dataFato = new Date(dadosParaAtualizar.dataFato)
  }
  if (dadosParaAtualizar.dataInstauracao) {
    dadosParaAtualizar.dataInstauracao = new Date(dadosParaAtualizar.dataInstauracao)
  }
  if (dadosParaAtualizar.prazoDefesa) {
    dadosParaAtualizar.prazoDefesa = new Date(dadosParaAtualizar.prazoDefesa)
  }

  // Atualizar TCE
  const tceAtualizado = await prisma.tce.update({
    where: { id },
    data: dadosParaAtualizar,
    include: {
      processo: {
        select: {
          id: true,
          numero: true,
          assunto: true
        }
      },
      criador: {
        select: { id: true, nome: true, email: true }
      }
    }
  })

  // Log de auditoria
  logAudit(
    req.user.id,
    'UPDATE',
    'tce',
    id,
    tceAtual,
    tceAtualizado,
    req.ip,
    req.get('User-Agent')
  )

  logger.info(`TCE ${tceAtual.numero} atualizado por ${req.user.email}`)

  res.json({
    success: true,
    message: 'TCE atualizado com sucesso',
    data: { tce: tceAtualizado }
  })
}))

// PATCH /api/tce/:id/status - Alterar status do TCE
router.patch('/:id/status', authorizeModule('tce', 'update'), [
  param('id').isUUID().withMessage('ID deve ser um UUID válido'),
  body('status')
    .isIn(['INSTAURADO', 'EM_ANDAMENTO', 'AGUARDANDO_DEFESA', 'DEFESA_APRESENTADA', 'JULGADO', 'ARQUIVADO'])
    .withMessage('Status inválido'),
  body('observacaoStatus')
    .optional()
    .isLength({ max: 500 })
    .withMessage('Observação do status deve ter no máximo 500 caracteres')
], catchAsync(async (req, res) => {
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    throw createValidationError('Dados inválidos para alteração de status')
  }

  const { id } = req.params
  const { status, observacaoStatus } = req.body

  // Buscar TCE atual
  const tceAtual = await prisma.tce.findUnique({
    where: { id },
    include: {
      processo: { select: { id: true, numero: true } }
    }
  })

  if (!tceAtual) {
    throw createNotFoundError('TCE')
  }

  // Validar transição de status
  const transicoesValidas = {
    'INSTAURADO': ['EM_ANDAMENTO', 'AGUARDANDO_DEFESA', 'ARQUIVADO'],
    'EM_ANDAMENTO': ['AGUARDANDO_DEFESA', 'JULGADO', 'ARQUIVADO'],
    'AGUARDANDO_DEFESA': ['DEFESA_APRESENTADA', 'JULGADO', 'ARQUIVADO'],
    'DEFESA_APRESENTADA': ['JULGADO', 'ARQUIVADO'],
    'JULGADO': ['ARQUIVADO'],
    'ARQUIVADO': []
  }

  if (!transicoesValidas[tceAtual.status].includes(status)) {
    throw createValidationError(`Não é possível alterar status de ${tceAtual.status} para ${status}`)
  }

  // Atualizar TCE
  const tceAtualizado = await prisma.tce.update({
    where: { id },
    data: {
      status,
      observacoes: observacaoStatus ? 
        (tceAtual.observacoes ? `${tceAtual.observacoes}\n\n[${new Date().toLocaleString('pt-BR')}] Status alterado para ${status}: ${observacaoStatus}` : `[${new Date().toLocaleString('pt-BR')}] Status alterado para ${status}: ${observacaoStatus}`) :
        tceAtual.observacoes
    },
    include: {
      processo: {
        select: {
          id: true,
          numero: true,
          assunto: true
        }
      },
      criador: {
        select: { id: true, nome: true, email: true }
      }
    }
  })

  // Atualizar status do processo se necessário
  let novoStatusProcesso = null
  if (status === 'JULGADO') {
    novoStatusProcesso = 'TCE_JULGADO'
  } else if (status === 'ARQUIVADO') {
    novoStatusProcesso = 'ARQUIVADO'
  }

  if (novoStatusProcesso) {
    await prisma.processo.update({
      where: { id: tceAtual.processoId },
      data: { status: novoStatusProcesso }
    })
  }

  // Log de auditoria
  logAudit(
    req.user.id,
    'UPDATE',
    'tce',
    id,
    { status: tceAtual.status },
    { status },
    req.ip,
    req.get('User-Agent')
  )

  logger.info(`Status do TCE ${tceAtual.numero} alterado de ${tceAtual.status} para ${status} por ${req.user.email}`)

  res.json({
    success: true,
    message: 'Status do TCE alterado com sucesso',
    data: { tce: tceAtualizado }
  })
}))

// DELETE /api/tce/:id - Excluir TCE
router.delete('/:id', authorize(['ADMINISTRADOR']), [
  param('id').isUUID().withMessage('ID deve ser um UUID válido')
], catchAsync(async (req, res) => {
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    throw createValidationError('ID inválido')
  }

  const { id } = req.params

  // Buscar TCE
  const tce = await prisma.tce.findUnique({
    where: { id },
    include: {
      processo: { select: { id: true, numero: true } },
      anexos: { select: { id: true } }
    }
  })

  if (!tce) {
    throw createNotFoundError('TCE')
  }

  // Verificar se pode ser excluído
  if (tce.status === 'JULGADO') {
    throw createValidationError('TCE julgado não pode ser excluído')
  }

  // Verificar se há anexos
  if (tce.anexos.length > 0) {
    throw createValidationError('TCE com anexos não pode ser excluído. Remova os anexos primeiro.')
  }

  // Excluir TCE
  await prisma.tce.delete({
    where: { id }
  })

  // Restaurar status do processo
  await prisma.processo.update({
    where: { id: tce.processoId },
    data: { status: 'EM_ANDAMENTO' }
  })

  // Log de auditoria
  logAudit(
    req.user.id,
    'DELETE',
    'tce',
    id,
    tce,
    null,
    req.ip,
    req.get('User-Agent')
  )

  logger.info(`TCE ${tce.numero} excluído por ${req.user.email}`)

  res.json({
    success: true,
    message: 'TCE excluído com sucesso'
  })
}))

// GET /api/tce/stats/dashboard - Estatísticas de TCEs
router.get('/stats/dashboard', authorizeModule('tce', 'read'), catchAsync(async (req, res) => {
  const [totalTces, porTipo, porStatus, valorTotal, vencendoPrazo] = await Promise.all([
    // Total de TCEs
    prisma.tce.count(),
    
    // Por tipo
    prisma.tce.groupBy({
      by: ['tipo'],
      _count: { id: true }
    }),
    
    // Por status
    prisma.tce.groupBy({
      by: ['status'],
      _count: { id: true }
    }),
    
    // Valor total dos danos
    prisma.tce.aggregate({
      _sum: { valorDano: true }
    }),
    
    // TCEs com prazo de defesa vencendo (próximos 30 dias)
    prisma.tce.count({
      where: {
        status: 'AGUARDANDO_DEFESA',
        prazoDefesa: {
          lte: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
          gte: new Date()
        }
      }
    })
  ])

  res.json({
    success: true,
    data: {
      totalTces,
      porTipo: porTipo.map(item => ({
        tipo: item.tipo,
        total: item._count.id
      })),
      porStatus: porStatus.map(item => ({
        status: item.status,
        total: item._count.id
      })),
      valorTotal: valorTotal._sum.valorDano || 0,
      vencendoPrazo
    }
  })
}))

// GET /api/tce/relatorio/vencimentos - Relatório de vencimentos
router.get('/relatorio/vencimentos', authorizeModule('tce', 'read'), [
  query('dias').optional().isInt({ min: 1, max: 365 }).withMessage('Dias deve ser entre 1 e 365')
], catchAsync(async (req, res) => {
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    throw createValidationError('Parâmetros inválidos')
  }

  const dias = parseInt(req.query.dias) || 30
  const dataLimite = new Date(Date.now() + dias * 24 * 60 * 60 * 1000)

  const tcesVencendo = await prisma.tce.findMany({
    where: {
      status: 'AGUARDANDO_DEFESA',
      prazoDefesa: {
        lte: dataLimite,
        gte: new Date()
      }
    },
    include: {
      processo: {
        select: {
          numero: true,
          assunto: true
        }
      }
    },
    orderBy: { prazoDefesa: 'asc' }
  })

  res.json({
    success: true,
    data: {
      periodo: `Próximos ${dias} dias`,
      total: tcesVencendo.length,
      tces: tcesVencendo
    }
  })
}))

module.exports = router