const { PrismaClient } = require('@prisma/client')

const prisma = new PrismaClient()

async function getUserUUID() {
  try {
    const users = await prisma.usuario.findMany({
      select: {
        id: true,
        nome: true,
        email: true,
        perfil: true
      },
      take: 5
    })
    
    console.log('Usuários encontrados:')
    users.forEach(user => {
      console.log(`ID: ${user.id}, Nome: ${user.nome}, Email: ${user.email}, Perfil: ${user.perfil}`)
    })
    
    if (users.length > 0) {
      console.log(`\nUUID para usar como responsável: ${users[0].id}`)
    } else {
      console.log('Nenhum usuário encontrado')
    }
  } catch (error) {
    console.error('Erro:', error)
  } finally {
    await prisma.$disconnect()
  }
}

getUserUUID()