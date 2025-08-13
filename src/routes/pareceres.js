const express = require('express')
const { body, query, param, validationResult } = require('express-validator')
const { prisma } = require('../config/database')
const { logger, logAudit } = require('../config/logger')
const { catchAsync, createValidationError, createNotFoundError } = require('../middleware/errorHandler')
const { authorize, authorizeModule } = require('../middleware/auth')

const router = express.Router()

// Função para gerar próximo número de parecer (NUMERAÇÃO AUTOMÁTICA)
const getNextNumero = async (ano) => {
  const ultimoParecer = await prisma.parecer.findFirst({
    where: { ano },
    orderBy: { numero: 'desc' }
  })
  
  return ultimoParecer ? ultimoParecer.numero + 1 : 1
}

// Validações para criação de parecer
const createParecerValidation = [
  body('processoId')
    .isUUID()
    .withMessage('ID do processo deve ser válido'),
  body('tipo')
    .isIn(['JURIDICO', 'TECNICO', 'CONTABIL', 'ADMINISTRATIVO'])
    .withMessage('Tipo de parecer inválido'),
  body('assunto')
    .notEmpty()
    .withMessage('Assunto é obrigatório')
    .isLength({ min: 10, max: 200 })
    .withMessage('Assunto deve ter entre 10 e 200 caracteres'),
  body('conteudo')
    .notEmpty()
    .withMessage('Conteúdo é obrigatório')
    .isLength({ min: 50 })
    .withMessage('Conteúdo deve ter pelo menos 50 caracteres'),
  body('conclusao')
    .isIn(['FAVORAVEL', 'DESFAVORAVEL', 'FAVORAVEL_COM_RESSALVAS', 'INFORMATIVO'])
    .withMessage('Conclusão inválida'),
  body('fundamentacao')
    .optional()
    .isLength({ max: 2000 })
    .withMessage('Fundamentação deve ter no máximo 2000 caracteres'),
  body('recomendacoes')
    .optional()
    .isLength({ max: 1000 })
    .withMessage('Recomendações devem ter no máximo 1000 caracteres')
]

// Validações para atualização de parecer
const updateParecerValidation = [
  body('assunto')
    .optional()
    .isLength({ min: 10, max: 200 })
    .withMessage('Assunto deve ter entre 10 e 200 caracteres'),
  body('conteudo')
    .optional()
    .isLength({ min: 50 })
    .withMessage('Conteúdo deve ter pelo menos 50 caracteres'),
  body('conclusao')
    .optional()
    .isIn(['FAVORAVEL', 'DESFAVORAVEL', 'FAVORAVEL_COM_RESSALVAS', 'INFORMATIVO'])
    .withMessage('Conclusão inválida'),
  body('fundamentacao')
    .optional()
    .isLength({ max: 2000 })
    .withMessage('Fundamentação deve ter no máximo 2000 caracteres'),
  body('recomendacoes')
    .optional()
    .isLength({ max: 1000 })
    .withMessage('Recomendações devem ter no máximo 1000 caracteres')
]

