import React from 'react'
import PageTemplate from '../components/PageTemplate'
import { FolderIcon } from '@heroicons/react/24/outline'

const Documentos = () => {
  const documentoCard = (
    <div className="overflow-hidden rounded-md border border-gray-200 bg-white shadow-sm transition-all hover:shadow-md">
      <div className="p-4">
        <h3 className="text-lg font-medium text-gray-900">Ofício #2023/078</h3>
        <p className="mt-1 truncate text-sm text-gray-500">Comunicação Oficial</p>
        <div className="mt-4 flex items-center justify-between">
          <span className="inline-flex rounded-full bg-blue-100 px-2 py-1 text-xs font-semibold text-blue-800">
            PDF
          </span>
          <span className="text-sm text-gray-500">Adicionado: 05/11/2023</span>
        </div>
      </div>
      <div className="bg-gray-50 px-4 py-3">
        <a href="#" className="text-sm font-medium text-blue-600 hover:text-blue-500">
          Visualizar
        </a>
      </div>
    </div>
  )

  return (
    <PageTemplate
      title="Documentos"
      description="Gerencie todos os documentos do sistema"
      buttonText="Upload Documento"
      searchPlaceholder="Buscar documentos..."
      cardExample={documentoCard}
    />
  )
}

export default Documentos