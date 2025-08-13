import React from 'react'
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from './contexts/AuthContext'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import Processos from './pages/Processos'
import Contratos from './pages/Contratos'
import Convenios from './pages/Convenios'
import Pareceres from './pages/Pareceres'
import TCE from './pages/TCE'
import Documentos from './pages/Documentos'
import Usuarios from './pages/Usuarios'
import Relatorios from './pages/Relatorios'
import Configuracoes from './pages/Configuracoes'
import Aprovacoes from './pages/Aprovacoes'
import Layout from './components/Layout'
import ProtectedRoute from './components/ProtectedRoute'
import './App.css'

function App() {
  return (
    <AuthProvider>
      <Router>
        <div className="App">
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/" element={
              <ProtectedRoute>
                <Layout>
                  <Dashboard />
                </Layout>
              </ProtectedRoute>
            } />
            <Route path="/dashboard" element={
              <ProtectedRoute>
                <Layout>
                  <Dashboard />
                </Layout>
              </ProtectedRoute>
            } />
            <Route path="/processos" element={
              <ProtectedRoute>
                <Layout>
                  <Processos />
                </Layout>
              </ProtectedRoute>
            } />
            <Route path="/contratos" element={
              <ProtectedRoute>
                <Layout>
                  <Contratos />
                </Layout>
              </ProtectedRoute>
            } />
            <Route path="/convenios" element={
              <ProtectedRoute>
                <Layout>
                  <Convenios />
                </Layout>
              </ProtectedRoute>
            } />
            <Route path="/pareceres" element={
              <ProtectedRoute>
                <Layout>
                  <Pareceres />
                </Layout>
              </ProtectedRoute>
            } />
            <Route path="/tce" element={
              <ProtectedRoute>
                <Layout>
                  <TCE />
                </Layout>
              </ProtectedRoute>
            } />
            <Route path="/documentos" element={
              <ProtectedRoute>
                <Layout>
                  <Documentos />
                </Layout>
              </ProtectedRoute>
            } />
            <Route path="/usuarios" element={
              <ProtectedRoute>
                <Layout>
                  <Usuarios />
                </Layout>
              </ProtectedRoute>
            } />
            <Route path="/relatorios" element={
              <ProtectedRoute>
                <Layout>
                  <Relatorios />
                </Layout>
              </ProtectedRoute>
            } />
            <Route path="/aprovacoes" element={
              <ProtectedRoute>
                <Layout>
                  <Aprovacoes />
                </Layout>
              </ProtectedRoute>
            } />
            <Route path="/configuracoes" element={
              <ProtectedRoute>
                <Layout>
                  <Configuracoes />
                </Layout>
              </ProtectedRoute>
            } />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </div>
      </Router>
    </AuthProvider>
  )
}

export default App