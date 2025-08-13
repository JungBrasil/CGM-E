const express = require('express')
const { body, query, param, validationResult } = require('express-validator')
const { prisma } = require('../config/database')
const { logger, logAudit } = require('../config/logger')
const { catchAsync, createValidationError, createNotFoundError } = require('../middleware/errorHandler')
const { authorize, authorizeModule, authorizeDigitalSignature } = require('../middleware/auth')

const router = express.Router()

// Validações para criação de documento
const createDocumentoValidation = [
  body('tipo')
    .isIn(['OFICIO', 'MEMORANDO', 'COMUNICADO', 'PORTARIA', 'INSTRUCAO_NORMATIVA', 'RELATORIO', 'PARECER_TECNICO', 'NOTIFICACAO'])
    .withMessage('Tipo de documento inválido'),
  body('assunto')
    .notEmpty()
    .isLength({ max: 300 })
    .withMessage('Assunto é obrigatório e deve ter no máximo 300 caracteres'),
  body('destinatario')
    .optional()
    .isLength({ max: 200 })
    .withMessage('Destinatário deve ter no máximo 200 caracteres'),
  body('conteudo')
    .notEmpty()
    .isLength({ max: 10000 })
    .withMessage('Conteúdo é obrigatório e deve ter no máximo 10000 caracteres'),
  body('processoId')
    .optional()
    .isUUID()
    .withMessage('ID do processo deve ser válido'),
  body('observacoes')
    .optional()
    .isLength({ max: 1000 })
    .withMessage('Observações devem ter no máximo 1000 caracteres'),
  body('prioridade')
    .optional()
    .isIn(['BAIXA', 'NORMAL', 'ALTA', 'URGENTE'])
    .withMessage('Prioridade inválida')
]

// Validações para atualização de documento
const updateDocumentoValidation = [
  body('assunto')
    .optional()
    .isLength({ max: 300 })
    .withMessage('Assunto deve ter no máximo 300 caracteres'),
  body('destinatario')
    .optional()
    .isLength({ max: 200 })
    .withMessage('Destinatário deve ter no máximo 200 caracteres'),
  body('conteudo')
    .optional()
    .isLength({ max: 10000 })
    .withMessage('Conteúdo deve ter no máximo 10000 caracteres'),
  body('observacoes')
    .optional()
    .isLength({ max: 1000 })
    .withMessage('Observações devem ter no máximo 1000 caracteres'),
  body('prioridade')
    .optional()
    .isIn(['BAIXA', 'NORMAL', 'ALTA', 'URGENTE'])
    .withMessage('Prioridade inválida')
]

