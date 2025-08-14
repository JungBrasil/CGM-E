const jwt = require('jsonwebtoken')
const { prisma } = require('../config/database')
const { logger, logSecurity } = require('../config/logger')
const { AppError, createAuthError, createForbiddenError } = require('./errorHandler')

// Middleware de autenticação
const authMiddleware = async (req, res, next) => {
  try {
    // Verificar se o token existe
    const authHeader = req.headers.authorization
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      logSecurity('MISSING_TOKEN', null, req.ip, req.get('User-Agent'))
      throw createAuthError('Token de acesso não fornecido')
    }

    // Extrair o token
    const token = authHeader.substring(7)

    // Verificar se é o token de desenvolvimento
    if (process.env.NODE_ENV === 'development' && token === 'token-acesso-sem-login') {
      // Usuário simulado para desenvolvimento
      req.user = {
        id: 'cmebd7olo0000xdxale0j1jco',
        nome: 'Usuário do Sistema',
        email: 'acesso@semlogin.com',
        perfil: 'ADMINISTRADOR',
        setor: 'CONTROLADORIA',
        ativo: true
      }
      logger.debug('Development token accepted')
      return next()
    }

    // Verificar e decodificar o token JWT real
    const decoded = jwt.verify(token, process.env.JWT_SECRET)

    // Buscar o usuário no banco
    const user = await prisma.usuario.findUnique({
      where: { id: decoded.userId },
      select: {
        id: true,
        nome: true,
        email: true,
        perfil: true,
        setor: true,
        ativo: true,
        aprovado: true
      }
    })

    if (!user) {
      logSecurity('USER_NOT_FOUND', decoded.userId, req.ip, req.get('User-Agent'))
      throw createAuthError('Usuário não encontrado')
    }

    if (!user.ativo) {
      logSecurity('INACTIVE_USER_ACCESS', user.id, req.ip, req.get('User-Agent'))
      throw createAuthError('Usuário inativo')
    }

    // Verificar se o usuário está aprovado (exceto para ADMINISTRADOR e CONTROLADOR)
    if (!user.aprovado && !['ADMINISTRADOR', 'CONTROLADOR'].includes(user.perfil)) {
      logSecurity('UNAPPROVED_USER_ACCESS', user.id, req.ip, req.get('User-Agent'))
      throw createAuthError('Usuário aguardando aprovação do Controlador Geral')
    }

    // Adicionar usuário ao request
    req.user = user
    
    // Log de acesso bem-sucedido
    logger.debug(`User ${user.email} authenticated successfully`)
    
    next()
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError) {
      logSecurity('INVALID_TOKEN', null, req.ip, req.get('User-Agent'), { error: error.message })
      return next(createAuthError('Token inválido'))
    }
    if (error instanceof jwt.TokenExpiredError) {
      logSecurity('EXPIRED_TOKEN', null, req.ip, req.get('User-Agent'))
      return next(createAuthError('Token expirado'))
    }
    next(error)
  }
}

// Middleware de autorização por perfil
const authorize = (...allowedProfiles) => {
  return (req, res, next) => {
    if (!req.user) {
      return next(createAuthError('Usuário não autenticado'))
    }

    if (!allowedProfiles.includes(req.user.perfil)) {
      logSecurity('UNAUTHORIZED_ACCESS', req.user.id, req.ip, req.get('User-Agent'), {
        requiredProfiles: allowedProfiles,
        userProfile: req.user.perfil,
        route: req.originalUrl
      })
      return next(createForbiddenError('Perfil de usuário não autorizado para esta operação'))
    }

    next()
  }
}

// Middleware para verificar se o usuário pode acessar apenas seus próprios dados
const authorizeOwnerOrAdmin = (req, res, next) => {
  if (!req.user) {
    return next(createAuthError('Usuário não autenticado'))
  }

  const targetUserId = req.params.userId || req.body.userId
  const isAdmin = req.user.perfil === 'ADMINISTRADOR'
  const isOwner = req.user.id === targetUserId

  if (!isAdmin && !isOwner) {
    logSecurity('UNAUTHORIZED_DATA_ACCESS', req.user.id, req.ip, req.get('User-Agent'), {
      targetUserId,
      route: req.originalUrl
    })
    return next(createForbiddenError('Acesso negado: você só pode acessar seus próprios dados'))
  }

  next()
}

// Middleware para verificar permissões específicas por módulo
const authorizeModule = (module, action = 'read') => {
  return (req, res, next) => {
    if (!req.user) {
      return next(createAuthError('Usuário não autenticado'))
    }

    const { perfil } = req.user
    const permissions = getModulePermissions(perfil, module)

    if (!permissions[action]) {
      logSecurity('MODULE_ACCESS_DENIED', req.user.id, req.ip, req.get('User-Agent'), {
        module,
        action,
        userProfile: perfil,
        route: req.originalUrl
      })
      return next(createForbiddenError(`Acesso negado ao módulo ${module} para ação ${action}`))
    }

    next()
  }
}

