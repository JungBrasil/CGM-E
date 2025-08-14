const bcrypt = require('bcryptjs');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function testLogin() {
  try {
    const email = 'admin@cgm.gov.br';
    const senha = 'admin123';
    
    console.log('Testando login com:');
    console.log('Email:', email);
    console.log('Senha:', senha);
    
    // Buscar usuário
    const user = await prisma.usuario.findUnique({
      where: { email: email.toLowerCase() }
    });
    
    if (!user) {
      console.log('❌ Usuário não encontrado');
      return;
    }
    
    console.log('✅ Usuário encontrado:', user.nome);
    console.log('Ativo:', user.ativo);
    console.log('Aprovado:', user.aprovado);
    
    // Verificar senha
    const isPasswordValid = await bcrypt.compare(senha, user.senha);
    console.log('Senha válida:', isPasswordValid);
    
    if (isPasswordValid) {
      console.log('✅ Login seria bem-sucedido!');
    } else {
      console.log('❌ Senha incorreta');
    }
    
  } catch (error) {
    console.error('Erro no teste:', error);
  } finally {
    await prisma.$disconnect();
  }
}

testLogin();