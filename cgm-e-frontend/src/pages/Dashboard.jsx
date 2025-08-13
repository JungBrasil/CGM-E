import React from 'react'
import {
  DocumentTextIcon,
  ClipboardDocumentListIcon,
  ExclamationTriangleIcon,
  ClockIcon,
  DocumentCheckIcon,
  UserIcon,
  ArrowPathIcon,
  DocumentIcon
} from '@heroicons/react/24/outline'

const Dashboard = () => {
  // Dados simulados para estatísticas
  const stats = [
    { name: 'Processos Ativos', value: '42', icon: DocumentTextIcon, color: 'bg-blue-500', route: '/processos' },
    { name: 'Contratos Vigentes', value: '28', icon: ClipboardDocumentListIcon, color: 'bg-green-500', route: '/contratos' },
    { name: 'Alertas', value: '7', icon: ExclamationTriangleIcon, color: 'bg-red-500', route: '#alertas' },
    { name: 'Prazos Próximos', value: '12', icon: ClockIcon, color: 'bg-yellow-500', route: '#prazos' },
  ]

  // Dados simulados para alertas
  const alerts = [
    {
      id: 1,
      title: 'Contrato 2023/001 próximo do vencimento',
      description: 'O contrato vence em 15 dias',
      type: 'warning',
      date: '2023-11-15',
    },
    {
      id: 2,
      title: 'Processo 2023/789 aguardando parecer há mais de 30 dias',
      description: 'Processo parado desde 10/10/2023',
      type: 'danger',
      date: '2023-10-10',
    },
    {
      id: 3,
      title: 'Convênio 2023/005 com prestação de contas pendente',
      description: 'Prazo final: 30/11/2023',
      type: 'info',
      date: '2023-11-30',
    },
    {
      id: 4,
      title: 'Novo parecer do TCE recebido',
      description: 'Parecer sobre processo 2022/456',
      type: 'success',
      date: '2023-11-05',
    },
  ]

  // Dados simulados para atividades recentes
  const activities = [
    {
      id: 1,
      user: 'Ana Silva',
      action: 'criou um novo processo',
      subject: 'Processo 2023/123',
      date: '2023-11-10 14:30',
      icon: DocumentIcon,
      iconColor: 'bg-blue-500',
    },
    {
      id: 2,
      user: 'Carlos Oliveira',
      action: 'adicionou um parecer ao',
      subject: 'Processo 2023/089',
      date: '2023-11-09 10:15',
      icon: DocumentCheckIcon,
      iconColor: 'bg-green-500',
    },
    {
      id: 3,
      user: 'Mariana Costa',
      action: 'atualizou o status do',
      subject: 'Contrato 2023/007',
      date: '2023-11-08 16:45',
      icon: ArrowPathIcon,
      iconColor: 'bg-yellow-500',
    },
    {
      id: 4,
      user: 'Pedro Santos',
      action: 'foi designado como responsável pelo',
      subject: 'Processo 2023/156',
      date: '2023-11-07 09:20',
      icon: UserIcon,
      iconColor: 'bg-purple-500',
    },
  ]

  // Função para determinar a cor do alerta com base no tipo
  const getAlertColor = (type) => {
    switch (type) {
      case 'warning':
        return 'bg-yellow-50 border-yellow-200 text-yellow-800'
      case 'danger':
        return 'bg-red-50 border-red-200 text-red-800'
      case 'success':
        return 'bg-green-50 border-green-200 text-green-800'
      case 'info':
      default:
        return 'bg-blue-50 border-blue-200 text-blue-800'
    }
  }

  // Funções para lidar com cliques
  const handleStatClick = (stat) => {
    if (stat.route.startsWith('#')) {
      alert(`Visualização detalhada de ${stat.name} será implementada em breve.`)
    } else {
      alert(`Redirecionando para ${stat.route}`)
      // Em uma implementação real, usaríamos navigate ou history.push
      // navigate(stat.route)
    }
  }

  const handleAlertClick = (alert) => {
    alert(`Detalhes do alerta: ${alert.title} serão exibidos em breve.`)
  }

  const handleActivityClick = (activity) => {
    alert(`Detalhes da atividade: ${activity.user} ${activity.action} ${activity.subject} serão exibidos em breve.`)
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">Dashboard</h1>
      
      {/* Cards de estatísticas */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <div
            key={stat.name}
            className="overflow-hidden rounded-lg bg-white shadow transition-all hover:shadow-md cursor-pointer"
            onClick={() => handleStatClick(stat)}
          >
            <div className="p-5">
              <div className="flex items-center">
                <div className={`flex-shrink-0 rounded-md p-3 ${stat.color}`}>
                  <stat.icon className="h-6 w-6 text-white" aria-hidden="true" />
                </div>
                <div className="ml-5 w-0 flex-1">
                  <dl>
                    <dt className="truncate text-sm font-medium text-gray-500">{stat.name}</dt>
                    <dd>
                      <div className="text-lg font-medium text-gray-900">{stat.value}</div>
                    </dd>
                  </dl>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Alertas recentes */}
        <div className="overflow-hidden rounded-lg bg-white shadow">
          <div className="px-4 py-5 sm:p-6">
            <h2 className="text-lg font-medium text-gray-900">Alertas Recentes</h2>
            <div className="mt-4 space-y-4 max-h-[400px] overflow-y-auto">
              {alerts.map((alert) => (
                <div
                  key={alert.id}
                  className={`rounded-md border p-4 ${getAlertColor(alert.type)} cursor-pointer hover:opacity-90 transition-opacity`}
                  onClick={() => handleAlertClick(alert)}
                >
                  <div className="flex">
                    <div className="flex-shrink-0">
                      <ExclamationTriangleIcon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <div className="ml-3">
                      <h3 className="text-sm font-medium">{alert.title}</h3>
                      <div className="mt-2 text-sm">
                        <p>{alert.description}</p>
                      </div>
                      <div className="mt-2 text-xs text-gray-500">
                        Data: {alert.date}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Atividades recentes */}
        <div className="overflow-hidden rounded-lg bg-white shadow">
          <div className="px-4 py-5 sm:p-6">
            <h2 className="text-lg font-medium text-gray-900">Atividades Recentes</h2>
            <div className="mt-4 flow-root max-h-[400px] overflow-y-auto">
              <ul className="-mb-8">
                {activities.map((activity, activityIdx) => (
                  <li key={activity.id}>
                    <div className="relative pb-8">
                      {activityIdx !== activities.length - 1 ? (
                        <span
                          className="absolute left-4 top-4 -ml-px h-full w-0.5 bg-gray-200"
                          aria-hidden="true"
                        />
                      ) : null}
                      <div className="relative flex space-x-3 cursor-pointer hover:bg-gray-50 rounded-md p-1" onClick={() => handleActivityClick(activity)}>
                        <div>
                          <span
                            className={`${activity.iconColor} flex h-8 w-8 items-center justify-center rounded-full ring-8 ring-white`}
                          >
                            <activity.icon className="h-5 w-5 text-white" aria-hidden="true" />
                          </span>
                        </div>
                        <div className="flex min-w-0 flex-1 justify-between space-x-4 pt-1.5">
                          <div>
                            <p className="text-sm text-gray-800">
                              <span className="font-medium text-gray-900">{activity.user}</span>{' '}
                              {activity.action}{' '}
                              <span className="font-medium text-gray-900">{activity.subject}</span>
                            </p>
                          </div>
                          <div className="whitespace-nowrap text-right text-xs text-gray-500">
                            {activity.date}
                          </div>
                        </div>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Dashboard