const express = require('express')
const { query, validationResult } = require('express-validator')
const { prisma } = require('../config/database')
const { logger } = require('../config/logger')
const { catchAsync, createValidationError } = require('../middleware/errorHandler')
const { authorize, authorizeModule } = require('../middleware/auth')

const router = express.Router()

// GET /api/dashboard - Dashboard principal
router.get('/', authorizeModule('dashboard', 'read'), catchAsync(async (req, res) => {
  // Buscar estatísticas gerais
  const [estatisticasGerais, alertasAtivos, atividadeRecente] = await Promise.all([
    obterEstatisticasGerais(),
    obterAlertasAtivos(req.user),
    obterAtividadeRecente()
  ])

  res.json({
    success: true,
    data: {
      estatisticasGerais,
      alertasAtivos,
      atividadeRecente,
      usuario: {
        id: req.user.id,
        nome: req.user.nome,
        perfil: req.user.perfil
      },
      geradoEm: new Date().toISOString()
    }
  })
}))

// GET /api/dashboard/estatisticas - Estatísticas detalhadas
router.get('/estatisticas', authorizeModule('dashboard', 'read'), [
  query('periodo').optional().isIn(['7d', '30d', '90d', '1y']).withMessage('Período deve ser 7d, 30d, 90d ou 1y')
], catchAsync(async (req, res) => {
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    throw createValidationError('Parâmetros inválidos')
  }

  const periodo = req.query.periodo || '30d'
  const dataInicio = obterDataInicio(periodo)

  const [processos, pareceres, contratos, convenios, tces, documentos, usuarios] = await Promise.all([
    obterEstatisticasProcessos(dataInicio),
    obterEstatisticasPareceres(dataInicio),
    obterEstatisticasContratos(dataInicio),
    obterEstatisticasConvenios(dataInicio),
    obterEstatisticasTces(dataInicio),
    obterEstatisticasDocumentos(dataInicio),
    obterEstatisticasUsuarios(dataInicio)
  ])

  res.json({
    success: true,
    data: {
      periodo,
      dataInicio: dataInicio.toISOString(),
      processos,
      pareceres,
      contratos,
      convenios,
      tces,
      documentos,
      usuarios,
      geradoEm: new Date().toISOString()
    }
  })
}))

// GET /api/dashboard/graficos - Dados para gráficos
router.get('/graficos', authorizeModule('dashboard', 'read'), [
  query('tipo').optional().isIn(['processos', 'pareceres', 'contratos', 'convenios', 'tces', 'documentos', 'todos']),
  query('periodo').optional().isIn(['7d', '30d', '90d', '1y']).withMessage('Período deve ser 7d, 30d, 90d ou 1y')
], catchAsync(async (req, res) => {
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    throw createValidationError('Parâmetros inválidos')
  }

  const tipo = req.query.tipo || 'todos'
  const periodo = req.query.periodo || '30d'
  const dataInicio = obterDataInicio(periodo)

  let dadosGraficos = {}

  if (tipo === 'todos' || tipo === 'processos') {
    dadosGraficos.processos = await obterDadosGraficoProcessos(dataInicio)
  }

  if (tipo === 'todos' || tipo === 'pareceres') {
    dadosGraficos.pareceres = await obterDadosGraficoPareceres(dataInicio)
  }

  if (tipo === 'todos' || tipo === 'contratos') {
    dadosGraficos.contratos = await obterDadosGraficoContratos(dataInicio)
  }

  if (tipo === 'todos' || tipo === 'convenios') {
    dadosGraficos.convenios = await obterDadosGraficoConvenios(dataInicio)
  }

  if (tipo === 'todos' || tipo === 'tces') {
    dadosGraficos.tces = await obterDadosGraficoTces(dataInicio)
  }

  if (tipo === 'todos' || tipo === 'documentos') {
    dadosGraficos.documentos = await obterDadosGraficoDocumentos(dataInicio)
  }

  res.json({
    success: true,
    data: {
      tipo,
      periodo,
      dataInicio: dataInicio.toISOString(),
      graficos: dadosGraficos,
      geradoEm: new Date().toISOString()
    }
  })
}))

// GET /api/dashboard/indicadores - Indicadores de performance
router.get('/indicadores', authorizeModule('dashboard', 'read'), catchAsync(async (req, res) => {
  const [indicadores, metas, tendencias] = await Promise.all([
    obterIndicadoresPerformance(),
    obterMetas(),
    obterTendencias()
  ])

  res.json({
    success: true,
    data: {
      indicadores,
      metas,
      tendencias,
      geradoEm: new Date().toISOString()
    }
  })
}))

