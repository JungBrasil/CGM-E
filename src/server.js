const express = require('express')
const cors = require('cors')
const helmet = require('helmet')
const compression = require('compression')
const morgan = require('morgan')
const rateLimit = require('express-rate-limit')
const session = require('express-session')
require('dotenv').config()

const { logger } = require('./config/logger')
const { errorHandler } = require('./middleware/errorHandler')
const { authMiddleware } = require('./middleware/auth')

// Importar rotas
const authRoutes = require('./routes/auth')
const usuarioRoutes = require('./routes/usuarios')
const processoRoutes = require('./routes/processos')
const parecerRoutes = require('./routes/pareceres')
const contratoRoutes = require('./routes/contratos')
const convenioRoutes = require('./routes/convenios')
const tceRoutes = require('./routes/tce')
const documentoRoutes = require('./routes/documentos')
const relatorioRoutes = require('./routes/relatorios')
const alertaRoutes = require('./routes/alertas')
const anexoRoutes = require('./routes/anexos')
const dashboardRoutes = require('./routes/dashboard')
const configuracoesRoutes = require('./routes/configuracoes')
const aprovacoesRoutes = require('./routes/aprovacoes')
const responsaveisRoutes = require('./routes/responsaveis')
const secretariasRoutes = require('./routes/secretarias')

const app = express()
const PORT = process.env.PORT || 3000
// Servidor CGM-E - Sistema de Controladoria

// Rate limiting
const limiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW) || 15 * 60 * 1000, // 15 minutos
  max: parseInt(process.env.RATE_LIMIT_MAX) || 100, // máximo 100 requests por janela
  message: {
    error: 'Muitas tentativas. Tente novamente em alguns minutos.',
    code: 'RATE_LIMIT_EXCEEDED'
  },
  standardHeaders: true,
  legacyHeaders: false
})

// Middlewares globais
app.use(helmet())
app.use(compression())
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true
}))
app.use(limiter)
app.use(morgan('combined', { stream: { write: message => logger.info(message.trim()) } }))
app.use(express.json({ limit: '10mb' }))
app.use(express.urlencoded({ extended: true, limit: '10mb' }))

// Configuração de sessão
app.use(session({
  secret: process.env.SESSION_SECRET || 'cgm-e-secret-key',
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: process.env.NODE_ENV === 'production',
    httpOnly: true,
    maxAge: parseInt(process.env.SESSION_TIMEOUT) || 3600000 // 1 hora
  }
}))

// Servir arquivos estáticos (uploads)
app.use('/uploads', express.static('uploads'))

// Health check
app.get('/health', (req, res) => {
  res.json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    version: process.env.npm_package_version || '1.0.0',
    environment: process.env.NODE_ENV || 'development'
  })
})

// Rotas públicas
app.use('/api/auth', authRoutes)

// Middleware de autenticação para rotas protegidas
app.use('/api', authMiddleware)

// Rotas protegidas
app.use('/api/usuarios', usuarioRoutes)
app.use('/api/processos', processoRoutes)
app.use('/api/pareceres', parecerRoutes)
app.use('/api/contratos', contratoRoutes)
app.use('/api/convenios', convenioRoutes)
app.use('/api/tce', tceRoutes)
app.use('/api/documentos', documentoRoutes)
app.use('/api/relatorios', relatorioRoutes)
app.use('/api/alertas', alertaRoutes)
app.use('/api/anexos', anexoRoutes)
app.use('/api/dashboard', dashboardRoutes)
app.use('/api/configuracoes', configuracoesRoutes)
app.use('/api/aprovacoes', aprovacoesRoutes)
app.use('/api/responsaveis', responsaveisRoutes)
app.use('/api/secretarias', secretariasRoutes)

// Rota raiz
app.get('/', (req, res) => {
  res.json({
    message: 'Sistema CGM-E - Controladoria Geral do Município',
    version: '1.0.0',
    status: 'online',
    endpoints: {
      health: '/health',
      api: '/api',
      auth: '/api/auth',
      documentation: 'Consulte o README.md para documentação completa'
    },
    timestamp: new Date().toISOString()
  })
})

// Rota 404
app.use('*', (req, res) => {
  res.status(404).json({
    error: 'Rota não encontrada',
    code: 'ROUTE_NOT_FOUND',
    path: req.originalUrl
  })
})

// Middleware de tratamento de erros
app.use(errorHandler)

// Inicializar servidor
app.listen(PORT, () => {
  logger.info(`🚀 Servidor CGM-E iniciado na porta ${PORT}`)
  logger.info(`📊 Dashboard disponível em: http://localhost:${PORT}/health`)
  logger.info(`🌍 Ambiente: ${process.env.NODE_ENV || 'development'}`)
})

// Tratamento de erros não capturados
process.on('uncaughtException', (error) => {
  logger.error('Erro não capturado:', error)
  process.exit(1)
})

process.on('unhandledRejection', (reason, promise) => {
  logger.error('Promise rejeitada não tratada:', reason)
  process.exit(1)
})

// Graceful shutdown
process.on('SIGTERM', () => {
  logger.info('Recebido SIGTERM. Encerrando servidor graciosamente...')
  process.exit(0)
})

process.on('SIGINT', () => {
  logger.info('Recebido SIGINT. Encerrando servidor graciosamente...')
  process.exit(0)
})

module.exports = app