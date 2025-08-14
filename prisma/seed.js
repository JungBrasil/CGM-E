const { PrismaClient } = require('@prisma/client')
const bcrypt = require('bcryptjs')

const prisma = new PrismaClient()

async function main() {
  console.log('🌱 Iniciando seed do banco de dados...')

  // Limpar dados existentes (cuidado em produção!)
  console.log('🧹 Limpando dados existentes...')
  
  // Deletar na ordem correta para evitar constraint violations
  await prisma.processoSecretaria.deleteMany()
  await prisma.processo.deleteMany()
  await prisma.usuario.deleteMany()
  await prisma.secretaria.deleteMany()
  await prisma.responsavel.deleteMany()
  await prisma.modalidadeLicitacao.deleteMany()
  await prisma.fiscal.deleteMany()
  await prisma.legislacao.deleteMany()
  await prisma.origemProcesso.deleteMany()
  await prisma.numeracaoAutomatica.deleteMany()
  await prisma.configuracao.deleteMany()

  // Criar usuários padrão
  console.log('👥 Criando usuários padrão...')
  
  const senhaHash = await bcrypt.hash('123456', 10)
  
  const admin = await prisma.usuario.create({
    data: {
      nome: 'Administrador do Sistema',
      email: 'admin@cgm.gov.br',
      senha: senhaHash,
      perfil: 'ADMINISTRADOR',
      setor: 'Controladoria Geral',
      ativo: true,
      aprovado: true,
      dataAprovacao: new Date()
    }
  })

  const controlador = await prisma.usuario.create({
    data: {
      nome: 'João Silva - Controlador',
      email: 'controlador@cgm.gov.br',
      senha: senhaHash,
      perfil: 'CONTROLADOR',
      setor: 'Controladoria Geral',
      ativo: true,
      aprovado: true,
      dataAprovacao: new Date()
    }
  })

  const auditor = await prisma.usuario.create({
    data: {
      nome: 'Maria Santos - Auditora',
      email: 'auditor@cgm.gov.br',
      senha: senhaHash,
      perfil: 'AUDITOR',
      setor: 'Auditoria Interna',
      ativo: true,
      aprovado: false
    }
  })

  const usuario = await prisma.usuario.create({
    data: {
      nome: 'Carlos Oliveira - Usuário',
      email: 'usuario@cgm.gov.br',
      senha: senhaHash,
      perfil: 'USUARIO',
      setor: 'Secretaria Municipal',
      ativo: true
    }
  })

  console.log('✅ Usuários criados:')
  console.log(`   - Admin: ${admin.email} (senha: 123456)`)
  console.log(`   - Controlador: ${controlador.email} (senha: 123456)`)
  console.log(`   - Auditor: ${auditor.email} (senha: 123456)`)
  console.log(`   - Usuário: ${usuario.email} (senha: 123456)`)

  // Criar alguns processos de exemplo
  console.log('📋 Criando processos de exemplo...')
  
  await prisma.processo.create({
    data: {
      numero: '001',
      ano: 2024,
      objeto: 'Licitação para aquisição de equipamentos de informática para modernização do parque tecnológico',
      setor: 'Tecnologia da Informação',
      origem: 'Secretaria de Administração',
      status: 'ABERTO',
      responsavelId: admin.id,
      dataAbertura: new Date('2024-01-15'),
      dataLimite: new Date('2024-12-31')
    }
  })

  await prisma.processo.create({
    data: {
      numero: '002',
      ano: 2024,
      objeto: 'Análise de prestação de contas do Convênio 001/2023 para execução de obras públicas',
      setor: 'Controladoria Geral',
      origem: 'Secretaria de Obras',
      status: 'EM_ANALISE',
      responsavelId: controlador.id,
      dataAbertura: new Date('2024-02-01')
    }
  })

  await prisma.processo.create({
    data: {
      numero: '003',
      ano: 2024,
      objeto: 'Auditoria em contratos de terceirização de serviços de limpeza e conservação',
      setor: 'Auditoria Interna',
      origem: 'Controladoria Geral',
      status: 'EM_ANALISE',
      responsavelId: auditor.id,
      dataAbertura: new Date('2024-03-01'),
      dataLimite: new Date('2024-11-30')
    }
  })

  console.log('✅ Seed concluído com sucesso!')
  console.log('\n🔐 Credenciais de acesso:')
  console.log('   Email: admin@cgm.gov.br')
  console.log('   Senha: 123456')
}

main()
  .catch((e) => {
    console.error('❌ Erro durante o seed:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })