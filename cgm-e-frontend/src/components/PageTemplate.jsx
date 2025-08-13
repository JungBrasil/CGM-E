import React, { useState } from 'react'
import { PlusIcon, MagnifyingGlassIcon } from '@heroicons/react/24/outline'

const PageTemplate = ({ title, description, buttonText, searchPlaceholder, cardExample, inDevelopment = true, onButtonClick }) => {
  const [searchTerm, setSearchTerm] = useState('')

  const handleButtonClick = () => {
    if (onButtonClick) {
      onButtonClick()
    } else {
      alert(`Ação de ${buttonText} será implementada em breve.`)
    }
  }

  const handleCardClick = (e) => {
    if (e.target.tagName.toLowerCase() !== 'a') {
      alert('Detalhes serão implementados em breve.')
    }
  }

  return (
    <div className="space-y-6">
      <div className="sm:flex sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">{title}</h1>
          <p className="mt-1 text-sm text-gray-500">{description}</p>
        </div>
        <div className="mt-4 sm:mt-0">
          <button
            type="button"
            className="inline-flex items-center rounded-md bg-blue-600 px-3 py-2 text-sm font-semibold text-white shadow-sm hover:bg-blue-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
            onClick={handleButtonClick}
          >
            <PlusIcon className="-ml-0.5 mr-1.5 h-5 w-5" />
            {buttonText}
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
          placeholder={searchPlaceholder}
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          onKeyPress={(e) => e.key === 'Enter' && alert(`Busca por "${searchTerm}" será implementada em breve.`)}
        />
      </div>
      
      {/* Conteúdo principal */}
      <div className="overflow-hidden rounded-lg bg-white shadow">
        <div className="px-4 py-5 sm:p-6">
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {/* Card de exemplo */}
            <div onClick={handleCardClick} className="cursor-pointer">
              {cardExample}
            </div>

            {/* Mensagem de desenvolvimento */}
            {inDevelopment && (
              <div className="col-span-1 sm:col-span-2 lg:col-span-3 flex items-center justify-center p-6">
                <p className="text-gray-500 text-center">Módulo de {title} em desenvolvimento. Mais funcionalidades em breve.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default PageTemplate