const { PrismaClient } = require('@prisma/client')
const { logger } = require('./logger')

// Configuração do Prisma Client
const prisma = new PrismaClient({
  log: [
    {
      emit: 'event',
      level: 'query',
    },
    {
      emit: 'event',
      level: 'error',
    },
    {
      emit: 'event',
      level: 'info',
    },
    {
      emit: 'event',
      level: 'warn',
    },
  ],
})

// Event listeners para logs do Prisma
prisma.$on('query', (e) => {
  if (process.env.NODE_ENV === 'development' && process.env.VERBOSE_LOGGING === 'true') {
    logger.debug(`Query: ${e.query}`)
    logger.debug(`Params: ${e.params}`)
    logger.debug(`Duration: ${e.duration}ms`)
  }
})

prisma.$on('error', (e) => {
  logger.error('Prisma Error:', e)
})

prisma.$on('info', (e) => {
  logger.info('Prisma Info:', e.message)
})

prisma.$on('warn', (e) => {
  logger.warn('Prisma Warning:', e.message)
})

// Função para testar conexão com o banco
const testConnection = async () => {
  try {
    await prisma.$connect()
    logger.info('✅ Conexão com banco de dados estabelecida com sucesso')
    return true
  } catch (error) {
    logger.error('❌ Erro ao conectar com banco de dados:', error)
    return false
  }
}

// Função para desconectar do banco
const disconnect = async () => {
  try {
    await prisma.$disconnect()
    logger.info('🔌 Desconectado do banco de dados')
  } catch (error) {
    logger.error('Erro ao desconectar do banco:', error)
  }
}

// Middleware para transações
const withTransaction = async (callback) => {
  return await prisma.$transaction(async (tx) => {
    return await callback(tx)
  })
}

// Função para executar queries raw com log
const executeRaw = async (query, params = []) => {
  try {
    logger.debug(`Executing raw query: ${query}`)
    const result = await prisma.$executeRaw`${query}`
    logger.debug(`Raw query executed successfully`)
    return result
  } catch (error) {
    logger.error(`Error executing raw query: ${query}`, error)
    throw error
  }
}

// Função para queries de consulta raw
const queryRaw = async (query, params = []) => {
  try {
    logger.debug(`Executing raw query: ${query}`)
    const result = await prisma.$queryRaw`${query}`
    logger.debug(`Raw query executed successfully, returned ${result.length} rows`)
    return result
  } catch (error) {
    logger.error(`Error executing raw query: ${query}`, error)
    throw error
  }
}

// Função para verificar saúde do banco
const healthCheck = async () => {
  try {
    const result = await prisma.$queryRaw`SELECT 1 as health`
    return {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      result: result[0]
    }
  } catch (error) {
    logger.error('Database health check failed:', error)
    return {
      status: 'unhealthy',
      timestamp: new Date().toISOString(),
      error: error.message
    }
  }
}

// Função para obter estatísticas do banco
const getStats = async () => {
  try {
    const stats = await Promise.all([
      prisma.usuario.count(),
      prisma.processo.count(),
      prisma.parecer.count(),
      prisma.contrato.count(),
      prisma.convenio.count(),
      prisma.tCE.count(),
      prisma.documentoOficial.count(),
      prisma.anexo.count(),
      prisma.logAuditoria.count()
    ])

    return {
      usuarios: stats[0],
      processos: stats[1],
      pareceres: stats[2],
      contratos: stats[3],
      convenios: stats[4],
      tces: stats[5],
      documentos: stats[6],
      anexos: stats[7],
      logsAuditoria: stats[8],
      timestamp: new Date().toISOString()
    }
  } catch (error) {
    logger.error('Error getting database stats:', error)
    throw error
  }
}

// Graceful shutdown
process.on('beforeExit', async () => {
  await disconnect()
})

process.on('SIGINT', async () => {
  await disconnect()
  process.exit(0)
})

process.on('SIGTERM', async () => {
  await disconnect()
  process.exit(0)
})

module.exports = {
  prisma,
  testConnection,
  disconnect,
  withTransaction,
  executeRaw,
  queryRaw,
  healthCheck,
  getStats
}