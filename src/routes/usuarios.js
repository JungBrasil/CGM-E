const express = require('express')
const bcrypt = require('bcryptjs')
const { body, query, param, validationResult } = require('express-validator')
const { prisma } = require('../config/database')
const { logger, logAudit } = require('../config/logger')
const { catchAsync, createValidationError, createNotFoundError } = require('../middleware/errorHandler')
const { authorize, authorizeModule } = require('../middleware/auth')

const router = express.Router()

// Validações para criação de usuário
const createUsuarioValidation = [
  body('nome')
    .notEmpty()
    .withMessage('Nome é obrigatório')
    .isLength({ min: 3, max: 100 })
    .withMessage('Nome deve ter entre 3 e 100 caracteres'),
  body('email')
    .isEmail()
    .withMessage('Email deve ser válido')
    .normalizeEmail(),
  body('senha')
    .isLength({ min: 6 })
    .withMessage('Senha deve ter pelo menos 6 caracteres')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
    .withMessage('Senha deve conter pelo menos uma letra minúscula, uma maiúscula e um número'),
  body('perfil')
    .isIn(['ADMINISTRADOR', 'CONTROLADOR', 'ANALISTA', 'CONSULTA'])
    .withMessage('Perfil inválido'),
  body('setor')
    .notEmpty()
    .withMessage('Setor é obrigatório')
    .isLength({ min: 2, max: 100 })
    .withMessage('Setor deve ter entre 2 e 100 caracteres'),
  body('telefone')
    .optional()
    .matches(/^\(\d{2}\)\s\d{4,5}-\d{4}$/)
    .withMessage('Telefone deve estar no formato (XX) XXXXX-XXXX')
]

// Validações para atualização de usuário
const updateUsuarioValidation = [
  body('nome')
    .optional()
    .isLength({ min: 3, max: 100 })
    .withMessage('Nome deve ter entre 3 e 100 caracteres'),
  body('email')
    .optional()
    .isEmail()
    .withMessage('Email deve ser válido')
    .normalizeEmail(),
  body('perfil')
    .optional()
    .isIn(['ADMINISTRADOR', 'CONTROLADOR', 'ANALISTA', 'CONSULTA'])
    .withMessage('Perfil inválido'),
  body('setor')
    .optional()
    .isLength({ min: 2, max: 100 })
    .withMessage('Setor deve ter entre 2 e 100 caracteres'),
  body('telefone')
    .optional()
    .matches(/^\(\d{2}\)\s\d{4,5}-\d{4}$/)
    .withMessage('Telefone deve estar no formato (XX) XXXXX-XXXX'),
  body('ativo')
    .optional()
    .isBoolean()
    .withMessage('Ativo deve ser verdadeiro ou falso')
]

// Validações para alteração de senha
const alterarSenhaValidation = [
  body('senhaAtual')
    .notEmpty()
    .withMessage('Senha atual é obrigatória'),
  body('novaSenha')
    .isLength({ min: 6 })
    .withMessage('Nova senha deve ter pelo menos 6 caracteres')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
    .withMessage('Nova senha deve conter pelo menos uma letra minúscula, uma maiúscula e um número'),
  body('confirmarSenha')
    .custom((value, { req }) => {
      if (value !== req.body.novaSenha) {
        throw new Error('Confirmação de senha não confere')
      }
      return true
    })
]

// Validações para permissões
const updatePermissoesValidation = [
  body('permissoes')
    .isArray()
    .withMessage('Permissões devem ser um array'),
  body('permissoes.*.modulo')
    .isIn(['processos', 'pareceres', 'contratos', 'convenios', 'tce', 'documentos', 'usuarios', 'relatorios', 'dashboard'])
    .withMessage('Módulo inválido'),
  body('permissoes.*.acoes')
    .isArray()
    .withMessage('Ações devem ser um array'),
  body('permissoes.*.acoes.*')
    .isIn(['create', 'read', 'update', 'delete'])
    .withMessage('Ação inválida')
]

