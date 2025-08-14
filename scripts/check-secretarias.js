const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function checkSecretarias() {
  try {
    const secretarias = await prisma.secretaria.findMany();
    console.log('Secretarias encontradas:', secretarias.length);
    
    if (secretarias.length > 0) {
      secretarias.forEach(s => {
        console.log(`- ${s.nome} (${s.ativo ? 'Ativa' : 'Inativa'})`);
      });
    } else {
      console.log('Nenhuma secretaria encontrada no banco de dados.');
    }
  } catch (error) {
    console.error('Erro ao buscar secretarias:', error);
  } finally {
    await prisma.$disconnect();
  }
}

checkSecretarias();