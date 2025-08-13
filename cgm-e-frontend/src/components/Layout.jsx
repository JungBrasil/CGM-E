import React, { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import {
  HomeIcon,
  DocumentTextIcon,
  ClipboardDocumentListIcon,
  DocumentIcon,
  DocumentCheckIcon,
  BuildingLibraryIcon,
  FolderIcon,
  UsersIcon,
  ChartBarIcon,
  Bars3Icon,
  XMarkIcon,
  ArrowRightOnRectangleIcon,
  UserCircleIcon,
  Cog6ToothIcon,
  CheckCircleIcon
} from '@heroicons/react/24/outline'

const Layout = ({ children }) => {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const { user, logout } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()

  const baseNavigation = [
    { name: 'Dashboard', href: '/dashboard', icon: HomeIcon },
    { name: 'Processos', href: '/processos', icon: DocumentTextIcon },
    { name: 'Contratos', href: '/contratos', icon: ClipboardDocumentListIcon },
    { name: 'Convênios', href: '/convenios', icon: DocumentIcon },
    { name: 'Pareceres', href: '/pareceres', icon: DocumentCheckIcon },
    { name: 'TCE', href: '/tce', icon: BuildingLibraryIcon },
    { name: 'Documentos', href: '/documentos', icon: FolderIcon },
    { name: 'Usuários', href: '/usuarios', icon: UsersIcon },
    { name: 'Relatórios', href: '/relatorios', icon: ChartBarIcon },
  ]

  // Adicionar Aprovações apenas para ADMINISTRADOR e CONTROLADOR
  const navigation = [...baseNavigation]
  if (user && ['ADMINISTRADOR', 'CONTROLADOR'].includes(user.perfil)) {
    navigation.push({ name: 'Aprovações', href: '/aprovacoes', icon: CheckCircleIcon })
  }
  navigation.push({ name: 'Configurações', href: '/configuracoes', icon: Cog6ToothIcon })

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Sidebar para mobile */}
      <div className={`fixed inset-0 z-50 lg:hidden ${sidebarOpen ? 'block' : 'hidden'}`}>
        <div className="fixed inset-0 bg-gray-600 bg-opacity-75" onClick={() => setSidebarOpen(false)}></div>
        <div className="fixed inset-y-0 left-0 flex w-64 flex-col bg-white">
          <div className="flex h-16 items-center justify-between px-4">
            <h1 className="text-xl font-bold text-gray-900">CGM-E</h1>
            <button
              onClick={() => setSidebarOpen(false)}
              className="text-gray-400 hover:text-gray-600"
            >
              <XMarkIcon className="h-6 w-6" />
            </button>
          </div>
          <nav className="flex-1 space-y-1 px-2 py-4 overflow-y-auto">
            {navigation.map((item) => {
              const isActive = location.pathname === item.href
              return (
                <Link
                  key={item.name}
                  to={item.href}
                  className={`group flex items-center px-2 py-2 text-sm font-medium rounded-md ${
                    isActive
                      ? 'bg-blue-100 text-blue-900'
                      : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                  }`}
                  onClick={() => setSidebarOpen(false)}
                >
                  <item.icon className="mr-3 h-5 w-5" />
                  {item.name}
                </Link>
              )
            })}
          </nav>
        </div>
      </div>

      {/* Sidebar para desktop */}
      <div className="hidden lg:fixed lg:inset-y-0 lg:flex lg:w-64 lg:flex-col">
        <div className="flex flex-col flex-grow bg-white border-r border-gray-200">
          <div className="flex h-16 items-center px-4">
            <h1 className="text-xl font-bold text-gray-900">CGM-E</h1>
          </div>
          <nav className="flex-1 space-y-1 px-2 py-4 overflow-y-auto">
            {navigation.map((item) => {
              const isActive = location.pathname === item.href
              return (
                <Link
                  key={item.name}
                  to={item.href}
                  className={`group flex items-center px-2 py-2 text-sm font-medium rounded-md ${
                    isActive
                      ? 'bg-blue-100 text-blue-900'
                      : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                  }`}
                >
                  <item.icon className="mr-3 h-5 w-5" />
                  {item.name}
                </Link>
              )
            })}
          </nav>
          <div className="border-t border-gray-200 p-4">
            <div className="flex items-center">
              <UserCircleIcon className="h-8 w-8 text-gray-400" />
              <div className="ml-3">
                <p className="text-sm font-medium text-gray-700">Usuário do Sistema</p>
                <p className="text-xs text-gray-500">Acesso sem login</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Conteúdo principal */}
      <div className="lg:pl-64 flex flex-col min-h-screen">
        {/* Header */}
        <div className="sticky top-0 z-40 bg-white shadow-sm border-b border-gray-200">
          <div className="flex h-16 items-center justify-between px-4 sm:px-6 lg:px-8">
            <button
              onClick={() => setSidebarOpen(true)}
              className="text-gray-500 hover:text-gray-600 lg:hidden"
            >
              <Bars3Icon className="h-6 w-6" />
            </button>
            <div className="flex items-center space-x-4">
              <span className="text-sm text-gray-500">
                Bem-vindo ao Sistema CGM-E
              </span>
            </div>
          </div>
        </div>

        {/* Conteúdo da página */}
        <main className="flex-1 py-6 overflow-x-auto">
          <div className="mx-auto w-full px-4 sm:px-6 lg:px-8">
            {children}
          </div>
        </main>

        {/* Footer */}
        <footer className="bg-white border-t border-gray-200 py-4">
          <div className="mx-auto px-4 sm:px-6 lg:px-8">
            <p className="text-center text-xs text-gray-500">
              © {new Date().getFullYear()} CGM-E - Controladoria Geral do Município
            </p>
          </div>
        </footer>
      </div>
    </div>
  )
}

export default Layout