// GET /api/usuarios - Listar usuários
router.get('/', authorizeModule('usuarios', 'read'), [
  query('page').optional().isInt({ min: 1 }).withMessage('Página deve ser um número positivo'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limite deve ser entre 1 e 100'),
  query('perfil').optional().isIn(['ADMINISTRADOR', 'CONTROLADOR', 'ANALISTA', 'CONSULTA']),
  query('ativo').optional().isBoolean(),
  query('setor').optional().isString()
], catchAsync(async (req, res) => {
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    throw createValidationError('Parâmetros de consulta inválidos')
  }

  const {
    page = 1,
    limit = 20,
    perfil,
    ativo,
    setor,
    search
  } = req.query

  const skip = (parseInt(page) - 1) * parseInt(limit)
  const take = parseInt(limit)

  // Construir filtros
  const where = {}
  
  if (perfil) where.perfil = perfil
  if (ativo !== undefined) where.ativo = ativo === 'true'
  if (setor) where.setor = { contains: setor }
  
  // Busca geral
  if (search) {
    where.OR = [
      { nome: { contains: search } },
      { email: { contains: search } },
      { setor: { contains: search } }
    ]
  }

  // Buscar usuários
  const [usuarios, total] = await Promise.all([
    prisma.usuario.findMany({
      where,
      skip,
      take,
      select: {
        id: true,
        nome: true,
        email: true,
        perfil: true,
        setor: true,
        telefone: true,
        ativo: true,
        ultimoLogin: true,
        createdAt: true,
        _count: {
          select: {
            processosResponsavel: true,
            pareceresCriados: true,
            conveniosResponsavel: true
          }
        }
      },
      orderBy: [
        { ativo: 'desc' },
        { nome: 'asc' }
      ]
    }),
    prisma.usuario.count({ where })
  ])

  const totalPages = Math.ceil(total / take)

  res.json({
    success: true,
    data: {
      usuarios,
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

// GET /api/usuarios/:id - Buscar usuário por ID
router.get('/:id', authorizeModule('usuarios', 'read'), [
  param('id').isUUID().withMessage('ID deve ser um UUID válido')
], catchAsync(async (req, res) => {
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    throw createValidationError('ID inválido')
  }

  const usuario = await prisma.usuario.findUnique({
    where: { id: req.params.id },
    select: {
      id: true,
      nome: true,
      email: true,
      perfil: true,
      setor: true,
      telefone: true,
      ativo: true,
      ultimoLogin: true,
      createdAt: true,
      updatedAt: true,
      permissoes: {
        select: {
          modulo: true,
          acoes: true
        }
      },
      _count: {
        select: {
          processosResponsavel: true,
          pareceresCriados: true,
          conveniosResponsavel: true
        }
      }
    }
  })

  if (!usuario) {
    throw createNotFoundError('Usuário')
  }

  res.json({
    success: true,
    data: { usuario }
  })
}))

// POST /api/usuarios - Criar novo usuário
router.post('/', authorize('ADMINISTRADOR'), createUsuarioValidation, catchAsync(async (req, res) => {
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    throw createValidationError('Dados inválidos para criação do usuário')
  }

  const {
    nome,
    email,
    senha,
    perfil,
    setor,
    telefone
  } = req.body

  // Verificar se email já existe
  const usuarioExistente = await prisma.usuario.findUnique({
    where: { email }
  })

  if (usuarioExistente) {
    throw createValidationError('Email já está em uso')
  }

  // Hash da senha
  const senhaHash = await bcrypt.hash(senha, 12)

  // Criar usuário
  const usuario = await prisma.usuario.create({
    data: {
      nome,
      email,
      senha: senhaHash,
      perfil,
      setor,
      telefone,
      ativo: true
    },
    select: {
      id: true,
      nome: true,
      email: true,
      perfil: true,
      setor: true,
      telefone: true,
      ativo: true,
      createdAt: true
    }
  })

  // Criar permissões padrão baseadas no perfil
  const permissoesPadrao = getPermissoesPadrao(perfil)
  
  for (const permissao of permissoesPadrao) {
    await prisma.permissao.create({
      data: {
        usuarioId: usuario.id,
        modulo: permissao.modulo,
        acoes: permissao.acoes
      }
    })
  }

  // Log de auditoria
  logAudit(
    req.user.id,
    'CREATE',
    'usuarios',
    usuario.id,
    null,
    usuario,
    req.ip,
    req.get('User-Agent')
  )

  logger.info(`Usuário ${email} criado por ${req.user.email} com perfil ${perfil}`)

  res.status(201).json({
    success: true,
    message: 'Usuário criado com sucesso',
    data: { usuario }
  })
}))

// PUT /api/usuarios/:id - Atualizar usuário
router.put('/:id', authorize('ADMINISTRADOR'), [
  param('id').isUUID().withMessage('ID deve ser um UUID válido'),
  ...updateUsuarioValidation
], catchAsync(async (req, res) => {
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    throw createValidationError('Dados inválidos para atualização do usuário')
  }

  const { id } = req.params
  const updateData = req.body

  // Buscar usuário atual
  const usuarioAtual = await prisma.usuario.findUnique({
    where: { id }
  })

  if (!usuarioAtual) {
    throw createNotFoundError('Usuário')
  }

  // Verificar se email já existe (se fornecido)
  if (updateData.email && updateData.email !== usuarioAtual.email) {
    const emailExistente = await prisma.usuario.findUnique({
      where: { email: updateData.email }
    })

    if (emailExistente) {
      throw createValidationError('Email já está em uso')
    }
  }

  // Atualizar usuário
  const usuarioAtualizado = await prisma.usuario.update({
    where: { id },
    data: updateData,
    select: {
      id: true,
      nome: true,
      email: true,
      perfil: true,
      setor: true,
      telefone: true,
      ativo: true,
      updatedAt: true
    }
  })

  // Se o perfil foi alterado, atualizar permissões
  if (updateData.perfil && updateData.perfil !== usuarioAtual.perfil) {
    // Remover permissões antigas
    await prisma.permissao.deleteMany({
      where: { usuarioId: id }
    })

    // Criar novas permissões
    const novasPermissoes = getPermissoesPadrao(updateData.perfil)
    
    for (const permissao of novasPermissoes) {
      await prisma.permissao.create({
        data: {
          usuarioId: id,
          modulo: permissao.modulo,
          acoes: permissao.acoes
        }
      })
    }
  }

  // Log de auditoria
  logAudit(
    req.user.id,
    'UPDATE',
    'usuarios',
    id,
    usuarioAtual,
    usuarioAtualizado,
    req.ip,
    req.get('User-Agent')
  )

  logger.info(`Usuário ${usuarioAtual.email} atualizado por ${req.user.email}`)

  res.json({
    success: true,
    message: 'Usuário atualizado com sucesso',
    data: { usuario: usuarioAtualizado }
  })
}))

// PUT /api/usuarios/:id/senha - Alterar senha do usuário
router.put('/:id/senha', [
  param('id').isUUID().withMessage('ID deve ser um UUID válido'),
  ...alterarSenhaValidation
], catchAsync(async (req, res) => {
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    throw createValidationError('Dados inválidos para alteração de senha')
  }

  const { id } = req.params
  const { senhaAtual, novaSenha } = req.body

  // Verificar se usuário pode alterar esta senha (própria ou admin)
  if (id !== req.user.id && req.user.perfil !== 'ADMINISTRADOR') {
    throw createValidationError('Você só pode alterar sua própria senha')
  }

  // Buscar usuário
  const usuario = await prisma.usuario.findUnique({
    where: { id }
  })

  if (!usuario) {
    throw createNotFoundError('Usuário')
  }

  // Verificar senha atual (exceto para admin alterando senha de outro usuário)
  if (id === req.user.id) {
    const senhaValida = await bcrypt.compare(senhaAtual, usuario.senha)
    if (!senhaValida) {
      throw createValidationError('Senha atual incorreta')
    }
  }

  // Hash da nova senha
  const novaSenhaHash = await bcrypt.hash(novaSenha, 12)

  // Atualizar senha
  await prisma.usuario.update({
    where: { id },
    data: { senha: novaSenhaHash }
  })

  // Log de auditoria
  logAudit(
    req.user.id,
    'UPDATE',
    'usuarios',
    id,
    { acao: 'alteracao_senha' },
    { acao: 'senha_alterada' },
    req.ip,
    req.get('User-Agent')
  )

  logger.info(`Senha do usuário ${usuario.email} alterada por ${req.user.email}`)

  res.json({
    success: true,
    message: 'Senha alterada com sucesso'
  })
}))

// PUT /api/usuarios/:id/permissoes - Atualizar permissões do usuário
router.put('/:id/permissoes', authorize('ADMINISTRADOR'), [
  param('id').isUUID().withMessage('ID deve ser um UUID válido'),
  ...updatePermissoesValidation
], catchAsync(async (req, res) => {
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    throw createValidationError('Dados inválidos para atualização de permissões')
  }

  const { id } = req.params
  const { permissoes } = req.body

  // Verificar se usuário existe
  const usuario = await prisma.usuario.findUnique({
    where: { id },
    select: { id: true, email: true }
  })

  if (!usuario) {
    throw createNotFoundError('Usuário')
  }

  // Remover permissões antigas
  await prisma.permissao.deleteMany({
    where: { usuarioId: id }
  })

  // Criar novas permissões
  for (const permissao of permissoes) {
    await prisma.permissao.create({
      data: {
        usuarioId: id,
        modulo: permissao.modulo,
        acoes: permissao.acoes
      }
    })
  }

  // Buscar permissões atualizadas
  const permissoesAtualizadas = await prisma.permissao.findMany({
    where: { usuarioId: id },
    select: {
      modulo: true,
      acoes: true
    }
  })

  // Log de auditoria
  logAudit(
    req.user.id,
    'UPDATE',
    'permissoes',
    id,
    null,
    permissoesAtualizadas,
    req.ip,
    req.get('User-Agent')
  )

  logger.info(`Permissões do usuário ${usuario.email} atualizadas por ${req.user.email}`)

  res.json({
    success: true,
    message: 'Permissões atualizadas com sucesso',
    data: { permissoes: permissoesAtualizadas }
  })
}))

// DELETE /api/usuarios/:id - Excluir usuário
router.delete('/:id', authorize('ADMINISTRADOR'), [
  param('id').isUUID().withMessage('ID deve ser um UUID válido')
], catchAsync(async (req, res) => {
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    throw createValidationError('ID inválido')
  }

  const { id } = req.params

  // Verificar se não é o próprio usuário
  if (id === req.user.id) {
    throw createValidationError('Você não pode excluir sua própria conta')
  }

  // Buscar usuário
  const usuario = await prisma.usuario.findUnique({
    where: { id },
    include: {
      processosResponsavel: true,
      pareceresCriados: true,
      conveniosResponsavel: true
    }
  })

  if (!usuario) {
    throw createNotFoundError('Usuário')
  }

  // Verificar se há dependências
  if (usuario.processosResponsavel.length > 0 || 
      usuario.pareceresCriados.length > 0 || 
      usuario.conveniosResponsavel.length > 0) {
    throw createValidationError('Não é possível excluir usuário com processos, pareceres ou convênios vinculados')
  }

  // Excluir usuário (cascade irá remover permissões)
  await prisma.usuario.delete({
    where: { id }
  })

  // Log de auditoria
  logAudit(
    req.user.id,
    'DELETE',
    'usuarios',
    id,
    usuario,
    null,
    req.ip,
    req.get('User-Agent')
  )

  logger.info(`Usuário ${usuario.email} excluído por ${req.user.email}`)

  res.json({
    success: true,
    message: 'Usuário excluído com sucesso'
  })
}))

