import React, { useState } from 'react'
import { PlusIcon, MagnifyingGlassIcon } from '@heroicons/react/24/outline'

const Contratos = () => {
  const [searchTerm, setSearchTerm] = useState('')

  return (
    <div className="space-y-6">
      <div className="sm:flex sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">Contratos</h1>
          <p className="mt-1 text-sm text-gray-500">Gerencie todos os contratos administrativos</p>
        </div>
        <div className="mt-4 sm:mt-0">
          <button
            type="button"
            className="inline-flex items-center rounded-md bg-blue-600 px-3 py-2 text-sm font-semibold text-white shadow-sm hover:bg-blue-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            <PlusIcon className="-ml-0.5 mr-1.5 h-5 w-5" />
            Novo Contrato
          </button>
        </div>
      </div>
      
      {/* Barra de pesquisa */}
      <div className="relative rounded-md shadow-sm max-w-md">
        <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
          <MagnifyingGlassIcon className="h-5 w-5 text-gray-400" aria-hidden="true" />
        </div>
        <input
          type="text"
          name="search"
          id="search"
          className="block w-full rounded-md border-0 py-2 pl-10 text-gray-900 ring-1 ring-inset ring-gray-300 placeholder:text-gray-400 focus:ring-2 focus:ring-inset focus:ring-blue-600 sm:text-sm"
          placeholder="Buscar contratos..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>
      
      {/* Conteúdo principal */}
      <div className="overflow-hidden rounded-lg bg-white shadow">
        <div className="px-4 py-5 sm:p-6">
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {/* Card de exemplo */}
            <div className="overflow-hidden rounded-md border border-gray-200 bg-white shadow-sm transition-all hover:shadow-md">
              <div className="p-4">
                <h3 className="text-lg font-medium text-gray-900">Contrato #2023/001</h3>
                <p className="mt-1 truncate text-sm text-gray-500">Serviços de Limpeza Urbana</p>
                <div className="mt-4 flex items-center justify-between">
                  <span className="inline-flex rounded-full bg-green-100 px-2 py-1 text-xs font-semibold text-green-800">
                    Vigente
                  </span>
                  <span className="text-sm text-gray-500">Vence em: 15/12/2023</span>
                </div>
              </div>
              <div className="bg-gray-50 px-4 py-3">
                <a href="#" className="text-sm font-medium text-blue-600 hover:text-blue-500">
                  Ver detalhes
                </a>
              </div>
            </div>

            {/* Mensagem de desenvolvimento */}
            <div className="col-span-1 sm:col-span-2 lg:col-span-3 flex items-center justify-center p-6">
              <p className="text-gray-500 text-center">Módulo de Contratos em desenvolvimento. Mais funcionalidades em breve.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Contratos