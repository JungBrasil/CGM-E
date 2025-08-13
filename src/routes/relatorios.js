const express = require('express')
const { query, validationResult } = require('express-validator')
const { prisma } = require('../config/database')
const { logger } = require('../config/logger')
const { catchAsync, createValidationError } = require('../middleware/errorHandler')
const { authorize, authorizeModule } = require('../middleware/auth')
const ExcelJS = require('exceljs')
const PDFDocument = require('pdfkit')

const router = express.Router()

// GET /api/relatorios/processos - Relatório de processos
router.get('/processos', authorizeModule('relatorios', 'read'), [
  query('dataInicio').optional().isISO8601().withMessage('Data de início deve ser válida'),
  query('dataFim').optional().isISO8601().withMessage('Data de fim deve ser válida'),
  query('status').optional().isString(),
  query('tipo').optional().isString(),
  query('formato').optional().isIn(['json', 'excel', 'pdf']).withMessage('Formato deve ser json, excel ou pdf')
], catchAsync(async (req, res) => {
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    throw createValidationError('Parâmetros inválidos')
  }

  const {
    dataInicio,
    dataFim,
    status,
    tipo,
    formato = 'json'
  } = req.query

  // Construir filtros
  const where = {}
  
  if (dataInicio || dataFim) {
    where.createdAt = {}
    if (dataInicio) where.createdAt.gte = new Date(dataInicio)
    if (dataFim) where.createdAt.lte = new Date(dataFim)
  }
  
  if (status) where.status = status
  if (tipo) where.tipo = tipo

  // Buscar processos
  const processos = await prisma.processo.findMany({
    where,
    include: {
      criador: {
        select: { nome: true, email: true }
      },
      pareceres: {
        select: {
          id: true,
          numero: true,
          tipo: true,
          conclusao: true,
          createdAt: true
        }
      },
      contratos: {
        select: {
          id: true,
          numero: true,
          objeto: true,
          valor: true,
          status: true
        }
      },
      convenios: {
        select: {
          id: true,
          numero: true,
          objeto: true,
          valor: true,
          status: true
        }
      }
    },
    orderBy: { createdAt: 'desc' }
  })

  // Estatísticas
  const stats = {
    total: processos.length,
    porStatus: {},
    porTipo: {},
    comPareceres: processos.filter(p => p.pareceres.length > 0).length,
    comContratos: processos.filter(p => p.contratos.length > 0).length,
    comConvenios: processos.filter(p => p.convenios.length > 0).length
  }

  // Contar por status e tipo
  processos.forEach(processo => {
    stats.porStatus[processo.status] = (stats.porStatus[processo.status] || 0) + 1
    stats.porTipo[processo.tipo] = (stats.porTipo[processo.tipo] || 0) + 1
  })

  if (formato === 'json') {
    res.json({
      success: true,
      data: {
        processos,
        estatisticas: stats,
        filtros: { dataInicio, dataFim, status, tipo },
        geradoEm: new Date().toISOString()
      }
    })
  } else if (formato === 'excel') {
    await gerarRelatorioExcel(res, 'Relatório de Processos', processos, stats)
  } else if (formato === 'pdf') {
    await gerarRelatorioPDF(res, 'Relatório de Processos', processos, stats)
  }
}))