// GET /api/documentos - Listar documentos
router.get('/', authorizeModule('documentos', 'read'), [
  query('page').optional().isInt({ min: 1 }).withMessage('Página deve ser um número positivo'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limite deve ser entre 1 e 100'),
  query('tipo').optional().isIn(['OFICIO', 'MEMORANDO', 'COMUNICADO', 'PORTARIA', 'INSTRUCAO_NORMATIVA', 'RELATORIO', 'PARECER_TECNICO', 'NOTIFICACAO']),
  query('status').optional().isIn(['RASCUNHO', 'PENDENTE_ASSINATURA', 'ASSINADO', 'ENVIADO', 'ARQUIVADO']),
  query('prioridade').optional().isIn(['BAIXA', 'NORMAL', 'ALTA', 'URGENTE']),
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
    tipo,
    status,
    prioridade,
    criadorId,
    processoId,
    search
  } = req.query

  const skip = (parseInt(page) - 1) * parseInt(limit)
  const take = parseInt(limit)

  // Construir filtros
  const where = {}
  
  if (tipo) where.tipo = tipo
  if (status) where.status = status
  if (prioridade) where.prioridade = prioridade
  if (criadorId) where.criadorId = criadorId
  if (processoId) where.processoId = processoId
  
  // Busca geral
  if (search) {
    where.OR = [
      { numero: { contains: search, mode: 'insensitive' } },
      { assunto: { contains: search, mode: 'insensitive' } },
      { destinatario: { contains: search, mode: 'insensitive' } },
      { conteudo: { contains: search, mode: 'insensitive' } }
    ]
  }

  // Buscar documentos
  const [documentos, total] = await Promise.all([
    prisma.documentoOficial.findMany({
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
        assinante: {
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
    prisma.documentoOficial.count({ where })
  ])

  const totalPages = Math.ceil(total / take)

  res.json({
    success: true,
    data: {
      documentos,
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

// GET /api/documentos/:id - Buscar documento por ID
router.get('/:id', authorizeModule('documentos', 'read'), [
  param('id').isUUID().withMessage('ID deve ser um UUID válido')
], catchAsync(async (req, res) => {
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    throw createValidationError('ID inválido')
  }

  const documento = await prisma.documentoOficial.findUnique({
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
      assinante: {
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

  if (!documento) {
    throw createNotFoundError('Documento')
  }

  res.json({
    success: true,
    data: { documento }
  })
}))

// POST /api/documentos - Criar novo documento
router.post('/', authorizeModule('documentos', 'create'), createDocumentoValidation, catchAsync(async (req, res) => {
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    throw createValidationError('Dados inválidos para criação do documento')
  }

  const {
    tipo,
    assunto,
    destinatario,
    conteudo,
    processoId,
    observacoes,
    prioridade = 'NORMAL'
  } = req.body

  // Verificar se o processo existe (se informado)
  if (processoId) {
    const processo = await prisma.processo.findUnique({
      where: { id: processoId },
      select: { id: true, numero: true }
    })

    if (!processo) {
      throw createValidationError('Processo não encontrado')
    }
  }

  // Gerar número automático
  const ano = new Date().getFullYear()
  const ultimoDocumento = await prisma.documentoOficial.findFirst({
    where: {
      numero: {
        startsWith: `${tipo}/${ano}/`
      }
    },
    orderBy: { numero: 'desc' }
  })

  let proximoSequencial = 1
  if (ultimoDocumento) {
    const match = ultimoDocumento.numero.match(new RegExp(`${tipo}/${ano}/(\\d+)`))
    if (match) {
      proximoSequencial = parseInt(match[1]) + 1
    }
  }

  const numero = `${tipo}/${ano}/${proximoSequencial.toString().padStart(4, '0')}`

  // Criar documento
  const novoDocumento = await prisma.documentoOficial.create({
    data: {
      numero,
      tipo,
      assunto,
      destinatario,
      conteudo,
      processoId,
      observacoes,
      prioridade,
      status: 'RASCUNHO',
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

  // Log de auditoria
  logAudit(
    req.user.id,
    'CREATE',
    'documentos',
    novoDocumento.id,
    null,
    novoDocumento,
    req.ip,
    req.get('User-Agent')
  )

  logger.info(`Documento ${numero} criado por ${req.user.email}`)

  res.status(201).json({
    success: true,
    message: 'Documento criado com sucesso',
    data: { documento: novoDocumento }
  })
}))

// PUT /api/documentos/:id - Atualizar documento
router.put('/:id', authorizeModule('documentos', 'update'), [
  param('id').isUUID().withMessage('ID deve ser um UUID válido'),
  ...updateDocumentoValidation
], catchAsync(async (req, res) => {
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    throw createValidationError('Dados inválidos para atualização do documento')
  }

  const { id } = req.params
  const dadosAtualizacao = req.body

  // Buscar documento atual
  const documentoAtual = await prisma.documentoOficial.findUnique({
    where: { id }
  })

  if (!documentoAtual) {
    throw createNotFoundError('Documento')
  }

  // Verificar se pode ser editado
  if (documentoAtual.status === 'ASSINADO' || documentoAtual.status === 'ENVIADO' || documentoAtual.status === 'ARQUIVADO') {
    throw createValidationError('Documento assinado, enviado ou arquivado não pode ser editado')
  }

  // Verificar se o usuário pode editar (criador ou admin)
  if (documentoAtual.criadorId !== req.user.id && req.user.perfil !== 'ADMINISTRADOR') {
    throw createValidationError('Você só pode editar seus próprios documentos')
  }

  // Atualizar documento
  const documentoAtualizado = await prisma.documentoOficial.update({
    where: { id },
    data: dadosAtualizacao,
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
    'documentos',
    id,
    documentoAtual,
    documentoAtualizado,
    req.ip,
    req.get('User-Agent')
  )

  logger.info(`Documento ${documentoAtual.numero} atualizado por ${req.user.email}`)

  res.json({
    success: true,
    message: 'Documento atualizado com sucesso',
    data: { documento: documentoAtualizado }
  })
}))

// PATCH /api/documentos/:id/status - Alterar status do documento
router.patch('/:id/status', authorizeModule('documentos', 'update'), [
  param('id').isUUID().withMessage('ID deve ser um UUID válido'),
  body('status')
    .isIn(['RASCUNHO', 'PENDENTE_ASSINATURA', 'ASSINADO', 'ENVIADO', 'ARQUIVADO'])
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

  // Buscar documento atual
  const documentoAtual = await prisma.documentoOficial.findUnique({
    where: { id }
  })

  if (!documentoAtual) {
    throw createNotFoundError('Documento')
  }

  // Validar transição de status
  const transicoesValidas = {
    'RASCUNHO': ['PENDENTE_ASSINATURA', 'ARQUIVADO'],
    'PENDENTE_ASSINATURA': ['ASSINADO', 'RASCUNHO', 'ARQUIVADO'],
    'ASSINADO': ['ENVIADO', 'ARQUIVADO'],
    'ENVIADO': ['ARQUIVADO'],
    'ARQUIVADO': []
  }

  if (!transicoesValidas[documentoAtual.status].includes(status)) {
    throw createValidationError(`Não é possível alterar status de ${documentoAtual.status} para ${status}`)
  }

  // Verificar permissão para assinatura
  if (status === 'ASSINADO' && !req.user.permissoes.assinaturaDigital) {
    throw createValidationError('Usuário não possui permissão para assinatura digital')
  }

  // Preparar dados para atualização
  const dadosAtualizacao = {
    status,
    observacoes: observacaoStatus ? 
      (documentoAtual.observacoes ? `${documentoAtual.observacoes}\n\n[${new Date().toLocaleString('pt-BR')}] Status alterado para ${status}: ${observacaoStatus}` : `[${new Date().toLocaleString('pt-BR')}] Status alterado para ${status}: ${observacaoStatus}`) :
      documentoAtual.observacoes
  }

  // Se está sendo assinado, registrar assinante e data
  if (status === 'ASSINADO') {
    dadosAtualizacao.assinanteId = req.user.id
    dadosAtualizacao.dataAssinatura = new Date()
  }

  // Se está sendo enviado, registrar data de envio
  if (status === 'ENVIADO') {
    dadosAtualizacao.dataEnvio = new Date()
  }

  // Atualizar documento
  const documentoAtualizado = await prisma.documentoOficial.update({
    where: { id },
    data: dadosAtualizacao,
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
      assinante: {
        select: { id: true, nome: true, email: true }
      }
    }
  })

  // Log de auditoria
  logAudit(
    req.user.id,
    'UPDATE',
    'documentos',
    id,
    { status: documentoAtual.status },
    { status },
    req.ip,
    req.get('User-Agent')
  )

  logger.info(`Status do documento ${documentoAtual.numero} alterado de ${documentoAtual.status} para ${status} por ${req.user.email}`)

  res.json({
    success: true,
    message: 'Status do documento alterado com sucesso',
    data: { documento: documentoAtualizado }
  })
}))

// POST /api/documentos/:id/assinar - Assinar documento digitalmente
router.post('/:id/assinar', authorizeDigitalSignature, [
  param('id').isUUID().withMessage('ID deve ser um UUID válido'),
  body('senha')
    .notEmpty()
    .withMessage('Senha é obrigatória para assinatura digital')
], catchAsync(async (req, res) => {
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    throw createValidationError('Dados inválidos para assinatura')
  }

  const { id } = req.params
  const { senha } = req.body

  // Buscar documento
  const documento = await prisma.documentoOficial.findUnique({
    where: { id }
  })

  if (!documento) {
    throw createNotFoundError('Documento')
  }

  // Verificar se pode ser assinado
  if (documento.status !== 'PENDENTE_ASSINATURA') {
    throw createValidationError('Documento deve estar com status PENDENTE_ASSINATURA para ser assinado')
  }

  // Verificar senha do usuário
  const bcrypt = require('bcrypt')
  const usuario = await prisma.usuario.findUnique({
    where: { id: req.user.id },
    select: { senha: true }
  })

  const senhaValida = await bcrypt.compare(senha, usuario.senha)
  if (!senhaValida) {
    throw createValidationError('Senha incorreta')
  }

  // Assinar documento
  const documentoAssinado = await prisma.documentoOficial.update({
    where: { id },
    data: {
      status: 'ASSINADO',
      assinanteId: req.user.id,
      dataAssinatura: new Date(),
      hashAssinatura: `${req.user.id}-${Date.now()}` // Simulação de hash de assinatura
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
      },
      assinante: {
        select: { id: true, nome: true, email: true }
      }
    }
  })

  // Log de auditoria
  logAudit(
    req.user.id,
    'SIGN',
    'documentos',
    id,
    { status: 'PENDENTE_ASSINATURA' },
    { status: 'ASSINADO', assinanteId: req.user.id },
    req.ip,
    req.get('User-Agent')
  )

  logger.info(`Documento ${documento.numero} assinado digitalmente por ${req.user.email}`)

  res.json({
    success: true,
    message: 'Documento assinado com sucesso',
    data: { documento: documentoAssinado }
  })
}))

// DELETE /api/documentos/:id - Excluir documento
router.delete('/:id', authorize(['ADMINISTRADOR']), [
  param('id').isUUID().withMessage('ID deve ser um UUID válido')
], catchAsync(async (req, res) => {
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    throw createValidationError('ID inválido')
  }

  const { id } = req.params

  // Buscar documento
  const documento = await prisma.documentoOficial.findUnique({
    where: { id },
    include: {
      anexos: { select: { id: true } }
    }
  })

  if (!documento) {
    throw createNotFoundError('Documento')
  }

  // Verificar se pode ser excluído
  if (documento.status === 'ASSINADO' || documento.status === 'ENVIADO') {
    throw createValidationError('Documento assinado ou enviado não pode ser excluído')
  }

  // Verificar se há anexos
  if (documento.anexos.length > 0) {
    throw createValidationError('Documento com anexos não pode ser excluído. Remova os anexos primeiro.')
  }

  // Excluir documento
  await prisma.documentoOficial.delete({
    where: { id }
  })

  // Log de auditoria
  logAudit(
    req.user.id,
    'DELETE',
    'documentos',
    id,
    documento,
    null,
    req.ip,
    req.get('User-Agent')
  )

  logger.info(`Documento ${documento.numero} excluído por ${req.user.email}`)

  res.json({
    success: true,
    message: 'Documento excluído com sucesso'
  })
}))

// GET /api/documentos/stats/dashboard - Estatísticas de documentos
router.get('/stats/dashboard', authorizeModule('documentos', 'read'), catchAsync(async (req, res) => {
  const [totalDocumentos, porTipo, porStatus, porPrioridade, pendentesAssinatura] = await Promise.all([
    // Total de documentos
    prisma.documentoOficial.count(),
    
    // Por tipo
    prisma.documentoOficial.groupBy({
      by: ['tipo'],
      _count: { id: true }
    }),
    
    // Por status
    prisma.documentoOficial.groupBy({
      by: ['status'],
      _count: { id: true }
    }),
    
    // Por prioridade
    prisma.documentoOficial.groupBy({
      by: ['prioridade'],
      _count: { id: true }
    }),
    
    // Pendentes de assinatura
    prisma.documentoOficial.count({
      where: { status: 'PENDENTE_ASSINATURA' }
    })
  ])

  res.json({
    success: true,
    data: {
      totalDocumentos,
      porTipo: porTipo.map(item => ({
        tipo: item.tipo,
        total: item._count.id
      })),
      porStatus: porStatus.map(item => ({
        status: item.status,
        total: item._count.id
      })),
      porPrioridade: porPrioridade.map(item => ({
        prioridade: item.prioridade,
        total: item._count.id
      })),
      pendentesAssinatura
    }
  })
}))

// GET /api/documentos/relatorio/pendencias - Relatório de pendências
router.get('/relatorio/pendencias', authorizeModule('documentos', 'read'), catchAsync(async (req, res) => {
  const [pendentesAssinatura, rascunhos, urgentes] = await Promise.all([
    // Pendentes de assinatura
    prisma.documentoOficial.findMany({
      where: { status: 'PENDENTE_ASSINATURA' },
      include: {
        criador: {
          select: { nome: true, email: true }
        }
      },
      orderBy: { createdAt: 'asc' }
    }),
    
    // Rascunhos antigos (mais de 7 dias)
    prisma.documentoOficial.findMany({
      where: {
        status: 'RASCUNHO',
        createdAt: {
          lt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
        }
      },
      include: {
        criador: {
          select: { nome: true, email: true }
        }
      },
      orderBy: { createdAt: 'asc' }
    }),
    
    // Documentos urgentes não enviados
    prisma.documentoOficial.findMany({
      where: {
        prioridade: 'URGENTE',
        status: {
          in: ['RASCUNHO', 'PENDENTE_ASSINATURA', 'ASSINADO']
        }
      },
      include: {
        criador: {
          select: { nome: true, email: true }
        }
      },
      orderBy: { createdAt: 'asc' }
    })
  ])

  res.json({
    success: true,
    data: {
      pendentesAssinatura: {
        total: pendentesAssinatura.length,
        documentos: pendentesAssinatura
      },
      rascunhosAntigos: {
        total: rascunhos.length,
        documentos: rascunhos
      },
      urgentesNaoEnviados: {
        total: urgentes.length,
        documentos: urgentes
      }
    }
  })
}))

module.exports = router