// Função para obter permissões por módulo e perfil
const getModulePermissions = (perfil, module) => {
  const permissions = {
    ADMINISTRADOR: {
      processos: { read: true, create: true, update: true, delete: true },
      pareceres: { read: true, create: true, update: true, delete: true },
      contratos: { read: true, create: true, update: true, delete: true },
      convenios: { read: true, create: true, update: true, delete: true },
      tce: { read: true, create: true, update: true, delete: true },
      documentos: { read: true, create: true, update: true, delete: true },
      usuarios: { read: true, create: true, update: true, delete: true },
      relatorios: { read: true, create: true, update: false, delete: false },
      configuracoes: { read: true, create: true, update: true, delete: true }
    },
    CONTROLADOR: {
      processos: { read: true, create: true, update: true, delete: false },
      pareceres: { read: true, create: true, update: true, delete: false },
      contratos: { read: true, create: true, update: true, delete: false },
      convenios: { read: true, create: true, update: true, delete: false },
      tce: { read: true, create: true, update: true, delete: false },
      documentos: { read: true, create: true, update: true, delete: false },
      usuarios: { read: true, create: false, update: false, delete: false },
      relatorios: { read: true, create: true, update: false, delete: false },
      configuracoes: { read: true, create: true, update: true, delete: false }
    },
    ANALISTA: {
      processos: { read: true, create: true, update: true, delete: false },
      pareceres: { read: true, create: true, update: true, delete: false },
      contratos: { read: true, create: true, update: true, delete: false },
      convenios: { read: true, create: true, update: true, delete: false },
      tce: { read: true, create: true, update: true, delete: false },
      documentos: { read: true, create: true, update: true, delete: false },
      usuarios: { read: false, create: false, update: false, delete: false },
      relatorios: { read: true, create: true, update: false, delete: false },
      configuracoes: { read: false, create: false, update: false, delete: false }
    },
    CONSULTA: {
      processos: { read: true, create: false, update: false, delete: false },
      pareceres: { read: true, create: false, update: false, delete: false },
      contratos: { read: true, create: false, update: false, delete: false },
      convenios: { read: true, create: false, update: false, delete: false },
      tce: { read: true, create: false, update: false, delete: false },
      documentos: { read: true, create: false, update: false, delete: false },
      usuarios: { read: false, create: false, update: false, delete: false },
      relatorios: { read: true, create: false, update: false, delete: false },
      configuracoes: { read: false, create: false, update: false, delete: false }
    }
  }

  return permissions[perfil]?.[module] || { read: false, create: false, update: false, delete: false }
}

// Middleware para verificar se o usuário pode assinar documentos
const authorizeDigitalSignature = (req, res, next) => {
  if (!req.user) {
    return next(createAuthError('Usuário não autenticado'))
  }

  const allowedProfiles = ['ADMINISTRADOR', 'CONTROLADOR']
  if (!allowedProfiles.includes(req.user.perfil)) {
    logSecurity('UNAUTHORIZED_SIGNATURE', req.user.id, req.ip, req.get('User-Agent'), {
      route: req.originalUrl
    })
    return next(createForbiddenError('Perfil não autorizado para assinatura digital'))
  }

  next()
}

// Middleware para rate limiting por usuário
const userRateLimit = (maxRequests = 100, windowMs = 15 * 60 * 1000) => {
  const requests = new Map()

  return (req, res, next) => {
    if (!req.user) {
      return next()
    }

    const userId = req.user.id
    const now = Date.now()
    const windowStart = now - windowMs

    // Limpar requests antigos
    if (requests.has(userId)) {
      const userRequests = requests.get(userId).filter(time => time > windowStart)
      requests.set(userId, userRequests)
    } else {
      requests.set(userId, [])
    }

    const userRequests = requests.get(userId)

    if (userRequests.length >= maxRequests) {
      logSecurity('RATE_LIMIT_EXCEEDED', userId, req.ip, req.get('User-Agent'), {
        requests: userRequests.length,
        maxRequests,
        windowMs
      })
      return res.status(429).json({
        error: 'Muitas requisições. Tente novamente em alguns minutos.',
        code: 'RATE_LIMIT_EXCEEDED'
      })
    }

    userRequests.push(now)
    next()
  }
}

module.exports = {
  authMiddleware,
  authorize,
  authorizeOwnerOrAdmin,
  authorizeModule,
  authorizeDigitalSignature,
  userRateLimit,
  getModulePermissions
}