// GET /api/dashboard/alertas-resumo - Resumo de alertas
router.get('/alertas-resumo', authorizeModule('dashboard', 'read'), catchAsync(async (req, res) => {
  const alertas = await obterResumoAlertas(req.user)

  res.json({
    success: true,
    data: alertas
  })
}))

// GET /api/dashboard/atividade-recente - Atividade recente detalhada
router.get('/atividade-recente', authorizeModule('dashboard', 'read'), [
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limite deve ser entre 1 e 100')
], catchAsync(async (req, res) => {
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    throw createValidationError('Parâmetros inválidos')
  }

  const limit = parseInt(req.query.limit) || 20
  const atividades = await obterAtividadeRecenteDetalhada(limit)

  res.json({
    success: true,
    data: {
      atividades,
      total: atividades.length
    }
  })
}))

// GET /api/dashboard/pendencias - Pendências do usuário
router.get('/pendencias', authorizeModule('dashboard', 'read'), catchAsync(async (req, res) => {
  const pendencias = await obterPendenciasUsuario(req.user)

  res.json({
    success: true,
    data: pendencias
  })
}))

// Funções auxiliares

// Obter estatísticas gerais
async function obterEstatisticasGerais() {
  const [processos, pareceres, contratos, convenios, tces, documentos, usuarios, anexos] = await Promise.all([
    prisma.processo.count(),
    prisma.parecer.count(),
    prisma.contrato.count(),
    prisma.convenio.count(),
    prisma.tce.count(),
    prisma.documentoOficial.count(),
    prisma.usuario.count(),
    prisma.anexo.count()
  ])

  return {
    processos,
    pareceres,
    contratos,
    convenios,
    tces,
    documentos,
    usuarios,
    anexos
  }
}

// Obter alertas ativos
async function obterAlertasAtivos(usuario) {
  const where = {
    ativo: true,
    lido: false
  }

  // Se não for admin, filtrar por usuário
  if (usuario.perfil !== 'ADMINISTRADOR') {
    where.OR = [
      { usuarioId: usuario.id },
      { usuarioId: null }
    ]
  }

  const [total, porPrioridade, recentes] = await Promise.all([
    prisma.alerta.count({ where }),
    
    prisma.alerta.groupBy({
      by: ['prioridade'],
      where,
      _count: { id: true }
    }),
    
    prisma.alerta.findMany({
      where,
      take: 5,
      orderBy: [
        { prioridade: 'desc' },
        { createdAt: 'desc' }
      ],
      select: {
        id: true,
        tipo: true,
        titulo: true,
        prioridade: true,
        createdAt: true
      }
    })
  ])

  return {
    total,
    porPrioridade: porPrioridade.map(item => ({
      prioridade: item.prioridade,
      total: item._count.id
    })),
    recentes
  }
}

// Obter atividade recente
async function obterAtividadeRecente() {
  const logs = await prisma.logAuditoria.findMany({
    take: 10,
    orderBy: { createdAt: 'desc' },
    include: {
      usuario: {
        select: { nome: true, email: true }
      }
    }
  })

  return logs.map(log => ({
    id: log.id,
    acao: log.acao,
    tabela: log.tabela,
    usuario: log.usuario?.nome || 'Sistema',
    createdAt: log.createdAt
  }))
}

// Obter data de início baseada no período
function obterDataInicio(periodo) {
  const agora = new Date()
  
  switch (periodo) {
    case '7d':
      return new Date(agora.getTime() - 7 * 24 * 60 * 60 * 1000)
    case '30d':
      return new Date(agora.getTime() - 30 * 24 * 60 * 60 * 1000)
    case '90d':
      return new Date(agora.getTime() - 90 * 24 * 60 * 60 * 1000)
    case '1y':
      return new Date(agora.getTime() - 365 * 24 * 60 * 60 * 1000)
    default:
      return new Date(agora.getTime() - 30 * 24 * 60 * 60 * 1000)
  }
}