// GET /api/relatorios/pareceres - Relatório de pareceres
router.get('/pareceres', authorizeModule('relatorios', 'read'), [
  query('dataInicio').optional().isISO8601().withMessage('Data de início deve ser válida'),
  query('dataFim').optional().isISO8601().withMessage('Data de fim deve ser válida'),
  query('tipo').optional().isString(),
  query('conclusao').optional().isString(),
  query('formato').optional().isIn(['json', 'excel', 'pdf']).withMessage('Formato deve ser json, excel ou pdf')
], catchAsync(async (req, res) => {
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    throw createValidationError('Parâmetros inválidos')
  }

  const {
    dataInicio,
    dataFim,
    tipo,
    conclusao,
    formato = 'json'
  } = req.query

  // Construir filtros
  const where = {}
  
  if (dataInicio || dataFim) {
    where.createdAt = {}
    if (dataInicio) where.createdAt.gte = new Date(dataInicio)
    if (dataFim) where.createdAt.lte = new Date(dataFim)
  }
  
  if (tipo) where.tipo = tipo
  if (conclusao) where.conclusao = conclusao

  // Buscar pareceres
  const pareceres = await prisma.parecer.findMany({
    where,
    include: {
      processo: {
        select: {
          numero: true,
          assunto: true,
          interessado: true
        }
      },
      criador: {
        select: { nome: true, email: true }
      }
    },
    orderBy: { createdAt: 'desc' }
  })

  // Estatísticas
  const stats = {
    total: pareceres.length,
    porTipo: {},
    porConclusao: {},
    finalizados: pareceres.filter(p => p.status === 'FINALIZADO').length,
    emAndamento: pareceres.filter(p => p.status === 'EM_ANDAMENTO').length
  }

  // Contar por tipo e conclusão
  pareceres.forEach(parecer => {
    stats.porTipo[parecer.tipo] = (stats.porTipo[parecer.tipo] || 0) + 1
    if (parecer.conclusao) {
      stats.porConclusao[parecer.conclusao] = (stats.porConclusao[parecer.conclusao] || 0) + 1
    }
  })

  if (formato === 'json') {
    res.json({
      success: true,
      data: {
        pareceres,
        estatisticas: stats,
        filtros: { dataInicio, dataFim, tipo, conclusao },
        geradoEm: new Date().toISOString()
      }
    })
  } else if (formato === 'excel') {
    await gerarRelatorioExcel(res, 'Relatório de Pareceres', pareceres, stats)
  } else if (formato === 'pdf') {
    await gerarRelatorioPDF(res, 'Relatório de Pareceres', pareceres, stats)
  }
}))

// GET /api/relatorios/contratos - Relatório de contratos
router.get('/contratos', authorizeModule('relatorios', 'read'), [
  query('dataInicio').optional().isISO8601().withMessage('Data de início deve ser válida'),
  query('dataFim').optional().isISO8601().withMessage('Data de fim deve ser válida'),
  query('status').optional().isString(),
  query('valorMinimo').optional().isFloat({ min: 0 }),
  query('valorMaximo').optional().isFloat({ min: 0 }),
  query('formato').optional().isIn(['json', 'excel', 'pdf']).withMessage('Formato deve ser json, excel ou pdf')
], catchAsync(async (req, res) => {
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    throw createValidationError('Parâmetros inválidos')
  }

  const {
    dataInicio,
    dataFim,
    status,
    valorMinimo,
    valorMaximo,
    formato = 'json'
  } = req.query

  // Construir filtros
  const where = {}
  
  if (dataInicio || dataFim) {
    where.createdAt = {}
    if (dataInicio) where.createdAt.gte = new Date(dataInicio)
    if (dataFim) where.createdAt.lte = new Date(dataFim)
  }
  
  if (status) where.status = status
  
  if (valorMinimo || valorMaximo) {
    where.valor = {}
    if (valorMinimo) where.valor.gte = parseFloat(valorMinimo)
    if (valorMaximo) where.valor.lte = parseFloat(valorMaximo)
  }

  // Buscar contratos
  const contratos = await prisma.contrato.findMany({
    where,
    include: {
      processo: {
        select: {
          numero: true,
          assunto: true
        }
      },
      criador: {
        select: { nome: true, email: true }
      },
      empenhos: {
        select: {
          numero: true,
          valor: true,
          dataEmpenho: true
        }
      }
    },
    orderBy: { createdAt: 'desc' }
  })

  // Estatísticas
  const stats = {
    total: contratos.length,
    porStatus: {},
    valorTotal: contratos.reduce((sum, c) => sum + c.valor, 0),
    valorEmpenhado: contratos.reduce((sum, c) => sum + c.empenhos.reduce((empSum, e) => empSum + e.valor, 0), 0),
    comEmpenhos: contratos.filter(c => c.empenhos.length > 0).length
  }

  // Contar por status
  contratos.forEach(contrato => {
    stats.porStatus[contrato.status] = (stats.porStatus[contrato.status] || 0) + 1
  })

  if (formato === 'json') {
    res.json({
      success: true,
      data: {
        contratos,
        estatisticas: stats,
        filtros: { dataInicio, dataFim, status, valorMinimo, valorMaximo },
        geradoEm: new Date().toISOString()
      }
    })
  } else if (formato === 'excel') {
    await gerarRelatorioExcel(res, 'Relatório de Contratos', contratos, stats)
  } else if (formato === 'pdf') {
    await gerarRelatorioPDF(res, 'Relatório de Contratos', contratos, stats)
  }
}))

