const { PrismaClient } = require('@prisma/client')
const { execSync } = require('child_process')
const fs = require('fs')
const path = require('path')

// Função para executar a migração
async function executeMigration() {
  try {
    console.log('Iniciando migração das tabelas de configuração...')
    
    // Copiar o conteúdo do schema-config.prisma para o schema.prisma
    const schemaPath = path.join(__dirname, 'schema.prisma')
    const configSchemaPath = path.join(__dirname, 'schema-config.prisma')
    
    // Ler o conteúdo dos arquivos
    const mainSchema = fs.readFileSync(schemaPath, 'utf8')
    const configSchema = fs.readFileSync(configSchemaPath, 'utf8')
    
    // Verificar se os modelos já existem no schema principal
    if (mainSchema.includes('model OrigemProcesso') || 
        mainSchema.includes('model Legislacao') || 
        mainSchema.includes('model Fiscal') || 
        mainSchema.includes('model ModalidadeLicitacao')) {
      console.log('Os modelos de configuração já existem no schema principal.')
      return
    }
    
    // Adicionar os modelos de configuração ao schema principal
    const updatedSchema = mainSchema + '\n' + configSchema
    fs.writeFileSync(schemaPath, updatedSchema, 'utf8')
    
    // Executar o comando de migração do Prisma
    console.log('Gerando migração...')
    execSync('npx prisma migrate dev --name add_config_tables', { stdio: 'inherit' })
    
    console.log('Migração concluída com sucesso!')
  } catch (error) {
    console.error('Erro ao executar migração:', error)
    process.exit(1)
  }
}

// Executar a migração
executeMigration()