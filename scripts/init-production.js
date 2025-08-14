#!/usr/bin/env node

/**
 * Script de inicialização para produção
 * Verifica e configura o banco de dados na Vercel
 */

const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()

async function initProduction() {
  try {
    console.log('🚀 Iniciando configuração de produção...')
    
    // Verificar conexão com banco
    console.log('📊 Verificando conexão com banco de dados...')
    await prisma.$connect()
    console.log('✅ Conexão com banco estabelecida')
    
    // Verificar se as tabelas existem
    console.log('🔍 Verificando estrutura do banco...')
    const tables = await prisma.$queryRaw`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public'
    `
    
    if (tables.length === 0) {
      console.log('⚠️  Nenhuma tabela encontrada. Execute as migrações:')
      console.log('   npx prisma migrate deploy')
      console.log('   npx prisma db seed')
      process.exit(1)
    }
    
    console.log(`✅ ${tables.length} tabelas encontradas no banco`)
    
    // Verificar se existe usuário admin
    console.log('👤 Verificando usuário administrador...')
    const adminUser = await prisma.usuario.findFirst({
      where: { perfil: 'ADMINISTRADOR' }
    })
    
    if (!adminUser) {
      console.log('⚠️  Nenhum usuário administrador encontrado')
      console.log('   Execute: npx prisma db seed')
    } else {
      console.log('✅ Usuário administrador encontrado')
    }
    
    // Verificar variáveis de ambiente essenciais
    console.log('🔧 Verificando variáveis de ambiente...')
    const requiredEnvs = ['DATABASE_URL', 'JWT_SECRET', 'NODE_ENV']
    const missingEnvs = requiredEnvs.filter(env => !process.env[env])
    
    if (missingEnvs.length > 0) {
      console.log('❌ Variáveis de ambiente faltando:')
      missingEnvs.forEach(env => console.log(`   - ${env}`))
      process.exit(1)
    }
    
    console.log('✅ Todas as variáveis essenciais configuradas')
    
    console.log('🎉 Sistema pronto para produção!')
    
  } catch (error) {
    console.error('❌ Erro na inicialização:', error.message)
    process.exit(1)
  } finally {
    await prisma.$disconnect()
  }
}

// Executar apenas se chamado diretamente
if (require.main === module) {
  initProduction()
}

module.exports = { initProduction }