// GET /api/relatorios/convenios - Relatório de convênios
router.get('/convenios', authorizeModule('relatorios', 'read'), [
  query('dataInicio').optional().isISO8601().withMessage('Data de início deve ser válida'),
  query('dataFim').optional().isISO8601().withMessage('Data de fim deve ser válida'),
  query('status').optional().isString(),
  query('valorMinimo').optional().isFloat({ min: 0 }),
  query('valorMaximo').optional().isFloat({ min: 0 }),
  query('formato').optional().isIn(['json', 'excel', 'pdf']).withMessage('Formato deve ser json, excel ou pdf')
], catchAsync(async (req, res) => {
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    throw createValidationError('Parâmetros inválidos')
  }

  const {
    dataInicio,
    dataFim,
    status,
    valorMinimo,
    valorMaximo,
    formato = 'json'
  } = req.query

  // Construir filtros
  const where = {}
  
  if (dataInicio || dataFim) {
    where.createdAt = {}
    if (dataInicio) where.createdAt.gte = new Date(dataInicio)
    if (dataFim) where.createdAt.lte = new Date(dataFim)
  }
  
  if (status) where.status = status
  
  if (valorMinimo || valorMaximo) {
    where.valor = {}
    if (valorMinimo) where.valor.gte = parseFloat(valorMinimo)
    if (valorMaximo) where.valor.lte = parseFloat(valorMaximo)
  }

  // Buscar convênios
  const convenios = await prisma.convenio.findMany({
    where,
    include: {
      processo: {
        select: {
          numero: true,
          assunto: true
        }
      },
      criador: {
        select: { nome: true, email: true }
      },
      prestacoes: {
        select: {
          periodo: true,
          valor: true,
          status: true,
          dataVencimento: true
        }
      }
    },
    orderBy: { createdAt: 'desc' }
  })

  // Estatísticas
  const stats = {
    total: convenios.length,
    porStatus: {},
    valorTotal: convenios.reduce((sum, c) => sum + c.valor, 0),
    valorPrestado: convenios.reduce((sum, c) => sum + c.prestacoes.filter(p => p.status === 'APROVADA').reduce(pSum => pSum + p.valor, 0), 0),
    comPrestacoes: convenios.filter(c => c.prestacoes.length > 0).length
  }

  // Contar por status
  convenios.forEach(convenio => {
    stats.porStatus[convenio.status] = (stats.porStatus[convenio.status] || 0) + 1
  })

  if (formato === 'json') {
    res.json({
      success: true,
      data: {
        convenios,
        estatisticas: stats,
        filtros: { dataInicio, dataFim, status, valorMinimo, valorMaximo },
        geradoEm: new Date().toISOString()
      }
    })
  } else if (formato === 'excel') {
    await gerarRelatorioExcel(res, 'Relatório de Convênios', convenios, stats)
  } else if (formato === 'pdf') {
    await gerarRelatorioPDF(res, 'Relatório de Convênios', convenios, stats)
  }
}))

