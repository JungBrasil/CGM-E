const express = require('express')
const { body, query, param, validationResult } = require('express-validator')
const { prisma } = require('../config/database')
const { logger, logAudit } = require('../config/logger')
const { catchAsync, createValidationError, createNotFoundError } = require('../middleware/errorHandler')
const { authorize, authorizeModule } = require('../middleware/auth')

const router = express.Router()

// Validações para criação de alerta
const createAlertaValidation = [
  body('tipo')
    .isIn(['PRAZO_VENCENDO', 'PRAZO_VENCIDO', 'DOCUMENTO_PENDENTE', 'PROCESSO_PARADO', 'SISTEMA', 'CUSTOM'])
    .withMessage('Tipo de alerta inválido'),
  body('titulo')
    .notEmpty()
    .isLength({ max: 200 })
    .withMessage('Título é obrigatório e deve ter no máximo 200 caracteres'),
  body('mensagem')
    .notEmpty()
    .isLength({ max: 1000 })
    .withMessage('Mensagem é obrigatória e deve ter no máximo 1000 caracteres'),
  body('prioridade')
    .optional()
    .isIn(['BAIXA', 'NORMAL', 'ALTA', 'CRITICA'])
    .withMessage('Prioridade inválida'),
  body('usuarioId')
    .optional()
    .isUUID()
    .withMessage('ID do usuário deve ser válido'),
  body('entidadeId')
    .optional()
    .isUUID()
    .withMessage('ID da entidade deve ser válido'),
  body('entidadeTipo')
    .optional()
    .isIn(['processo', 'parecer', 'contrato', 'convenio', 'tce', 'documento'])
    .withMessage('Tipo de entidade inválido'),
  body('dataExpiracao')
    .optional()
    .isISO8601()
    .withMessage('Data de expiração deve ser válida')
]

