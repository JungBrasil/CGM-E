const winston = require('winston')
const DailyRotateFile = require('winston-daily-rotate-file')
const path = require('path')

// Criar diretório de logs se não existir
const fs = require('fs')
const logDir = 'logs'
if (!fs.existsSync(logDir)) {
  fs.mkdirSync(logDir)
}

// Configuração de formato personalizado
const customFormat = winston.format.combine(
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  winston.format.errors({ stack: true }),
  winston.format.printf(({ timestamp, level, message, stack }) => {
    return `${timestamp} [${level.toUpperCase()}]: ${stack || message}`
  })
)

// Configuração de rotação diária para logs de aplicação
const dailyRotateFileTransport = new DailyRotateFile({
  filename: path.join(logDir, 'cgm-e-%DATE%.log'),
  datePattern: 'YYYY-MM-DD',
  zippedArchive: true,
  maxSize: '20m',
  maxFiles: '30d',
  format: customFormat
})

// Configuração de rotação diária para logs de erro
const errorRotateFileTransport = new DailyRotateFile({
  filename: path.join(logDir, 'cgm-e-error-%DATE%.log'),
  datePattern: 'YYYY-MM-DD',
  zippedArchive: true,
  maxSize: '20m',
  maxFiles: '30d',
  level: 'error',
  format: customFormat
})

// Configuração do logger principal
const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: customFormat,
  defaultMeta: { service: 'cgm-e-api' },
  transports: [
    dailyRotateFileTransport,
    errorRotateFileTransport
  ]
})

// Em desenvolvimento, também logar no console
if (process.env.NODE_ENV !== 'production') {
  logger.add(new winston.transports.Console({
    format: winston.format.combine(
      winston.format.colorize(),
      winston.format.simple()
    )
  }))
}

// Logger específico para auditoria
const auditLogger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json()
  ),
  defaultMeta: { service: 'cgm-e-audit' },
  transports: [
    new DailyRotateFile({
      filename: path.join(logDir, 'audit-%DATE%.log'),
      datePattern: 'YYYY-MM-DD',
      zippedArchive: true,
      maxSize: '20m',
      maxFiles: '90d' // Manter logs de auditoria por 90 dias
    })
  ]
})

// Logger específico para segurança
const securityLogger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json()
  ),
  defaultMeta: { service: 'cgm-e-security' },
  transports: [
    new DailyRotateFile({
      filename: path.join(logDir, 'security-%DATE%.log'),
      datePattern: 'YYYY-MM-DD',
      zippedArchive: true,
      maxSize: '20m',
      maxFiles: '365d' // Manter logs de segurança por 1 ano
    })
  ]
})

// Função para logar ações de auditoria
const logAudit = (userId, action, table, recordId, oldData = null, newData = null, ip = null, userAgent = null) => {
  const auditData = {
    userId,
    action,
    table,
    recordId,
    oldData,
    newData,
    ip,
    userAgent,
    timestamp: new Date().toISOString()
  }
  
  auditLogger.info('Audit Log', auditData)
  
  // Também logar no logger principal para debug
  logger.debug(`Audit: ${action} on ${table}:${recordId} by user ${userId}`)
}

// Função para logar eventos de segurança
const logSecurity = (event, userId = null, ip = null, userAgent = null, details = {}) => {
  const securityData = {
    event,
    userId,
    ip,
    userAgent,
    details,
    timestamp: new Date().toISOString()
  }
  
  securityLogger.info('Security Event', securityData)
  
  // Também logar no logger principal
  logger.warn(`Security: ${event} - User: ${userId} - IP: ${ip}`)
}

// Middleware para capturar informações de request
const requestLogger = (req, res, next) => {
  const start = Date.now()
  
  res.on('finish', () => {
    const duration = Date.now() - start
    const logData = {
      method: req.method,
      url: req.originalUrl,
      status: res.statusCode,
      duration: `${duration}ms`,
      ip: req.ip || req.connection.remoteAddress,
      userAgent: req.get('User-Agent'),
      userId: req.user?.id || 'anonymous'
    }
    
    if (res.statusCode >= 400) {
      logger.warn('HTTP Request Error', logData)
    } else {
      logger.info('HTTP Request', logData)
    }
  })
  
  next()
}

module.exports = {
  logger,
  auditLogger,
  securityLogger,
  logAudit,
  logSecurity,
  requestLogger
}