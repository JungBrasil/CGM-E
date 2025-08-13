import React from 'react'
import PageTemplate from '../components/PageTemplate'
import { BuildingLibraryIcon } from '@heroicons/react/24/outline'

const TCE = () => {
  const tceCard = (
    <div className="overflow-hidden rounded-md border border-gray-200 bg-white shadow-sm transition-all hover:shadow-md">
      <div className="p-4">
        <h3 className="text-lg font-medium text-gray-900">Prestação #2023/015</h3>
        <p className="mt-1 truncate text-sm text-gray-500">Prestação de Contas Anual</p>
        <div className="mt-4 flex items-center justify-between">
          <span className="inline-flex rounded-full bg-yellow-100 px-2 py-1 text-xs font-semibold text-yellow-800">
            Em Análise
          </span>
          <span className="text-sm text-gray-500">Prazo: 31/12/2023</span>
        </div>
      </div>
      <div className="bg-gray-50 px-4 py-3">
        <a href="#" className="text-sm font-medium text-blue-600 hover:text-blue-500">
          Ver detalhes
        </a>
      </div>
    </div>
  )

  return (
    <PageTemplate
      title="TCE"
      description="Tribunal de Contas do Estado - Prestações de Contas"
      buttonText="Nova Prestação"
      searchPlaceholder="Buscar prestações..."
      cardExample={tceCard}
    />
  )
}

export default TCE