// GET /api/pareceres - Listar pareceres
router.get('/', authorizeModule('pareceres', 'read'), [
  query('page').optional().isInt({ min: 1 }).withMessage('Página deve ser um número positivo'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limite deve ser entre 1 e 100'),
  query('numero').optional().isInt(),
  query('ano').optional().isInt(),
  query('tipo').optional().isIn(['JURIDICO', 'TECNICO', 'CONTABIL', 'ADMINISTRATIVO']),
  query('conclusao').optional().isIn(['FAVORAVEL', 'DESFAVORAVEL', 'FAVORAVEL_COM_RESSALVAS', 'INFORMATIVO']),
  query('criadorId').optional().isUUID(),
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
    conclusao,
    criadorId,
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
  if (conclusao) where.conclusao = conclusao
  if (criadorId) where.criadorId = criadorId
  if (processoId) where.processoId = processoId
  
  // Busca geral
  if (search) {
    where.OR = [
      { assunto: { contains: search, mode: 'insensitive' } },
      { conteudo: { contains: search, mode: 'insensitive' } },
      { fundamentacao: { contains: search, mode: 'insensitive' } },
      { recomendacoes: { contains: search, mode: 'insensitive' } }
    ]
  }

  // Buscar pareceres
  const [pareceres, total] = await Promise.all([
    prisma.parecer.findMany({
      where,
      skip,
      take,
      include: {
        criador: {
          select: { id: true, nome: true, email: true, setor: true }
        },
        processo: {
          select: { id: true, numero: true, ano: true, objeto: true, setor: true }
        },
        _count: {
          select: { anexos: true }
        }
      },
      orderBy: [
        { ano: 'desc' },
        { numero: 'desc' }
      ]
    }),
    prisma.parecer.count({ where })
  ])

  const totalPages = Math.ceil(total / take)

  res.json({
    success: true,
    data: {
      pareceres,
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

// GET /api/pareceres/:id - Buscar parecer por ID
router.get('/:id', authorizeModule('pareceres', 'read'), [
  param('id').isUUID().withMessage('ID deve ser um UUID válido')
], catchAsync(async (req, res) => {
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    throw createValidationError('ID inválido')
  }

  const parecer = await prisma.parecer.findUnique({
    where: { id: req.params.id },
    include: {
      criador: {
        select: { id: true, nome: true, email: true, setor: true }
      },
      processo: {
        include: {
          responsavel: {
            select: { id: true, nome: true, email: true, setor: true }
          }
        }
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

  if (!parecer) {
    throw createNotFoundError('Parecer')
  }

  res.json({
    success: true,
    data: { parecer }
  })
}))

// POST /api/pareceres - Criar novo parecer
router.post('/', authorizeModule('pareceres', 'create'), createParecerValidation, catchAsync(async (req, res) => {
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    throw createValidationError('Dados inválidos para criação do parecer')
  }

  const {
    processoId,
    tipo,
    assunto,
    conteudo,
    conclusao,
    fundamentacao,
    recomendacoes
  } = req.body

  // Verificar se o processo existe
  const processo = await prisma.processo.findUnique({
    where: { id: processoId },
    select: { id: true, numero: true, ano: true, status: true }
  })

  if (!processo) {
    throw createValidationError('Processo não encontrado')
  }

  // Verificar se processo está em status adequado
  if (processo.status === 'FINALIZADO' || processo.status === 'ARQUIVADO') {
    throw createValidationError('Não é possível criar parecer para processo finalizado ou arquivado')
  }

  const anoAtual = new Date().getFullYear()

  // Gerar próximo número (NUMERAÇÃO AUTOMÁTICA)
  const proximoNumero = await getNextNumero(anoAtual)

  // Criar parecer
  const parecer = await prisma.parecer.create({
    data: {
      numero: proximoNumero,
      ano: anoAtual,
      processoId,
      tipo,
      assunto,
      conteudo,
      conclusao,
      fundamentacao,
      recomendacoes,
      criadorId: req.user.id
    },
    include: {
      criador: {
        select: { id: true, nome: true, email: true, setor: true }
      },
      processo: {
        select: { id: true, numero: true, ano: true, objeto: true }
      }
    }
  })

  // Atualizar status do processo se necessário
  if (processo.status === 'ABERTO') {
    await prisma.processo.update({
      where: { id: processoId },
      data: { status: 'EM_ANALISE' }
    })
  }

  // Criar entrada no histórico do processo
  await prisma.historicoProcesso.create({
    data: {
      processoId,
      acao: 'PARECER_CRIADO',
      observacao: `Parecer ${proximoNumero}/${anoAtual} criado - ${tipo}`,
      usuarioId: req.user.id
    }
  })

  // Log de auditoria
  logAudit(
    req.user.id,
    'CREATE',
    'pareceres',
    parecer.id,
    null,
    parecer,
    req.ip,
    req.get('User-Agent')
  )

  logger.info(`Parecer ${proximoNumero}/${anoAtual} criado por ${req.user.email} para processo ${processo.numero}/${processo.ano}`)

  res.status(201).json({
    success: true,
    message: 'Parecer criado com sucesso',
    data: { parecer }
  })
}))

// PUT /api/pareceres/:id - Atualizar parecer
router.put('/:id', authorizeModule('pareceres', 'update'), [
  param('id').isUUID().withMessage('ID deve ser um UUID válido'),
  ...updateParecerValidation
], catchAsync(async (req, res) => {
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    throw createValidationError('Dados inválidos para atualização do parecer')
  }

  const { id } = req.params
  const updateData = req.body

  // Buscar parecer atual
  const parecerAtual = await prisma.parecer.findUnique({
    where: { id },
    include: {
      processo: {
        select: { status: true }
      }
    }
  })

  if (!parecerAtual) {
    throw createNotFoundError('Parecer')
  }

  // Verificar se o usuário pode editar (criador ou admin)
  if (parecerAtual.criadorId !== req.user.id && req.user.perfil !== 'ADMINISTRADOR') {
    throw createValidationError('Você só pode editar seus próprios pareceres')
  }

  // Verificar se processo não está finalizado
  if (parecerAtual.processo.status === 'FINALIZADO' || parecerAtual.processo.status === 'ARQUIVADO') {
    throw createValidationError('Não é possível editar parecer de processo finalizado ou arquivado')
  }

  // Atualizar parecer
  const parecerAtualizado = await prisma.parecer.update({
    where: { id },
    data: updateData,
    include: {
      criador: {
        select: { id: true, nome: true, email: true, setor: true }
      },
      processo: {
        select: { id: true, numero: true, ano: true, objeto: true }
      }
    }
  })

  // Criar entrada no histórico do processo
  await prisma.historicoProcesso.create({
    data: {
      processoId: parecerAtual.processoId,
      acao: 'PARECER_ATUALIZADO',
      observacao: `Parecer ${parecerAtual.numero}/${parecerAtual.ano} atualizado`,
      usuarioId: req.user.id
    }
  })

  // Log de auditoria
  logAudit(
    req.user.id,
    'UPDATE',
    'pareceres',
    id,
    parecerAtual,
    parecerAtualizado,
    req.ip,
    req.get('User-Agent')
  )

  logger.info(`Parecer ${parecerAtual.numero}/${parecerAtual.ano} atualizado por ${req.user.email}`)

  res.json({
    success: true,
    message: 'Parecer atualizado com sucesso',
    data: { parecer: parecerAtualizado }
  })
}))

// DELETE /api/pareceres/:id - Excluir parecer
router.delete('/:id', authorize('ADMINISTRADOR'), [
  param('id').isUUID().withMessage('ID deve ser um UUID válido')
], catchAsync(async (req, res) => {
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    throw createValidationError('ID inválido')
  }

  const { id } = req.params

  // Buscar parecer
  const parecer = await prisma.parecer.findUnique({
    where: { id },
    include: {
      anexos: true,
      processo: {
        select: { numero: true, ano: true, status: true }
      }
    }
  })

  if (!parecer) {
    throw createNotFoundError('Parecer')
  }

  // Verificar se processo não está finalizado
  if (parecer.processo.status === 'FINALIZADO') {
    throw createValidationError('Não é possível excluir parecer de processo finalizado')
  }

  // Excluir parecer (cascade irá remover anexos)
  await prisma.parecer.delete({
    where: { id }
  })

  // Criar entrada no histórico do processo
  await prisma.historicoProcesso.create({
    data: {
      processoId: parecer.processoId,
      acao: 'PARECER_EXCLUIDO',
      observacao: `Parecer ${parecer.numero}/${parecer.ano} excluído`,
      usuarioId: req.user.id
    }
  })

  // Log de auditoria
  logAudit(
    req.user.id,
    'DELETE',
    'pareceres',
    id,
    parecer,
    null,
    req.ip,
    req.get('User-Agent')
  )

  logger.info(`Parecer ${parecer.numero}/${parecer.ano} excluído por ${req.user.email}`)

  res.json({
    success: true,
    message: 'Parecer excluído com sucesso'
  })
}))

// POST /api/pareceres/:id/finalizar - Finalizar parecer
router.post('/:id/finalizar', authorizeModule('pareceres', 'update'), [
  param('id').isUUID().withMessage('ID deve ser um UUID válido')
], catchAsync(async (req, res) => {
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    throw createValidationError('ID inválido')
  }

  const { id } = req.params

  // Buscar parecer
  const parecer = await prisma.parecer.findUnique({
    where: { id },
    include: {
      processo: {
        select: { id: true, numero: true, ano: true, status: true }
      }
    }
  })

  if (!parecer) {
    throw createNotFoundError('Parecer')
  }

  // Verificar se o usuário pode finalizar (criador ou admin)
  if (parecer.criadorId !== req.user.id && req.user.perfil !== 'ADMINISTRADOR') {
    throw createValidationError('Você só pode finalizar seus próprios pareceres')
  }

  // Verificar se já está finalizado
  if (parecer.dataFinalizacao) {
    throw createValidationError('Parecer já está finalizado')
  }

  // Finalizar parecer
  const parecerFinalizado = await prisma.parecer.update({
    where: { id },
    data: {
      dataFinalizacao: new Date()
    },
    include: {
      criador: {
        select: { id: true, nome: true, email: true }
      },
      processo: {
        select: { id: true, numero: true, ano: true }
      }
    }
  })

  // Atualizar status do processo
  await prisma.processo.update({
    where: { id: parecer.processoId },
    data: { status: 'PARECER_EMITIDO' }
  })

  // Criar entrada no histórico do processo
  await prisma.historicoProcesso.create({
    data: {
      processoId: parecer.processoId,
      acao: 'PARECER_FINALIZADO',
      observacao: `Parecer ${parecer.numero}/${parecer.ano} finalizado`,
      usuarioId: req.user.id
    }
  })

  // Log de auditoria
  logAudit(
    req.user.id,
    'UPDATE',
    'pareceres',
    id,
    { dataFinalizacao: null },
    { dataFinalizacao: parecerFinalizado.dataFinalizacao },
    req.ip,
    req.get('User-Agent')
  )

  logger.info(`Parecer ${parecer.numero}/${parecer.ano} finalizado por ${req.user.email}`)

  res.json({
    success: true,
    message: 'Parecer finalizado com sucesso',
    data: { parecer: parecerFinalizado }
  })
}))

// GET /api/pareceres/estatisticas - Estatísticas de pareceres
router.get('/stats/dashboard', authorizeModule('pareceres', 'read'), catchAsync(async (req, res) => {
  const anoAtual = new Date().getFullYear()
  
  const [totalAno, porTipo, porConclusao, recentes] = await Promise.all([
    // Total no ano
    prisma.parecer.count({
      where: { ano: anoAtual }
    }),
    
    // Por tipo
    prisma.parecer.groupBy({
      by: ['tipo'],
      where: { ano: anoAtual },
      _count: { id: true }
    }),
    
    // Por conclusão
    prisma.parecer.groupBy({
      by: ['conclusao'],
      where: { ano: anoAtual },
      _count: { id: true }
    }),
    
    // Pareceres recentes
    prisma.parecer.findMany({
      take: 5,
      orderBy: { createdAt: 'desc' },
      include: {
        criador: {
          select: { nome: true }
        },
        processo: {
          select: { numero: true, ano: true, objeto: true }
        }
      }
    })
  ])

  res.json({
    success: true,
    data: {
      totalAno,
      porTipo: porTipo.map(item => ({
        tipo: item.tipo,
        total: item._count.id
      })),
      porConclusao: porConclusao.map(item => ({
        conclusao: item.conclusao,
        total: item._count.id
      })),
      recentes
    }
  })
}))

module.exports = router