// GET /api/alertas - Listar alertas
router.get('/', authorizeModule('alertas', 'read'), [
  query('page').optional().isInt({ min: 1 }).withMessage('Página deve ser um número positivo'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limite deve ser entre 1 e 100'),
  query('tipo').optional().isIn(['PRAZO_VENCENDO', 'PRAZO_VENCIDO', 'DOCUMENTO_PENDENTE', 'PROCESSO_PARADO', 'SISTEMA', 'CUSTOM']),
  query('prioridade').optional().isIn(['BAIXA', 'NORMAL', 'ALTA', 'CRITICA']),
  query('lido').optional().isBoolean(),
  query('ativo').optional().isBoolean(),
  query('usuarioId').optional().isUUID()
], catchAsync(async (req, res) => {
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    throw createValidationError('Parâmetros de consulta inválidos')
  }

  const {
    page = 1,
    limit = 20,
    tipo,
    prioridade,
    lido,
    ativo,
    usuarioId,
    search
  } = req.query

  const skip = (parseInt(page) - 1) * parseInt(limit)
  const take = parseInt(limit)

  // Construir filtros
  const where = {}
  
  if (tipo) where.tipo = tipo
  if (prioridade) where.prioridade = prioridade
  if (lido !== undefined) where.lido = lido === 'true'
  if (ativo !== undefined) where.ativo = ativo === 'true'
  
  // Se usuário específico ou alertas do usuário logado
  if (usuarioId) {
    where.usuarioId = usuarioId
  } else if (req.user.perfil !== 'ADMINISTRADOR') {
    // Usuários não-admin só veem seus próprios alertas ou alertas globais
    where.OR = [
      { usuarioId: req.user.id },
      { usuarioId: null } // Alertas globais
    ]
  }
  
  // Busca geral
  if (search) {
    where.OR = [
      { titulo: { contains: search, mode: 'insensitive' } },
      { mensagem: { contains: search, mode: 'insensitive' } }
    ]
  }

  // Buscar alertas
  const [alertas, total] = await Promise.all([
    prisma.alerta.findMany({
      where,
      skip,
      take,
      include: {
        usuario: {
          select: { id: true, nome: true, email: true }
        },
        criador: {
          select: { id: true, nome: true, email: true }
        }
      },
      orderBy: [
        { prioridade: 'desc' },
        { createdAt: 'desc' }
      ]
    }),
    prisma.alerta.count({ where })
  ])

  const totalPages = Math.ceil(total / take)

  res.json({
    success: true,
    data: {
      alertas,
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

// GET /api/alertas/meus - Alertas do usuário logado
router.get('/meus', authorizeModule('alertas', 'read'), [
  query('lido').optional().isBoolean(),
  query('ativo').optional().isBoolean()
], catchAsync(async (req, res) => {
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    throw createValidationError('Parâmetros inválidos')
  }

  const { lido, ativo } = req.query

  // Construir filtros
  const where = {
    OR: [
      { usuarioId: req.user.id },
      { usuarioId: null } // Alertas globais
    ]
  }
  
  if (lido !== undefined) where.lido = lido === 'true'
  if (ativo !== undefined) where.ativo = ativo === 'true'

  // Buscar alertas
  const alertas = await prisma.alerta.findMany({
    where,
    include: {
      criador: {
        select: { id: true, nome: true, email: true }
      }
    },
    orderBy: [
      { prioridade: 'desc' },
      { createdAt: 'desc' }
    ],
    take: 50 // Limitar para performance
  })

  // Contar não lidos
  const naoLidos = await prisma.alerta.count({
    where: {
      ...where,
      lido: false
    }
  })

  res.json({
    success: true,
    data: {
      alertas,
      naoLidos
    }
  })
}))

// GET /api/alertas/:id - Buscar alerta por ID
router.get('/:id', authorizeModule('alertas', 'read'), [
  param('id').isUUID().withMessage('ID deve ser um UUID válido')
], catchAsync(async (req, res) => {
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    throw createValidationError('ID inválido')
  }

  const alerta = await prisma.alerta.findUnique({
    where: { id: req.params.id },
    include: {
      usuario: {
        select: { id: true, nome: true, email: true }
      },
      criador: {
        select: { id: true, nome: true, email: true }
      }
    }
  })

  if (!alerta) {
    throw createNotFoundError('Alerta')
  }

  // Verificar se o usuário pode ver este alerta
  if (req.user.perfil !== 'ADMINISTRADOR' && 
      alerta.usuarioId !== req.user.id && 
      alerta.usuarioId !== null) {
    throw createValidationError('Você não tem permissão para ver este alerta')
  }

  res.json({
    success: true,
    data: { alerta }
  })
}))

// POST /api/alertas - Criar novo alerta
router.post('/', authorizeModule('alertas', 'create'), createAlertaValidation, catchAsync(async (req, res) => {
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    throw createValidationError('Dados inválidos para criação do alerta')
  }

  const {
    tipo,
    titulo,
    mensagem,
    prioridade = 'NORMAL',
    usuarioId,
    entidadeId,
    entidadeTipo,
    dataExpiracao
  } = req.body

  // Verificar se o usuário existe (se informado)
  if (usuarioId) {
    const usuario = await prisma.usuario.findUnique({
      where: { id: usuarioId },
      select: { id: true }
    })

    if (!usuario) {
      throw createValidationError('Usuário não encontrado')
    }
  }

  // Verificar se a entidade existe (se informada)
  if (entidadeId && entidadeTipo) {
    const entidadeExiste = await verificarEntidade(entidadeId, entidadeTipo)
    if (!entidadeExiste) {
      throw createValidationError('Entidade não encontrada')
    }
  }

  // Criar alerta
  const novoAlerta = await prisma.alerta.create({
    data: {
      tipo,
      titulo,
      mensagem,
      prioridade,
      usuarioId,
      entidadeId,
      entidadeTipo,
      dataExpiracao: dataExpiracao ? new Date(dataExpiracao) : null,
      ativo: true,
      lido: false,
      criadorId: req.user.id
    },
    include: {
      usuario: {
        select: { id: true, nome: true, email: true }
      },
      criador: {
        select: { id: true, nome: true, email: true }
      }
    }
  })

  // Log de auditoria
  logAudit(
    req.user.id,
    'CREATE',
    'alertas',
    novoAlerta.id,
    null,
    novoAlerta,
    req.ip,
    req.get('User-Agent')
  )

  logger.info(`Alerta "${titulo}" criado por ${req.user.email}${usuarioId ? ` para usuário ${usuarioId}` : ' (global)'}`)

  res.status(201).json({
    success: true,
    message: 'Alerta criado com sucesso',
    data: { alerta: novoAlerta }
  })
}))

// PATCH /api/alertas/:id/marcar-lido - Marcar alerta como lido
router.patch('/:id/marcar-lido', authorizeModule('alertas', 'update'), [
  param('id').isUUID().withMessage('ID deve ser um UUID válido')
], catchAsync(async (req, res) => {
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    throw createValidationError('ID inválido')
  }

  const { id } = req.params

  // Buscar alerta
  const alerta = await prisma.alerta.findUnique({
    where: { id }
  })

  if (!alerta) {
    throw createNotFoundError('Alerta')
  }

  // Verificar se o usuário pode marcar como lido
  if (req.user.perfil !== 'ADMINISTRADOR' && 
      alerta.usuarioId !== req.user.id && 
      alerta.usuarioId !== null) {
    throw createValidationError('Você só pode marcar seus próprios alertas como lidos')
  }

  // Marcar como lido
  const alertaAtualizado = await prisma.alerta.update({
    where: { id },
    data: {
      lido: true,
      dataLeitura: new Date()
    },
    include: {
      usuario: {
        select: { id: true, nome: true, email: true }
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
    'alertas',
    id,
    { lido: false },
    { lido: true },
    req.ip,
    req.get('User-Agent')
  )

  res.json({
    success: true,
    message: 'Alerta marcado como lido',
    data: { alerta: alertaAtualizado }
  })
}))

// PATCH /api/alertas/:id/desativar - Desativar alerta
router.patch('/:id/desativar', authorizeModule('alertas', 'update'), [
  param('id').isUUID().withMessage('ID deve ser um UUID válido')
], catchAsync(async (req, res) => {
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    throw createValidationError('ID inválido')
  }

  const { id } = req.params

  // Buscar alerta
  const alerta = await prisma.alerta.findUnique({
    where: { id }
  })

  if (!alerta) {
    throw createNotFoundError('Alerta')
  }

  // Verificar se o usuário pode desativar
  if (req.user.perfil !== 'ADMINISTRADOR' && 
      alerta.usuarioId !== req.user.id && 
      alerta.usuarioId !== null) {
    throw createValidationError('Você só pode desativar seus próprios alertas')
  }

  // Desativar alerta
  const alertaAtualizado = await prisma.alerta.update({
    where: { id },
    data: {
      ativo: false
    },
    include: {
      usuario: {
        select: { id: true, nome: true, email: true }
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
    'alertas',
    id,
    { ativo: true },
    { ativo: false },
    req.ip,
    req.get('User-Agent')
  )

  logger.info(`Alerta "${alerta.titulo}" desativado por ${req.user.email}`)

  res.json({
    success: true,
    message: 'Alerta desativado com sucesso',
    data: { alerta: alertaAtualizado }
  })
}))

// POST /api/alertas/marcar-todos-lidos - Marcar todos os alertas do usuário como lidos
router.post('/marcar-todos-lidos', authorizeModule('alertas', 'update'), catchAsync(async (req, res) => {
  // Marcar todos os alertas do usuário como lidos
  const resultado = await prisma.alerta.updateMany({
    where: {
      OR: [
        { usuarioId: req.user.id },
        { usuarioId: null } // Alertas globais
      ],
      lido: false,
      ativo: true
    },
    data: {
      lido: true,
      dataLeitura: new Date()
    }
  })

  // Log de auditoria
  logAudit(
    req.user.id,
    'UPDATE',
    'alertas',
    'bulk',
    null,
    { acao: 'marcar_todos_lidos', count: resultado.count },
    req.ip,
    req.get('User-Agent')
  )

  logger.info(`${resultado.count} alertas marcados como lidos por ${req.user.email}`)

  res.json({
    success: true,
    message: `${resultado.count} alertas marcados como lidos`,
    data: { count: resultado.count }
  })
}))

// DELETE /api/alertas/:id - Excluir alerta
router.delete('/:id', authorize(['ADMINISTRADOR']), [
  param('id').isUUID().withMessage('ID deve ser um UUID válido')
], catchAsync(async (req, res) => {
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    throw createValidationError('ID inválido')
  }

  const { id } = req.params

  // Buscar alerta
  const alerta = await prisma.alerta.findUnique({
    where: { id }
  })

  if (!alerta) {
    throw createNotFoundError('Alerta')
  }

  // Excluir alerta
  await prisma.alerta.delete({
    where: { id }
  })

  // Log de auditoria
  logAudit(
    req.user.id,
    'DELETE',
    'alertas',
    id,
    alerta,
    null,
    req.ip,
    req.get('User-Agent')
  )

  logger.info(`Alerta "${alerta.titulo}" excluído por ${req.user.email}`)

  res.json({
    success: true,
    message: 'Alerta excluído com sucesso'
  })
}))

// GET /api/alertas/stats/dashboard - Estatísticas de alertas
router.get('/stats/dashboard', authorizeModule('alertas', 'read'), catchAsync(async (req, res) => {
  const [totalAlertas, porTipo, porPrioridade, naoLidos, ativos] = await Promise.all([
    // Total de alertas
    prisma.alerta.count(),
    
    // Por tipo
    prisma.alerta.groupBy({
      by: ['tipo'],
      _count: { id: true }
    }),
    
    // Por prioridade
    prisma.alerta.groupBy({
      by: ['prioridade'],
      _count: { id: true }
    }),
    
    // Não lidos
    prisma.alerta.count({
      where: {
        lido: false,
        ativo: true
      }
    }),
    
    // Ativos
    prisma.alerta.count({
      where: { ativo: true }
    })
  ])

  res.json({
    success: true,
    data: {
      totalAlertas,
      porTipo: porTipo.map(item => ({
        tipo: item.tipo,
        total: item._count.id
      })),
      porPrioridade: porPrioridade.map(item => ({
        prioridade: item.prioridade,
        total: item._count.id
      })),
      naoLidos,
      ativos
    }
  })
}))

// POST /api/alertas/sistema/verificar-prazos - Verificar prazos e criar alertas automáticos
router.post('/sistema/verificar-prazos', authorize(['ADMINISTRADOR']), catchAsync(async (req, res) => {
  const alertasCriados = []
  const agora = new Date()
  const em7Dias = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
  const em30Dias = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)

  // Verificar TCEs com prazo de defesa vencendo
  const tcesVencendo = await prisma.tce.findMany({
    where: {
      status: 'AGUARDANDO_DEFESA',
      prazoDefesa: {
        lte: em7Dias,
        gte: agora
      }
    },
    include: {
      processo: { select: { numero: true } }
    }
  })

  for (const tce of tcesVencendo) {
    const diasRestantes = Math.ceil((tce.prazoDefesa - agora) / (1000 * 60 * 60 * 24))
    
    // Verificar se já existe alerta para este TCE
    const alertaExistente = await prisma.alerta.findFirst({
      where: {
        tipo: 'PRAZO_VENCENDO',
        entidadeId: tce.id,
        entidadeTipo: 'tce',
        ativo: true
      }
    })

    if (!alertaExistente) {
      const novoAlerta = await prisma.alerta.create({
        data: {
          tipo: 'PRAZO_VENCENDO',
          titulo: `Prazo de defesa do ${tce.tipo} ${tce.numero} vencendo`,
          mensagem: `O prazo para apresentação de defesa do ${tce.tipo} ${tce.numero} (Processo ${tce.processo.numero}) vence em ${diasRestantes} dia(s).`,
          prioridade: diasRestantes <= 3 ? 'CRITICA' : 'ALTA',
          entidadeId: tce.id,
          entidadeTipo: 'tce',
          ativo: true,
          lido: false,
          criadorId: req.user.id
        }
      })
      alertasCriados.push(novoAlerta)
    }
  }

  // Verificar convênios com prestação de contas vencendo
  const prestacoesVencendo = await prisma.prestacaoContas.findMany({
    where: {
      status: 'PENDENTE',
      dataVencimento: {
        lte: em30Dias,
        gte: agora
      }
    },
    include: {
      convenio: {
        select: {
          numero: true,
          processo: { select: { numero: true } }
        }
      }
    }
  })

  for (const prestacao of prestacoesVencendo) {
    const diasRestantes = Math.ceil((prestacao.dataVencimento - agora) / (1000 * 60 * 60 * 24))
    
    // Verificar se já existe alerta para esta prestação
    const alertaExistente = await prisma.alerta.findFirst({
      where: {
        tipo: 'PRAZO_VENCENDO',
        entidadeId: prestacao.id,
        entidadeTipo: 'convenio',
        ativo: true
      }
    })

    if (!alertaExistente) {
      const novoAlerta = await prisma.alerta.create({
        data: {
          tipo: 'PRAZO_VENCENDO',
          titulo: `Prestação de contas do convênio ${prestacao.convenio.numero} vencendo`,
          mensagem: `A prestação de contas do período ${prestacao.periodo} do convênio ${prestacao.convenio.numero} vence em ${diasRestantes} dia(s).`,
          prioridade: diasRestantes <= 7 ? 'ALTA' : 'NORMAL',
          entidadeId: prestacao.convenioId,
          entidadeTipo: 'convenio',
          ativo: true,
          lido: false,
          criadorId: req.user.id
        }
      })
      alertasCriados.push(novoAlerta)
    }
  }

  // Verificar documentos pendentes de assinatura há mais de 7 dias
  const documentosPendentes = await prisma.documentoOficial.findMany({
    where: {
      status: 'PENDENTE_ASSINATURA',
      createdAt: {
        lte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
      }
    },
    include: {
      criador: { select: { id: true, nome: true } }
    }
  })

  for (const documento of documentosPendentes) {
    // Verificar se já existe alerta para este documento
    const alertaExistente = await prisma.alerta.findFirst({
      where: {
        tipo: 'DOCUMENTO_PENDENTE',
        entidadeId: documento.id,
        entidadeTipo: 'documento',
        ativo: true
      }
    })

    if (!alertaExistente) {
      const novoAlerta = await prisma.alerta.create({
        data: {
          tipo: 'DOCUMENTO_PENDENTE',
          titulo: `Documento ${documento.numero} pendente de assinatura`,
          mensagem: `O documento ${documento.numero} (${documento.tipo}) está pendente de assinatura há mais de 7 dias.`,
          prioridade: 'NORMAL',
          usuarioId: documento.criador.id,
          entidadeId: documento.id,
          entidadeTipo: 'documento',
          ativo: true,
          lido: false,
          criadorId: req.user.id
        }
      })
      alertasCriados.push(novoAlerta)
    }
  }

  // Log de auditoria
  logAudit(
    req.user.id,
    'CREATE',
    'alertas',
    'sistema',
    null,
    { acao: 'verificar_prazos', alertasCriados: alertasCriados.length },
    req.ip,
    req.get('User-Agent')
  )

  logger.info(`Verificação de prazos executada por ${req.user.email}. ${alertasCriados.length} alertas criados.`)

  res.json({
    success: true,
    message: `Verificação de prazos concluída. ${alertasCriados.length} alertas criados.`,
    data: {
      alertasCriados: alertasCriados.length,
      tcesVerificados: tcesVencendo.length,
      prestacoesVerificadas: prestacoesVencendo.length,
      documentosVerificados: documentosPendentes.length
    }
  })
}))

// Função auxiliar para verificar se entidade existe
async function verificarEntidade(entidadeId, entidadeTipo) {
  const tabelas = {
    processo: 'processo',
    parecer: 'parecer',
    contrato: 'contrato',
    convenio: 'convenio',
    tce: 'tce',
    documento: 'documentoOficial'
  }

  const tabela = tabelas[entidadeTipo]
  if (!tabela) return false

  try {
    const entidade = await prisma[tabela].findUnique({
      where: { id: entidadeId },
      select: { id: true }
    })
    return !!entidade
  } catch (error) {
    return false
  }
}

module.exports = router