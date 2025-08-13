const { logger } = require('../config/logger')
const { Prisma } = require('@prisma/client')

// Classe para erros customizados da aplicação
class AppError extends Error {
  constructor(message, statusCode = 500, code = 'INTERNAL_ERROR') {
    super(message)
    this.statusCode = statusCode
    this.code = code
    this.isOperational = true
    
    Error.captureStackTrace(this, this.constructor)
  }
}

// Função para tratar erros do Prisma
const handlePrismaError = (error) => {
  let message = 'Erro interno do servidor'
  let statusCode = 500
  let code = 'DATABASE_ERROR'

  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    switch (error.code) {
      case 'P2002':
        // Violação de constraint única
        const field = error.meta?.target?.[0] || 'campo'
        message = `Já existe um registro com este ${field}`
        statusCode = 409
        code = 'DUPLICATE_ENTRY'
        break
        
      case 'P2025':
        // Registro não encontrado
        message = 'Registro não encontrado'
        statusCode = 404
        code = 'NOT_FOUND'
        break
        
      case 'P2003':
        // Violação de foreign key
        message = 'Operação não permitida: registro está sendo referenciado'
        statusCode = 400
        code = 'FOREIGN_KEY_CONSTRAINT'
        break
        
      case 'P2014':
        // Violação de relação
        message = 'A operação falhou devido a dependências entre registros'
        statusCode = 400
        code = 'RELATION_VIOLATION'
        break
        
      default:
        message = 'Erro na operação do banco de dados'
        statusCode = 500
        code = 'DATABASE_ERROR'
    }
  } else if (error instanceof Prisma.PrismaClientUnknownRequestError) {
    message = 'Erro desconhecido no banco de dados'
    statusCode = 500
    code = 'DATABASE_UNKNOWN_ERROR'
  } else if (error instanceof Prisma.PrismaClientRustPanicError) {
    message = 'Erro crítico no banco de dados'
    statusCode = 500
    code = 'DATABASE_PANIC'
  } else if (error instanceof Prisma.PrismaClientInitializationError) {
    message = 'Erro de conexão com o banco de dados'
    statusCode = 503
    code = 'DATABASE_CONNECTION_ERROR'
  } else if (error instanceof Prisma.PrismaClientValidationError) {
    message = 'Dados inválidos fornecidos'
    statusCode = 400
    code = 'VALIDATION_ERROR'
  }

  return new AppError(message, statusCode, code)
}

// Função para tratar erros de validação
const handleValidationError = (error) => {
  if (error.name === 'ValidationError') {
    const errors = Object.values(error.errors).map(err => err.message)
    const message = `Dados inválidos: ${errors.join(', ')}`
    return new AppError(message, 400, 'VALIDATION_ERROR')
  }
  return error
}

// Função para tratar erros de JWT
const handleJWTError = (error) => {
  if (error.name === 'JsonWebTokenError') {
    return new AppError('Token inválido', 401, 'INVALID_TOKEN')
  }
  if (error.name === 'TokenExpiredError') {
    return new AppError('Token expirado', 401, 'EXPIRED_TOKEN')
  }
  return error
}

// Função para enviar erro em desenvolvimento
const sendErrorDev = (err, res) => {
  res.status(err.statusCode || 500).json({
    status: 'error',
    error: err,
    message: err.message,
    code: err.code || 'INTERNAL_ERROR',
    stack: err.stack,
    timestamp: new Date().toISOString()
  })
}

// Função para enviar erro em produção
const sendErrorProd = (err, res) => {
  // Erro operacional: enviar mensagem para o cliente
  if (err.isOperational) {
    res.status(err.statusCode).json({
      status: 'error',
      message: err.message,
      code: err.code,
      timestamp: new Date().toISOString()
    })
  } else {
    // Erro de programação: não vazar detalhes para o cliente
    logger.error('ERROR:', err)
    
    res.status(500).json({
      status: 'error',
      message: 'Algo deu errado!',
      code: 'INTERNAL_ERROR',
      timestamp: new Date().toISOString()
    })
  }
}

// Middleware principal de tratamento de erros
const errorHandler = (err, req, res, next) => {
  let error = { ...err }
  error.message = err.message

  // Log do erro
  logger.error('Error Handler:', {
    message: err.message,
    stack: err.stack,
    url: req.originalUrl,
    method: req.method,
    ip: req.ip,
    userAgent: req.get('User-Agent'),
    userId: req.user?.id || 'anonymous'
  })

  // Tratar diferentes tipos de erro
  if (err instanceof Prisma.PrismaClientKnownRequestError ||
      err instanceof Prisma.PrismaClientUnknownRequestError ||
      err instanceof Prisma.PrismaClientRustPanicError ||
      err instanceof Prisma.PrismaClientInitializationError ||
      err instanceof Prisma.PrismaClientValidationError) {
    error = handlePrismaError(err)
  }

  error = handleValidationError(error)
  error = handleJWTError(error)

  // Enviar resposta baseada no ambiente
  if (process.env.NODE_ENV === 'development') {
    sendErrorDev(error, res)
  } else {
    sendErrorProd(error, res)
  }
}

// Middleware para capturar erros assíncronos
const catchAsync = (fn) => {
  return (req, res, next) => {
    fn(req, res, next).catch(next)
  }
}

// Middleware para tratar rotas não encontradas
const notFound = (req, res, next) => {
  const err = new AppError(`Rota ${req.originalUrl} não encontrada`, 404, 'ROUTE_NOT_FOUND')
  next(err)
}

// Função para criar erros de validação
const createValidationError = (message, field = null) => {
  const errorMessage = field ? `${field}: ${message}` : message
  return new AppError(errorMessage, 400, 'VALIDATION_ERROR')
}

// Função para criar erros de autorização
const createAuthError = (message = 'Não autorizado') => {
  return new AppError(message, 401, 'UNAUTHORIZED')
}

// Função para criar erros de permissão
const createForbiddenError = (message = 'Acesso negado') => {
  return new AppError(message, 403, 'FORBIDDEN')
}

// Função para criar erros de não encontrado
const createNotFoundError = (resource = 'Recurso') => {
  return new AppError(`${resource} não encontrado`, 404, 'NOT_FOUND')
}

module.exports = {
  AppError,
  errorHandler,
  catchAsync,
  notFound,
  createValidationError,
  createAuthError,
  createForbiddenError,
  createNotFoundError
}