// GET /api/usuarios/stats/dashboard - Estatísticas de usuários
router.get('/stats/dashboard', authorize('ADMINISTRADOR'), catchAsync(async (req, res) => {
  const [totalUsuarios, porPerfil, usuariosAtivos, ultimosLogins] = await Promise.all([
    // Total de usuários
    prisma.usuario.count(),
    
    // Por perfil
    prisma.usuario.groupBy({
      by: ['perfil'],
      _count: { id: true }
    }),
    
    // Usuários ativos
    prisma.usuario.count({
      where: { ativo: true }
    }),
    
    // Últimos logins
    prisma.usuario.findMany({
      where: {
        ultimoLogin: { not: null }
      },
      select: {
        nome: true,
        email: true,
        ultimoLogin: true
      },
      orderBy: { ultimoLogin: 'desc' },
      take: 10
    })
  ])

  res.json({
    success: true,
    data: {
      totalUsuarios,
      usuariosAtivos,
      usuariosInativos: totalUsuarios - usuariosAtivos,
      porPerfil: porPerfil.map(item => ({
        perfil: item.perfil,
        total: item._count.id
      })),
      ultimosLogins
    }
  })
}))

// Função auxiliar para obter permissões padrão por perfil
function getPermissoesPadrao(perfil) {
  const permissoes = {
    ADMINISTRADOR: [
      { modulo: 'processos', acoes: ['create', 'read', 'update', 'delete'] },
      { modulo: 'pareceres', acoes: ['create', 'read', 'update', 'delete'] },
      { modulo: 'contratos', acoes: ['create', 'read', 'update', 'delete'] },
      { modulo: 'convenios', acoes: ['create', 'read', 'update', 'delete'] },
      { modulo: 'tce', acoes: ['create', 'read', 'update', 'delete'] },
      { modulo: 'documentos', acoes: ['create', 'read', 'update', 'delete'] },
      { modulo: 'usuarios', acoes: ['create', 'read', 'update', 'delete'] },
      { modulo: 'relatorios', acoes: ['read'] },
      { modulo: 'dashboard', acoes: ['read'] }
    ],
    CONTROLADOR: [
      { modulo: 'processos', acoes: ['create', 'read', 'update'] },
      { modulo: 'pareceres', acoes: ['create', 'read', 'update'] },
      { modulo: 'contratos', acoes: ['create', 'read', 'update'] },
      { modulo: 'convenios', acoes: ['create', 'read', 'update'] },
      { modulo: 'tce', acoes: ['create', 'read', 'update'] },
      { modulo: 'documentos', acoes: ['create', 'read', 'update'] },
      { modulo: 'usuarios', acoes: ['read'] },
      { modulo: 'relatorios', acoes: ['read'] },
      { modulo: 'dashboard', acoes: ['read'] }
    ],
    ANALISTA: [
      { modulo: 'processos', acoes: ['read', 'update'] },
      { modulo: 'pareceres', acoes: ['create', 'read', 'update'] },
      { modulo: 'contratos', acoes: ['read', 'update'] },
      { modulo: 'convenios', acoes: ['read', 'update'] },
      { modulo: 'tce', acoes: ['read', 'update'] },
      { modulo: 'documentos', acoes: ['read', 'update'] },
      { modulo: 'relatorios', acoes: ['read'] },
      { modulo: 'dashboard', acoes: ['read'] }
    ],
    CONSULTA: [
      { modulo: 'processos', acoes: ['read'] },
      { modulo: 'pareceres', acoes: ['read'] },
      { modulo: 'contratos', acoes: ['read'] },
      { modulo: 'convenios', acoes: ['read'] },
      { modulo: 'tce', acoes: ['read'] },
      { modulo: 'documentos', acoes: ['read'] },
      { modulo: 'relatorios', acoes: ['read'] },
      { modulo: 'dashboard', acoes: ['read'] }
    ]
  }

  return permissoes[perfil] || []
}

module.exports = router