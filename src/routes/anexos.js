const express = require('express')
const multer = require('multer')
const path = require('path')
const fs = require('fs').promises
const { body, query, param, validationResult } = require('express-validator')
const { prisma } = require('../config/database')
const { logger, logAudit } = require('../config/logger')
const { catchAsync, createValidationError, createNotFoundError } = require('../middleware/errorHandler')
const { authorize, authorizeModule } = require('../middleware/auth')

const router = express.Router()

// Configuração do multer para upload de arquivos
const storage = multer.diskStorage({
  destination: async (req, file, cb) => {
    const uploadDir = path.join(process.cwd(), 'uploads', 'anexos')
    try {
      await fs.mkdir(uploadDir, { recursive: true })
      cb(null, uploadDir)
    } catch (error) {
      cb(error)
    }
  },
  filename: (req, file, cb) => {
    // Gerar nome único para o arquivo
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9)
    const ext = path.extname(file.originalname)
    cb(null, `${uniqueSuffix}${ext}`)
  }
})

// Filtro de arquivos permitidos
const fileFilter = (req, file, cb) => {
  const allowedTypes = [
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'image/jpeg',
    'image/png',
    'image/gif',
    'text/plain'
  ]

  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true)
  } else {
    cb(new Error('Tipo de arquivo não permitido'), false)
  }
}

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB
  }
})

// Validações para upload
const uploadValidation = [
  body('entidadeId')
    .isUUID()
    .withMessage('ID da entidade deve ser válido'),
  body('entidadeTipo')
    .isIn(['processo', 'parecer', 'contrato', 'convenio', 'tce', 'documento'])
    .withMessage('Tipo de entidade inválido'),
  body('descricao')
    .optional()
    .isLength({ max: 500 })
    .withMessage('Descrição deve ter no máximo 500 caracteres')
]