// GET /api/relatorios/tce - Relatório de TCEs
router.get('/tce', authorizeModule('relatorios', 'read'), [
  query('dataInicio').optional().isISO8601().withMessage('Data de início deve ser válida'),
  query('dataFim').optional().isISO8601().withMessage('Data de fim deve ser válida'),
  query('tipo').optional().isIn(['TCE', 'PA']),
  query('status').optional().isString(),
  query('formato').optional().isIn(['json', 'excel', 'pdf']).withMessage('Formato deve ser json, excel ou pdf')
], catchAsync(async (req, res) => {
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    throw createValidationError('Parâmetros inválidos')
  }

  const {
    dataInicio,
    dataFim,
    tipo,
    status,
    formato = 'json'
  } = req.query

  // Construir filtros
  const where = {}
  
  if (dataInicio || dataFim) {
    where.createdAt = {}
    if (dataInicio) where.createdAt.gte = new Date(dataInicio)
    if (dataFim) where.createdAt.lte = new Date(dataFim)
  }
  
  if (tipo) where.tipo = tipo
  if (status) where.status = status

  // Buscar TCEs
  const tces = await prisma.tce.findMany({
    where,
    include: {
      processo: {
        select: {
          numero: true,
          assunto: true
        }
      },
      criador: {
        select: { nome: true, email: true }
      }
    },
    orderBy: { createdAt: 'desc' }
  })

  // Estatísticas
  const stats = {
    total: tces.length,
    porTipo: {},
    porStatus: {},
    valorTotal: tces.reduce((sum, t) => sum + t.valorDano, 0),
    julgados: tces.filter(t => t.status === 'JULGADO').length,
    aguardandoDefesa: tces.filter(t => t.status === 'AGUARDANDO_DEFESA').length
  }

  // Contar por tipo e status
  tces.forEach(tce => {
    stats.porTipo[tce.tipo] = (stats.porTipo[tce.tipo] || 0) + 1
    stats.porStatus[tce.status] = (stats.porStatus[tce.status] || 0) + 1
  })

  if (formato === 'json') {
    res.json({
      success: true,
      data: {
        tces,
        estatisticas: stats,
        filtros: { dataInicio, dataFim, tipo, status },
        geradoEm: new Date().toISOString()
      }
    })
  } else if (formato === 'excel') {
    await gerarRelatorioExcel(res, 'Relatório de TCEs', tces, stats)
  } else if (formato === 'pdf') {
    await gerarRelatorioPDF(res, 'Relatório de TCEs', tces, stats)
  }
}))

// GET /api/relatorios/documentos - Relatório de documentos oficiais
router.get('/documentos', authorizeModule('relatorios', 'read'), [
  query('dataInicio').optional().isISO8601().withMessage('Data de início deve ser válida'),
  query('dataFim').optional().isISO8601().withMessage('Data de fim deve ser válida'),
  query('tipo').optional().isString(),
  query('status').optional().isString(),
  query('formato').optional().isIn(['json', 'excel', 'pdf']).withMessage('Formato deve ser json, excel ou pdf')
], catchAsync(async (req, res) => {
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    throw createValidationError('Parâmetros inválidos')
  }

  const {
    dataInicio,
    dataFim,
    tipo,
    status,
    formato = 'json'
  } = req.query

  // Construir filtros
  const where = {}
  
  if (dataInicio || dataFim) {
    where.createdAt = {}
    if (dataInicio) where.createdAt.gte = new Date(dataInicio)
    if (dataFim) where.createdAt.lte = new Date(dataFim)
  }
  
  if (tipo) where.tipo = tipo
  if (status) where.status = status

  // Buscar documentos
  const documentos = await prisma.documentoOficial.findMany({
    where,
    include: {
      processo: {
        select: {
          numero: true,
          assunto: true
        }
      },
      criador: {
        select: { nome: true, email: true }
      },
      assinante: {
        select: { nome: true, email: true }
      }
    },
    orderBy: { createdAt: 'desc' }
  })

  // Estatísticas
  const stats = {
    total: documentos.length,
    porTipo: {},
    porStatus: {},
    assinados: documentos.filter(d => d.status === 'ASSINADO').length,
    pendentesAssinatura: documentos.filter(d => d.status === 'PENDENTE_ASSINATURA').length,
    enviados: documentos.filter(d => d.status === 'ENVIADO').length
  }

  // Contar por tipo e status
  documentos.forEach(documento => {
    stats.porTipo[documento.tipo] = (stats.porTipo[documento.tipo] || 0) + 1
    stats.porStatus[documento.status] = (stats.porStatus[documento.status] || 0) + 1
  })

  if (formato === 'json') {
    res.json({
      success: true,
      data: {
        documentos,
        estatisticas: stats,
        filtros: { dataInicio, dataFim, tipo, status },
        geradoEm: new Date().toISOString()
      }
    })
  } else if (formato === 'excel') {
    await gerarRelatorioExcel(res, 'Relatório de Documentos', documentos, stats)
  } else if (formato === 'pdf') {
    await gerarRelatorioPDF(res, 'Relatório de Documentos', documentos, stats)
  }
}))

