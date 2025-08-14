const express = require('express')
const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')
const { body, validationResult } = require('express-validator')
const rateLimit = require('express-rate-limit')

const { prisma } = require('../config/database')
const { logger, logSecurity, logAudit } = require('../config/logger')
const { catchAsync, createValidationError, createAuthError } = require('../middleware/errorHandler')
const { authMiddleware } = require('../middleware/auth')

const router = express.Router()

// Rate limiting específico para login (temporariamente relaxado para desenvolvimento)
const loginLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minuto
  max: 50, // máximo 50 tentativas por IP
  message: {
    error: 'Muitas tentativas de login. Tente novamente em 1 minuto.',
    code: 'LOGIN_RATE_LIMIT_EXCEEDED'
  },
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true
})

// Validações para login
const loginValidation = [
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Email deve ser válido'),
  body('senha')
    .isLength({ min: 6 })
    .withMessage('Senha deve ter pelo menos 6 caracteres')
]

// Validações para alteração de senha
const changePasswordValidation = [
  body('senhaAtual')
    .notEmpty()
    .withMessage('Senha atual é obrigatória'),
  body('novaSenha')
    .isLength({ min: 6 })
    .withMessage('Nova senha deve ter pelo menos 6 caracteres'),
  body('confirmarSenha')
    .custom((value, { req }) => {
      if (value !== req.body.novaSenha) {
        throw new Error('Confirmação de senha não confere')
      }
      return true
    })
]

// Função para gerar token JWT
const generateToken = (userId) => {
  return jwt.sign(
    { userId },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '24h' }
  )
}

// Função para gerar refresh token
const generateRefreshToken = (userId) => {
  return jwt.sign(
    { userId, type: 'refresh' },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  )
}

// POST /api/auth/login
router.post('/login', loginLimiter, loginValidation, catchAsync(async (req, res) => {
  // Verificar validações
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    logSecurity('LOGIN_VALIDATION_ERROR', null, req.ip, req.get('User-Agent'), {
      errors: errors.array(),
      email: req.body.email
    })
    throw createValidationError('Dados de login inválidos')
  }

  const { email, senha } = req.body

  // Buscar usuário
  const user = await prisma.usuario.findUnique({
    where: { email: email.toLowerCase() },
    select: {
      id: true,
      nome: true,
      email: true,
      senha: true,
      perfil: true,
      setor: true,
      ativo: true,
      aprovado: true,
      motivoRejeicao: true
    }
  })

  if (!user) {
    logSecurity('LOGIN_USER_NOT_FOUND', null, req.ip, req.get('User-Agent'), { email })
    throw createAuthError('Email ou senha incorretos')
  }

  if (!user.ativo) {
    logSecurity('LOGIN_INACTIVE_USER', user.id, req.ip, req.get('User-Agent'), { email })
    throw createAuthError('Usuário inativo')
  }

  // Verificar senha
  const isPasswordValid = await bcrypt.compare(senha, user.senha)
  if (!isPasswordValid) {
    logSecurity('LOGIN_INVALID_PASSWORD', user.id, req.ip, req.get('User-Agent'), { email })
    throw createAuthError('Email ou senha incorretos')
  }

  // Gerar tokens
  const token = generateToken(user.id)
  const refreshToken = generateRefreshToken(user.id)

  // Log de login bem-sucedido
  logSecurity('LOGIN_SUCCESS', user.id, req.ip, req.get('User-Agent'), { email })
  logAudit(user.id, 'LOGIN', 'usuarios', user.id, null, null, req.ip, req.get('User-Agent'))

  // Atualizar último login
  await prisma.usuario.update({
    where: { id: user.id },
    data: { updatedAt: new Date() }
  })

  // Verificar status de aprovação para usuários não administrativos
  let message = 'Login realizado com sucesso'
  let requiresApproval = false
  
  if (!user.aprovado && !['ADMINISTRADOR', 'CONTROLADOR'].includes(user.perfil)) {
    if (user.motivoRejeicao) {
      message = `Login realizado, mas acesso foi rejeitado. Motivo: ${user.motivoRejeicao}`
    } else {
      message = 'Login realizado. Aguardando aprovação do Controlador Geral para liberar acesso completo.'
    }
    requiresApproval = true
  }

  res.json({
    success: true,
    message,
    data: {
      user: {
        id: user.id,
        nome: user.nome,
        email: user.email,
        perfil: user.perfil,
        setor: user.setor,
        aprovado: user.aprovado,
        motivoRejeicao: user.motivoRejeicao
      },
      token,
      refreshToken,
      expiresIn: process.env.JWT_EXPIRES_IN || '24h',
      requiresApproval
    }
  })
}))