// Estatísticas de processos
async function obterEstatisticasProcessos(dataInicio) {
  const [total, novos, porStatus, porTipo] = await Promise.all([
    prisma.processo.count(),
    
    prisma.processo.count({
      where: { createdAt: { gte: dataInicio } }
    }),
    
    prisma.processo.groupBy({
      by: ['status'],
      _count: { id: true }
    }),
    
    prisma.processo.groupBy({
      by: ['tipo'],
      _count: { id: true }
    })
  ])

  return {
    total,
    novos,
    porStatus: porStatus.map(item => ({ status: item.status, total: item._count.id })),
    porTipo: porTipo.map(item => ({ tipo: item.tipo, total: item._count.id }))
  }
}

// Estatísticas de pareceres
async function obterEstatisticasPareceres(dataInicio) {
  const [total, novos, porStatus, porTipo, porConclusao] = await Promise.all([
    prisma.parecer.count(),
    
    prisma.parecer.count({
      where: { createdAt: { gte: dataInicio } }
    }),
    
    prisma.parecer.groupBy({
      by: ['status'],
      _count: { id: true }
    }),
    
    prisma.parecer.groupBy({
      by: ['tipo'],
      _count: { id: true }
    }),
    
    prisma.parecer.groupBy({
      by: ['conclusao'],
      _count: { id: true },
      where: { conclusao: { not: null } }
    })
  ])

  return {
    total,
    novos,
    porStatus: porStatus.map(item => ({ status: item.status, total: item._count.id })),
    porTipo: porTipo.map(item => ({ tipo: item.tipo, total: item._count.id })),
    porConclusao: porConclusao.map(item => ({ conclusao: item.conclusao, total: item._count.id }))
  }
}

// Estatísticas de contratos
async function obterEstatisticasContratos(dataInicio) {
  const [total, novos, porStatus, valorTotal, valorEmpenhado] = await Promise.all([
    prisma.contrato.count(),
    
    prisma.contrato.count({
      where: { createdAt: { gte: dataInicio } }
    }),
    
    prisma.contrato.groupBy({
      by: ['status'],
      _count: { id: true }
    }),
    
    prisma.contrato.aggregate({
      _sum: { valor: true }
    }),
    
    prisma.empenho.aggregate({
      _sum: { valor: true }
    })
  ])

  return {
    total,
    novos,
    porStatus: porStatus.map(item => ({ status: item.status, total: item._count.id })),
    valorTotal: valorTotal._sum.valor || 0,
    valorEmpenhado: valorEmpenhado._sum.valor || 0
  }
}

// Estatísticas de convênios
async function obterEstatisticasConvenios(dataInicio) {
  const [total, novos, porStatus, valorTotal, valorPrestado] = await Promise.all([
    prisma.convenio.count(),
    
    prisma.convenio.count({
      where: { createdAt: { gte: dataInicio } }
    }),
    
    prisma.convenio.groupBy({
      by: ['status'],
      _count: { id: true }
    }),
    
    prisma.convenio.aggregate({
      _sum: { valor: true }
    }),
    
    prisma.prestacaoContas.aggregate({
      _sum: { valor: true },
      where: { status: 'APROVADA' }
    })
  ])

  return {
    total,
    novos,
    porStatus: porStatus.map(item => ({ status: item.status, total: item._count.id })),
    valorTotal: valorTotal._sum.valor || 0,
    valorPrestado: valorPrestado._sum.valor || 0
  }
}

// Estatísticas de TCEs
async function obterEstatisticasTces(dataInicio) {
  const [total, novos, porStatus, porTipo, valorTotal] = await Promise.all([
    prisma.tce.count(),
    
    prisma.tce.count({
      where: { createdAt: { gte: dataInicio } }
    }),
    
    prisma.tce.groupBy({
      by: ['status'],
      _count: { id: true }
    }),
    
    prisma.tce.groupBy({
      by: ['tipo'],
      _count: { id: true }
    }),
    
    prisma.tce.aggregate({
      _sum: { valorDano: true }
    })
  ])

  return {
    total,
    novos,
    porStatus: porStatus.map(item => ({ status: item.status, total: item._count.id })),
    porTipo: porTipo.map(item => ({ tipo: item.tipo, total: item._count.id })),
    valorTotal: valorTotal._sum.valorDano || 0
  }
}