// GET /api/anexos - Listar anexos
router.get('/', authorizeModule('anexos', 'read'), [
  query('page').optional().isInt({ min: 1 }).withMessage('Página deve ser um número positivo'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limite deve ser entre 1 e 100'),
  query('entidadeId').optional().isUUID().withMessage('ID da entidade deve ser válido'),
  query('entidadeTipo').optional().isIn(['processo', 'parecer', 'contrato', 'convenio', 'tce', 'documento']),
  query('criadorId').optional().isUUID()
], catchAsync(async (req, res) => {
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    throw createValidationError('Parâmetros de consulta inválidos')
  }

  const {
    page = 1,
    limit = 20,
    entidadeId,
    entidadeTipo,
    criadorId,
    search
  } = req.query

  const skip = (parseInt(page) - 1) * parseInt(limit)
  const take = parseInt(limit)

  // Construir filtros
  const where = {}
  
  if (entidadeId) where.entidadeId = entidadeId
  if (entidadeTipo) where.entidadeTipo = entidadeTipo
  if (criadorId) where.criadorId = criadorId
  
  // Busca geral
  if (search) {
    where.OR = [
      { nomeOriginal: { contains: search, mode: 'insensitive' } },
      { descricao: { contains: search, mode: 'insensitive' } }
    ]
  }

  // Buscar anexos
  const [anexos, total] = await Promise.all([
    prisma.anexo.findMany({
      where,
      skip,
      take,
      include: {
        criador: {
          select: { id: true, nome: true, email: true }
        }
      },
      orderBy: { createdAt: 'desc' }
    }),
    prisma.anexo.count({ where })
  ])

  const totalPages = Math.ceil(total / take)

  res.json({
    success: true,
    data: {
      anexos,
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

// GET /api/anexos/:id - Buscar anexo por ID
router.get('/:id', authorizeModule('anexos', 'read'), [
  param('id').isUUID().withMessage('ID deve ser um UUID válido')
], catchAsync(async (req, res) => {
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    throw createValidationError('ID inválido')
  }

  const anexo = await prisma.anexo.findUnique({
    where: { id: req.params.id },
    include: {
      criador: {
        select: { id: true, nome: true, email: true }
      }
    }
  })

  if (!anexo) {
    throw createNotFoundError('Anexo')
  }

  res.json({
    success: true,
    data: { anexo }
  })
}))

// POST /api/anexos/upload - Upload de arquivo
router.post('/upload', upload.single('arquivo'), uploadValidation, catchAsync(async (req, res) => {
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    // Remover arquivo se houve erro de validação
    if (req.file) {
      await fs.unlink(req.file.path).catch(() => {})
    }
    throw createValidationError('Dados inválidos para upload')
  }

  if (!req.file) {
    throw createValidationError('Nenhum arquivo foi enviado')
  }

  const { entidadeId, entidadeTipo, descricao } = req.body

  // Verificar se a entidade existe
  const entidadeExiste = await verificarEntidade(entidadeId, entidadeTipo)
  if (!entidadeExiste) {
    // Remover arquivo se entidade não existe
    await fs.unlink(req.file.path).catch(() => {})
    throw createValidationError('Entidade não encontrada')
  }

  // Criar registro do anexo
  const anexo = await prisma.anexo.create({
    data: {
      entidadeId,
      entidadeTipo,
      nomeOriginal: req.file.originalname,
      nomeArquivo: req.file.filename,
      caminhoArquivo: req.file.path,
      tamanho: req.file.size,
      tipoMime: req.file.mimetype,
      descricao,
      criadorId: req.user.id
    },
    include: {
      criador: {
        select: { id: true, nome: true, email: true }
      }
    }
  })

  // Log de auditoria
  logAudit(
    req.user.id,
    'CREATE',
    'anexos',
    anexo.id,
    null,
    anexo,
    req.ip,
    req.get('User-Agent')
  )

  logger.info(`Arquivo ${req.file.originalname} enviado por ${req.user.email} para ${entidadeTipo} ${entidadeId}`)

  res.status(201).json({
    success: true,
    message: 'Arquivo enviado com sucesso',
    data: { anexo }
  })
}))

// GET /api/anexos/:id/download - Download de arquivo
router.get('/:id/download', authorizeModule('anexos', 'read'), [
  param('id').isUUID().withMessage('ID deve ser um UUID válido')
], catchAsync(async (req, res) => {
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    throw createValidationError('ID inválido')
  }

  const anexo = await prisma.anexo.findUnique({
    where: { id: req.params.id }
  })

  if (!anexo) {
    throw createNotFoundError('Anexo')
  }

  // Verificar se arquivo existe no sistema de arquivos
  try {
    await fs.access(anexo.caminhoArquivo)
  } catch (error) {
    throw createNotFoundError('Arquivo não encontrado no sistema')
  }

  // Log de auditoria
  logAudit(
    req.user.id,
    'READ',
    'anexos',
    anexo.id,
    null,
    { acao: 'download' },
    req.ip,
    req.get('User-Agent')
  )

  logger.info(`Download do arquivo ${anexo.nomeOriginal} por ${req.user.email}`)

  // Configurar headers para download
  res.setHeader('Content-Disposition', `attachment; filename="${anexo.nomeOriginal}"`)
  res.setHeader('Content-Type', anexo.tipoMime)
  res.setHeader('Content-Length', anexo.tamanho)

  // Enviar arquivo
  res.sendFile(path.resolve(anexo.caminhoArquivo))
}))

// PUT /api/anexos/:id - Atualizar anexo
router.put('/:id', authorizeModule('anexos', 'update'), [
  param('id').isUUID().withMessage('ID deve ser um UUID válido'),
  body('descricao').optional().isLength({ max: 500 }).withMessage('Descrição deve ter no máximo 500 caracteres')
], catchAsync(async (req, res) => {
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    throw createValidationError('Dados inválidos para atualização do anexo')
  }

  const { id } = req.params
  const { descricao } = req.body

  // Buscar anexo atual
  const anexoAtual = await prisma.anexo.findUnique({
    where: { id }
  })

  if (!anexoAtual) {
    throw createNotFoundError('Anexo')
  }

  // Verificar se o usuário pode editar (criador ou admin)
  if (anexoAtual.criadorId !== req.user.id && req.user.perfil !== 'ADMINISTRADOR') {
    throw createValidationError('Você só pode editar seus próprios anexos')
  }

  // Atualizar anexo
  const anexoAtualizado = await prisma.anexo.update({
    where: { id },
    data: { descricao },
    include: {
      criador: {
        select: { id: true, nome: true, email: true }
      }
    }
  })

  // Log de auditoria
  logAudit(
    req.user.id,
    'UPDATE',
    'anexos',
    id,
    anexoAtual,
    anexoAtualizado,
    req.ip,
    req.get('User-Agent')
  )

  logger.info(`Anexo ${anexoAtual.nomeOriginal} atualizado por ${req.user.email}`)

  res.json({
    success: true,
    message: 'Anexo atualizado com sucesso',
    data: { anexo: anexoAtualizado }
  })
}))

// DELETE /api/anexos/:id - Excluir anexo
router.delete('/:id', authorizeModule('anexos', 'delete'), [
  param('id').isUUID().withMessage('ID deve ser um UUID válido')
], catchAsync(async (req, res) => {
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    throw createValidationError('ID inválido')
  }

  const { id } = req.params

  // Buscar anexo
  const anexo = await prisma.anexo.findUnique({
    where: { id }
  })

  if (!anexo) {
    throw createNotFoundError('Anexo')
  }

  // Verificar se o usuário pode excluir (criador ou admin)
  if (anexo.criadorId !== req.user.id && req.user.perfil !== 'ADMINISTRADOR') {
    throw createValidationError('Você só pode excluir seus próprios anexos')
  }

  // Excluir registro do banco
  await prisma.anexo.delete({
    where: { id }
  })

  // Excluir arquivo do sistema de arquivos
  try {
    await fs.unlink(anexo.caminhoArquivo)
  } catch (error) {
    logger.warn(`Erro ao excluir arquivo físico: ${anexo.caminhoArquivo}`, error)
  }

  // Log de auditoria
  logAudit(
    req.user.id,
    'DELETE',
    'anexos',
    id,
    anexo,
    null,
    req.ip,
    req.get('User-Agent')
  )

  logger.info(`Anexo ${anexo.nomeOriginal} excluído por ${req.user.email}`)

  res.json({
    success: true,
    message: 'Anexo excluído com sucesso'
  })
}))

// GET /api/anexos/entidade/:entidadeTipo/:entidadeId - Listar anexos de uma entidade
router.get('/entidade/:entidadeTipo/:entidadeId', authorizeModule('anexos', 'read'), [
  param('entidadeTipo').isIn(['processo', 'parecer', 'contrato', 'convenio', 'tce', 'documento']),
  param('entidadeId').isUUID().withMessage('ID da entidade deve ser válido')
], catchAsync(async (req, res) => {
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    throw createValidationError('Parâmetros inválidos')
  }

  const { entidadeTipo, entidadeId } = req.params

  // Verificar se a entidade existe
  const entidadeExiste = await verificarEntidade(entidadeId, entidadeTipo)
  if (!entidadeExiste) {
    throw createNotFoundError('Entidade')
  }

  // Buscar anexos da entidade
  const anexos = await prisma.anexo.findMany({
    where: {
      entidadeId,
      entidadeTipo
    },
    include: {
      criador: {
        select: { id: true, nome: true, email: true }
      }
    },
    orderBy: { createdAt: 'desc' }
  })

  res.json({
    success: true,
    data: {
      entidade: {
        id: entidadeId,
        tipo: entidadeTipo
      },
      anexos
    }
  })
}))

