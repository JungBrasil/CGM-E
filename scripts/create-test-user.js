const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function createTestUser() {
  try {
    // Hash da senha 'admin123'
    const hashedPassword = await bcrypt.hash('admin123', 10);
    
    // Criar usuário de teste
    const user = await prisma.usuario.create({
      data: {
        email: 'admin@cgm.gov.br',
        senha: hashedPassword,
        nome: 'Administrador',
        perfil: 'ADMINISTRADOR',
        ativo: true,
        aprovado: true
      }
    });
    
    console.log('Usuário de teste criado com sucesso:');
    console.log('Email: admin@cgm.gov.br');
    console.log('Senha: admin123');
    console.log('Tipo: ADMINISTRADOR');
    
  } catch (error) {
    console.error('Erro ao criar usuário:', error);
  } finally {
    await prisma.$disconnect();
  }
}

createTestUser();