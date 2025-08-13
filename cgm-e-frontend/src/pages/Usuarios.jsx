import React from 'react'
import PageTemplate from '../components/PageTemplate'
import { UserIcon } from '@heroicons/react/24/outline'

const Usuarios = () => {
  const usuarioCard = (
    <div className="overflow-hidden rounded-md border border-gray-200 bg-white shadow-sm transition-all hover:shadow-md">
      <div className="p-4">
        <h3 className="text-lg font-medium text-gray-900">João Silva</h3>
        <p className="mt-1 truncate text-sm text-gray-500">joao.silva@prefeitura.gov.br</p>
        <div className="mt-4 flex items-center justify-between">
          <span className="inline-flex rounded-full bg-green-100 px-2 py-1 text-xs font-semibold text-green-800">
            Administrador
          </span>
          <span className="text-sm text-gray-500">Ativo</span>
        </div>
      </div>
      <div className="bg-gray-50 px-4 py-3">
        <a href="#" className="text-sm font-medium text-blue-600 hover:text-blue-500">
          Editar perfil
        </a>
      </div>
    </div>
  )

  return (
    <PageTemplate
      title="Usuários"
      description="Gerencie usuários do sistema"
      buttonText="Novo Usuário"
      searchPlaceholder="Buscar usuários..."
      cardExample={usuarioCard}
    />
  )
}

export default Usuarios