// GET /api/relatorios/auditoria - Relatório de auditoria
router.get('/auditoria', authorize(['ADMINISTRADOR']), [
  query('dataInicio').optional().isISO8601().withMessage('Data de início deve ser válida'),
  query('dataFim').optional().isISO8601().withMessage('Data de fim deve ser válida'),
  query('acao').optional().isIn(['CREATE', 'READ', 'UPDATE', 'DELETE', 'SIGN']),
  query('tabela').optional().isString(),
  query('usuarioId').optional().isUUID(),
  query('formato').optional().isIn(['json', 'excel', 'pdf']).withMessage('Formato deve ser json, excel ou pdf')
], catchAsync(async (req, res) => {
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    throw createValidationError('Parâmetros inválidos')
  }

  const {
    dataInicio,
    dataFim,
    acao,
    tabela,
    usuarioId,
    formato = 'json'
  } = req.query

  // Construir filtros
  const where = {}
  
  if (dataInicio || dataFim) {
    where.createdAt = {}
    if (dataInicio) where.createdAt.gte = new Date(dataInicio)
    if (dataFim) where.createdAt.lte = new Date(dataFim)
  }
  
  if (acao) where.acao = acao
  if (tabela) where.tabela = tabela
  if (usuarioId) where.usuarioId = usuarioId

  // Buscar logs de auditoria
  const logs = await prisma.logAuditoria.findMany({
    where,
    include: {
      usuario: {
        select: { nome: true, email: true }
      }
    },
    orderBy: { createdAt: 'desc' },
    take: 1000 // Limitar para evitar sobrecarga
  })

  // Estatísticas
  const stats = {
    total: logs.length,
    porAcao: {},
    porTabela: {},
    porUsuario: {},
    porDia: {}
  }

  // Contar por ação, tabela e usuário
  logs.forEach(log => {
    stats.porAcao[log.acao] = (stats.porAcao[log.acao] || 0) + 1
    stats.porTabela[log.tabela] = (stats.porTabela[log.tabela] || 0) + 1
    
    const nomeUsuario = log.usuario?.nome || 'Usuário removido'
    stats.porUsuario[nomeUsuario] = (stats.porUsuario[nomeUsuario] || 0) + 1
    
    const dia = log.createdAt.toISOString().split('T')[0]
    stats.porDia[dia] = (stats.porDia[dia] || 0) + 1
  })

  if (formato === 'json') {
    res.json({
      success: true,
      data: {
        logs,
        estatisticas: stats,
        filtros: { dataInicio, dataFim, acao, tabela, usuarioId },
        geradoEm: new Date().toISOString()
      }
    })
  } else if (formato === 'excel') {
    await gerarRelatorioExcel(res, 'Relatório de Auditoria', logs, stats)
  } else if (formato === 'pdf') {
    await gerarRelatorioPDF(res, 'Relatório de Auditoria', logs, stats)
  }
}))