// GET /api/anexos/stats/dashboard - Estatísticas de anexos
router.get('/stats/dashboard', authorizeModule('anexos', 'read'), catchAsync(async (req, res) => {
  const [totalAnexos, porTipo, porMes, tamanhoTotal] = await Promise.all([
    // Total de anexos
    prisma.anexo.count(),
    
    // Por tipo de entidade
    prisma.anexo.groupBy({
      by: ['entidadeTipo'],
      _count: { id: true }
    }),
    
    // Por mês (últimos 6 meses)
    prisma.anexo.groupBy({
      by: ['createdAt'],
      where: {
        createdAt: {
          gte: new Date(Date.now() - 6 * 30 * 24 * 60 * 60 * 1000)
        }
      },
      _count: { id: true }
    }),
    
    // Tamanho total
    prisma.anexo.aggregate({
      _sum: { tamanho: true }
    })
  ])

  res.json({
    success: true,
    data: {
      totalAnexos,
      porTipo: porTipo.map(item => ({
        tipo: item.entidadeTipo,
        total: item._count.id
      })),
      tamanhoTotal: tamanhoTotal._sum.tamanho || 0,
      porMes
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

// Middleware de tratamento de erros do multer
router.use((error, req, res, next) => {
  if (error instanceof multer.MulterError) {
    if (error.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        success: false,
        message: 'Arquivo muito grande. Tamanho máximo: 10MB'
      })
    }
    if (error.code === 'LIMIT_UNEXPECTED_FILE') {
      return res.status(400).json({
        success: false,
        message: 'Campo de arquivo inesperado'
      })
    }
  }
  
  if (error.message === 'Tipo de arquivo não permitido') {
    return res.status(400).json({
      success: false,
      message: 'Tipo de arquivo não permitido. Tipos aceitos: PDF, DOC, DOCX, XLS, XLSX, JPG, PNG, GIF, TXT'
    })
  }
  
  next(error)
})

module.exports = router