// Estatísticas de documentos
async function obterEstatisticasDocumentos(dataInicio) {
  const [total, novos, porStatus, porTipo, assinados] = await Promise.all([
    prisma.documentoOficial.count(),
    
    prisma.documentoOficial.count({
      where: { createdAt: { gte: dataInicio } }
    }),
    
    prisma.documentoOficial.groupBy({
      by: ['status'],
      _count: { id: true }
    }),
    
    prisma.documentoOficial.groupBy({
      by: ['tipo'],
      _count: { id: true }
    }),
    
    prisma.documentoOficial.count({
      where: { status: 'ASSINADO' }
    })
  ])

  return {
    total,
    novos,
    porStatus: porStatus.map(item => ({ status: item.status, total: item._count.id })),
    porTipo: porTipo.map(item => ({ tipo: item.tipo, total: item._count.id })),
    assinados
  }
}

// Estatísticas de usuários
async function obterEstatisticasUsuarios(dataInicio) {
  const [total, novos, porPerfil, ativos] = await Promise.all([
    prisma.usuario.count(),
    
    prisma.usuario.count({
      where: { createdAt: { gte: dataInicio } }
    }),
    
    prisma.usuario.groupBy({
      by: ['perfil'],
      _count: { id: true }
    }),
    
    prisma.usuario.count({
      where: { ativo: true }
    })
  ])

  return {
    total,
    novos,
    porPerfil: porPerfil.map(item => ({ perfil: item.perfil, total: item._count.id })),
    ativos
  }
}

// Dados para gráfico de processos
async function obterDadosGraficoProcessos(dataInicio) {
  const dados = await prisma.processo.groupBy({
    by: ['createdAt'],
    where: { createdAt: { gte: dataInicio } },
    _count: { id: true }
  })

  return dados.map(item => ({
    data: item.createdAt.toISOString().split('T')[0],
    total: item._count.id
  }))
}

// Dados para gráfico de pareceres
async function obterDadosGraficoPareceres(dataInicio) {
  const dados = await prisma.parecer.groupBy({
    by: ['createdAt'],
    where: { createdAt: { gte: dataInicio } },
    _count: { id: true }
  })

  return dados.map(item => ({
    data: item.createdAt.toISOString().split('T')[0],
    total: item._count.id
  }))
}

// Dados para gráfico de contratos
async function obterDadosGraficoContratos(dataInicio) {
  const dados = await prisma.contrato.groupBy({
    by: ['createdAt'],
    where: { createdAt: { gte: dataInicio } },
    _count: { id: true },
    _sum: { valor: true }
  })

  return dados.map(item => ({
    data: item.createdAt.toISOString().split('T')[0],
    total: item._count.id,
    valor: item._sum.valor || 0
  }))
}

// Dados para gráfico de convênios
async function obterDadosGraficoConvenios(dataInicio) {
  const dados = await prisma.convenio.groupBy({
    by: ['createdAt'],
    where: { createdAt: { gte: dataInicio } },
    _count: { id: true },
    _sum: { valor: true }
  })

  return dados.map(item => ({
    data: item.createdAt.toISOString().split('T')[0],
    total: item._count.id,
    valor: item._sum.valor || 0
  }))
}

// Dados para gráfico de TCEs
async function obterDadosGraficoTces(dataInicio) {
  const dados = await prisma.tce.groupBy({
    by: ['createdAt'],
    where: { createdAt: { gte: dataInicio } },
    _count: { id: true },
    _sum: { valorDano: true }
  })

  return dados.map(item => ({
    data: item.createdAt.toISOString().split('T')[0],
    total: item._count.id,
    valor: item._sum.valorDano || 0
  }))
}

// Dados para gráfico de documentos
async function obterDadosGraficoDocumentos(dataInicio) {
  const dados = await prisma.documentoOficial.groupBy({
    by: ['createdAt'],
    where: { createdAt: { gte: dataInicio } },
    _count: { id: true }
  })

  return dados.map(item => ({
    data: item.createdAt.toISOString().split('T')[0],
    total: item._count.id
  }))
}

// Obter indicadores de performance
async function obterIndicadoresPerformance() {
  const agora = new Date()
  const inicioMes = new Date(agora.getFullYear(), agora.getMonth(), 1)
  const fimMes = new Date(agora.getFullYear(), agora.getMonth() + 1, 0)

  const [processosFinalizados, pareceresEmitidos, documentosAssinados, tcesJulgados] = await Promise.all([
    prisma.processo.count({
      where: {
        status: 'FINALIZADO',
        updatedAt: { gte: inicioMes, lte: fimMes }
      }
    }),
    
    prisma.parecer.count({
      where: {
        status: 'FINALIZADO',
        updatedAt: { gte: inicioMes, lte: fimMes }
      }
    }),
    
    prisma.documentoOficial.count({
      where: {
        status: 'ASSINADO',
        dataAssinatura: { gte: inicioMes, lte: fimMes }
      }
    }),
    
    prisma.tce.count({
      where: {
        status: 'JULGADO',
        updatedAt: { gte: inicioMes, lte: fimMes }
      }
    })
  ])

  return {
    processosFinalizados,
    pareceresEmitidos,
    documentosAssinados,
    tcesJulgados
  }
}