// GET /api/relatorios/dashboard - Relatório consolidado para dashboard
router.get('/dashboard', authorizeModule('relatorios', 'read'), catchAsync(async (req, res) => {
  const [processos, pareceres, contratos, convenios, tces, documentos, usuarios] = await Promise.all([
    // Estatísticas de processos
    prisma.processo.groupBy({
      by: ['status'],
      _count: { id: true }
    }),
    
    // Estatísticas de pareceres
    prisma.parecer.groupBy({
      by: ['status'],
      _count: { id: true }
    }),
    
    // Estatísticas de contratos
    prisma.contrato.groupBy({
      by: ['status'],
      _count: { id: true }
    }),
    
    // Estatísticas de convênios
    prisma.convenio.groupBy({
      by: ['status'],
      _count: { id: true }
    }),
    
    // Estatísticas de TCEs
    prisma.tce.groupBy({
      by: ['status'],
      _count: { id: true }
    }),
    
    // Estatísticas de documentos
    prisma.documentoOficial.groupBy({
      by: ['status'],
      _count: { id: true }
    }),
    
    // Estatísticas de usuários
    prisma.usuario.groupBy({
      by: ['perfil'],
      _count: { id: true }
    })
  ])

  res.json({
    success: true,
    data: {
      processos: processos.map(item => ({
        status: item.status,
        total: item._count.id
      })),
      pareceres: pareceres.map(item => ({
        status: item.status,
        total: item._count.id
      })),
      contratos: contratos.map(item => ({
        status: item.status,
        total: item._count.id
      })),
      convenios: convenios.map(item => ({
        status: item.status,
        total: item._count.id
      })),
      tces: tces.map(item => ({
        status: item.status,
        total: item._count.id
      })),
      documentos: documentos.map(item => ({
        status: item.status,
        total: item._count.id
      })),
      usuarios: usuarios.map(item => ({
        perfil: item.perfil,
        total: item._count.id
      })),
      geradoEm: new Date().toISOString()
    }
  })
}))

// Função auxiliar para gerar relatório em Excel
async function gerarRelatorioExcel(res, titulo, dados, stats) {
  const workbook = new ExcelJS.Workbook()
  const worksheet = workbook.addWorksheet(titulo)

  // Configurar cabeçalhos
  const headers = Object.keys(dados[0] || {})
  worksheet.addRow(headers)

  // Adicionar dados
  dados.forEach(item => {
    const row = headers.map(header => {
      const value = item[header]
      if (typeof value === 'object' && value !== null) {
        return JSON.stringify(value)
      }
      return value
    })
    worksheet.addRow(row)
  })

  // Adicionar estatísticas em uma nova planilha
  const statsWorksheet = workbook.addWorksheet('Estatísticas')
  Object.entries(stats).forEach(([key, value]) => {
    statsWorksheet.addRow([key, typeof value === 'object' ? JSON.stringify(value) : value])
  })

  // Configurar resposta
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
  res.setHeader('Content-Disposition', `attachment; filename="${titulo.replace(/\s+/g, '_')}.xlsx"`)

  await workbook.xlsx.write(res)
  res.end()
}

// Função auxiliar para gerar relatório em PDF
async function gerarRelatorioPDF(res, titulo, dados, stats) {
  const doc = new PDFDocument()
  
  // Configurar resposta
  res.setHeader('Content-Type', 'application/pdf')
  res.setHeader('Content-Disposition', `attachment; filename="${titulo.replace(/\s+/g, '_')}.pdf"`)
  
  doc.pipe(res)
  
  // Título
  doc.fontSize(20).text(titulo, 50, 50)
  doc.fontSize(12).text(`Gerado em: ${new Date().toLocaleString('pt-BR')}`, 50, 80)
  
  // Estatísticas
  let y = 120
  doc.fontSize(16).text('Estatísticas:', 50, y)
  y += 30
  
  Object.entries(stats).forEach(([key, value]) => {
    doc.fontSize(12).text(`${key}: ${typeof value === 'object' ? JSON.stringify(value) : value}`, 50, y)
    y += 20
  })
  
  // Dados (limitado para evitar PDFs muito grandes)
  y += 30
  doc.fontSize(16).text('Dados (primeiros 50 registros):', 50, y)
  y += 30
  
  dados.slice(0, 50).forEach((item, index) => {
    if (y > 700) {
      doc.addPage()
      y = 50
    }
    
    doc.fontSize(10).text(`${index + 1}. ${JSON.stringify(item).substring(0, 100)}...`, 50, y)
    y += 15
  })
  
  doc.end()
}

module.exports = router