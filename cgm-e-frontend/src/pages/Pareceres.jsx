import React from 'react'
import PageTemplate from '../components/PageTemplate'
import { DocumentCheckIcon } from '@heroicons/react/24/outline'

const Pareceres = () => {
  const parecerCard = (
    <div className="overflow-hidden rounded-md border border-gray-200 bg-white shadow-sm transition-all hover:shadow-md">
      <div className="p-4">
        <h3 className="text-lg font-medium text-gray-900">Parecer #2023/042</h3>
        <p className="mt-1 truncate text-sm text-gray-500">Análise de Contratação de Serviços</p>
        <div className="mt-4 flex items-center justify-between">
          <span className="inline-flex rounded-full bg-green-100 px-2 py-1 text-xs font-semibold text-green-800">
            Aprovado
          </span>
          <span className="text-sm text-gray-500">Emitido em: 10/11/2023</span>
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
      title="Pareceres"
      description="Gerencie todos os pareceres técnicos"
      buttonText="Novo Parecer"
      searchPlaceholder="Buscar pareceres..."
      cardExample={parecerCard}
    />
  )
}

export default Pareceres