// POST /api/auth/refresh
router.post('/refresh', catchAsync(async (req, res) => {
  const { refreshToken } = req.body

  if (!refreshToken) {
    throw createAuthError('Refresh token não fornecido')
  }

  try {
    const decoded = jwt.verify(refreshToken, process.env.JWT_SECRET)
    
    if (decoded.type !== 'refresh') {
      throw createAuthError('Token inválido')
    }

    // Verificar se o usuário ainda existe e está ativo
    const user = await prisma.usuario.findUnique({
      where: { id: decoded.userId },
      select: { id: true, ativo: true }
    })

    if (!user || !user.ativo) {
      throw createAuthError('Usuário não encontrado ou inativo')
    }

    // Gerar novo token
    const newToken = generateToken(user.id)
    const newRefreshToken = generateRefreshToken(user.id)

    logSecurity('TOKEN_REFRESH', user.id, req.ip, req.get('User-Agent'))

    res.json({
      success: true,
      message: 'Token renovado com sucesso',
      data: {
        token: newToken,
        refreshToken: newRefreshToken,
        expiresIn: process.env.JWT_EXPIRES_IN || '24h'
      }
    })
  } catch (error) {
    logSecurity('TOKEN_REFRESH_ERROR', null, req.ip, req.get('User-Agent'), {
      error: error.message
    })
    throw createAuthError('Refresh token inválido ou expirado')
  }
}))

// POST /api/auth/logout
router.post('/logout', authMiddleware, catchAsync(async (req, res) => {
  logSecurity('LOGOUT', req.user.id, req.ip, req.get('User-Agent'))
  logAudit(req.user.id, 'LOGOUT', 'usuarios', req.user.id, null, null, req.ip, req.get('User-Agent'))

  res.json({
    success: true,
    message: 'Logout realizado com sucesso'
  })
}))

// GET /api/auth/me
router.get('/me', authMiddleware, catchAsync(async (req, res) => {
  const user = await prisma.usuario.findUnique({
    where: { id: req.user.id },
    select: {
      id: true,
      nome: true,
      email: true,
      perfil: true,
      setor: true,
      ativo: true,
      createdAt: true,
      updatedAt: true
    }
  })

  res.json({
    success: true,
    data: { user }
  })
}))

// PUT /api/auth/change-password
router.put('/change-password', authMiddleware, changePasswordValidation, catchAsync(async (req, res) => {
  // Verificar validações
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    throw createValidationError('Dados inválidos para alteração de senha')
  }

  const { senhaAtual, novaSenha } = req.body
  const userId = req.user.id

  // Buscar usuário atual
  const user = await prisma.usuario.findUnique({
    where: { id: userId },
    select: { id: true, senha: true }
  })

  // Verificar senha atual
  const isCurrentPasswordValid = await bcrypt.compare(senhaAtual, user.senha)
  if (!isCurrentPasswordValid) {
    logSecurity('CHANGE_PASSWORD_INVALID_CURRENT', userId, req.ip, req.get('User-Agent'))
    throw createAuthError('Senha atual incorreta')
  }

  // Criptografar nova senha
  const hashedNewPassword = await bcrypt.hash(novaSenha, 12)

  // Atualizar senha
  await prisma.usuario.update({
    where: { id: userId },
    data: { senha: hashedNewPassword }
  })

  logSecurity('PASSWORD_CHANGED', userId, req.ip, req.get('User-Agent'))
  logAudit(userId, 'UPDATE', 'usuarios', userId, null, { action: 'password_change' }, req.ip, req.get('User-Agent'))

  res.json({
    success: true,
    message: 'Senha alterada com sucesso'
  })
}))

// POST /api/auth/forgot-password
router.post('/forgot-password', [
  body('email').isEmail().normalizeEmail().withMessage('Email deve ser válido')
], catchAsync(async (req, res) => {
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    throw createValidationError('Email inválido')
  }

  const { email } = req.body

  // Buscar usuário
  const user = await prisma.usuario.findUnique({
    where: { email: email.toLowerCase() },
    select: { id: true, nome: true, email: true, ativo: true }
  })

  // Sempre retornar sucesso por segurança (não revelar se email existe)
  if (user && user.ativo) {
    // TODO: Implementar envio de email com token de reset
    logSecurity('PASSWORD_RESET_REQUESTED', user.id, req.ip, req.get('User-Agent'), { email })
    
    // Por enquanto, apenas logar a solicitação
    logger.info(`Password reset requested for user ${user.email}`)
  } else {
    logSecurity('PASSWORD_RESET_INVALID_EMAIL', null, req.ip, req.get('User-Agent'), { email })
  }

  res.json({
    success: true,
    message: 'Se o email estiver cadastrado, você receberá instruções para redefinir sua senha'
  })
}))

// GET /api/auth/validate-token
router.get('/validate-token', authMiddleware, catchAsync(async (req, res) => {
  res.json({
    success: true,
    message: 'Token válido',
    data: {
      user: {
        id: req.user.id,
        nome: req.user.nome,
        email: req.user.email,
        perfil: req.user.perfil,
        setor: req.user.setor
      }
    }
  })
}))

module.exports = router