// Obter metas
async function obterMetas() {
  // Buscar configurações de metas do sistema
  const configuracoes = await prisma.configuracao.findMany({
    where: {
      chave: {
        in: ['meta_processos_mes', 'meta_pareceres_mes', 'meta_documentos_mes']
      }
    }
  })

  const metas = {}
  configuracoes.forEach(config => {
    metas[config.chave] = parseInt(config.valor) || 0
  })

  return metas
}

// Obter tendências
async function obterTendencias() {
  const agora = new Date()
  const mesAtual = new Date(agora.getFullYear(), agora.getMonth(), 1)
  const mesAnterior = new Date(agora.getFullYear(), agora.getMonth() - 1, 1)
  const fimMesAnterior = new Date(agora.getFullYear(), agora.getMonth(), 0)

  const [processosAtual, processosAnterior, pareceresAtual, pareceresAnterior] = await Promise.all([
    prisma.processo.count({
      where: { createdAt: { gte: mesAtual } }
    }),
    
    prisma.processo.count({
      where: {
        createdAt: { gte: mesAnterior, lte: fimMesAnterior }
      }
    }),
    
    prisma.parecer.count({
      where: { createdAt: { gte: mesAtual } }
    }),
    
    prisma.parecer.count({
      where: {
        createdAt: { gte: mesAnterior, lte: fimMesAnterior }
      }
    })
  ])

  return {
    processos: {
      atual: processosAtual,
      anterior: processosAnterior,
      variacao: processosAnterior > 0 ? ((processosAtual - processosAnterior) / processosAnterior * 100).toFixed(1) : 0
    },
    pareceres: {
      atual: pareceresAtual,
      anterior: pareceresAnterior,
      variacao: pareceresAnterior > 0 ? ((pareceresAtual - pareceresAnterior) / pareceresAnterior * 100).toFixed(1) : 0
    }
  }
}

// Obter resumo de alertas
async function obterResumoAlertas(usuario) {
  const where = {
    ativo: true
  }

  if (usuario.perfil !== 'ADMINISTRADOR') {
    where.OR = [
      { usuarioId: usuario.id },
      { usuarioId: null }
    ]
  }

  const [total, naoLidos, criticos, altos] = await Promise.all([
    prisma.alerta.count({ where }),
    
    prisma.alerta.count({
      where: { ...where, lido: false }
    }),
    
    prisma.alerta.count({
      where: { ...where, prioridade: 'CRITICA' }
    }),
    
    prisma.alerta.count({
      where: { ...where, prioridade: 'ALTA' }
    })
  ])

  return {
    total,
    naoLidos,
    criticos,
    altos
  }
}

// Obter atividade recente detalhada
async function obterAtividadeRecenteDetalhada(limit) {
  return await prisma.logAuditoria.findMany({
    take: limit,
    orderBy: { createdAt: 'desc' },
    include: {
      usuario: {
        select: { nome: true, email: true }
      }
    }
  })
}

// Obter pendências do usuário
async function obterPendenciasUsuario(usuario) {
  const [documentosPendentes, alertasNaoLidos, processosAtribuidos] = await Promise.all([
    // Documentos pendentes de assinatura criados pelo usuário
    prisma.documentoOficial.count({
      where: {
        criadorId: usuario.id,
        status: 'PENDENTE_ASSINATURA'
      }
    }),
    
    // Alertas não lidos
    prisma.alerta.count({
      where: {
        OR: [
          { usuarioId: usuario.id },
          { usuarioId: null }
        ],
        lido: false,
        ativo: true
      }
    }),
    
    // Processos em andamento criados pelo usuário
    prisma.processo.count({
      where: {
        criadorId: usuario.id,
        status: 'EM_ANDAMENTO'
      }
    })
  ])

  return {
    documentosPendentes,
    alertasNaoLidos,
    processosAtribuidos
  }
}

module.exports = router