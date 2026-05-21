import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  Megaphone,
  MessageCircle,
  TrendingUp,
  Users,
  UserCheck,
  CheckCircle2,
  BarChart3,
  RefreshCw,
  Filter,
} from 'lucide-react'
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
} from 'recharts'
import { format, subDays } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { supabase } from '@/lib/supabase'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

interface DashboardMetrics {
  campanhasAtivas: number
  mensagensHoje: number
  totalConversas: number
  proprietarios: number
  leadsPositivos: number
  leadsConcluidos: number
  taxaConversao: number
  conversaoBruto: { num: number; den: number }
  taxaResposta: number
  respostaBruto: { num: number; den: number }
  leadsPorStatus: { name: string; value: number; color: string }[]
  campanhasAtList: { nome: string; partes: number; status: string }[]
  taxaRespostaPorCampanha: { campanha: string; conversas: number; respostas: number; taxa: number }[]
}

const STATUS_COLORS = {
  positivo: '#10B981',
  ambiguo: '#F59E0B',
  negativo: '#EF4444',
  aberto: '#3B82F6',
  concluido: '#A855F7',
  cancelado: '#94A3B8',
  vizinho: '#64748B',
}

export default function Dashboard() {
  const [updatedAt] = useState(() => format(new Date(), 'HH:mm:ss'))
  const [dataInicial, setDataInicial] = useState(format(subDays(new Date(), 7), 'yyyy-MM-dd'))
  const [dataFinal, setDataFinal] = useState('')

  const { data: metrics, isLoading, refetch } = useQuery<DashboardMetrics>({
    queryKey: ['dashboard-metrics', dataInicial, dataFinal],
    queryFn: async () => {
      // Try Edge Function first, fallback to direct queries
      try {
        const { data, error } = await supabase.functions.invoke('dashboard-metrics', {
          body: { data_inicial: dataInicial, data_final: dataFinal },
        })
        if (!error && data) return data as DashboardMetrics
      } catch {}

      // Direct queries fallback
      const [
        { count: campanhasAtivas },
        { count: totalConversas },
        { count: proprietarios },
      ] = await Promise.all([
        supabase.from('campanhas').select('*', { count: 'exact', head: true }).eq('status', 'ativa'),
        supabase.from('conversas').select('*', { count: 'exact', head: true }),
        supabase.from('proprietarios').select('*', { count: 'exact', head: true }),
      ])

      const { data: statusData } = await supabase
        .from('conversas')
        .select('status')
      const statusCounts = (statusData ?? []).reduce((acc, c) => {
        acc[c.status] = (acc[c.status] ?? 0) + 1
        return acc
      }, {} as Record<string, number>)

      const positivos = statusCounts['positivo'] ?? 0
      const concluidos = statusCounts['concluido'] ?? 0
      const total = totalConversas ?? 0

      const { data: campanhasAtList } = await supabase
        .from('campanhas')
        .select('nome, partes, status')
        .eq('status', 'ativa')
        .limit(6)

      return {
        campanhasAtivas: campanhasAtivas ?? 0,
        mensagensHoje: 0,
        totalConversas: total,
        proprietarios: proprietarios ?? 0,
        leadsPositivos: positivos,
        leadsConcluidos: concluidos,
        taxaConversao: total > 0 ? parseFloat(((concluidos / total) * 100).toFixed(1)) : 0,
        conversaoBruto: { num: concluidos, den: total },
        taxaResposta: total > 0 ? parseFloat(((positivos / total) * 100).toFixed(1)) : 0,
        respostaBruto: { num: positivos, den: total },
        leadsPorStatus: Object.entries(statusCounts).map(([name, value]) => ({
          name,
          value,
          color: STATUS_COLORS[name as keyof typeof STATUS_COLORS] ?? '#94A3B8',
        })),
        campanhasAtList: (campanhasAtList ?? []).map((c) => ({ nome: c.nome, partes: c.partes, status: c.status })),
        taxaRespostaPorCampanha: [],
      } satisfies DashboardMetrics
    },
    staleTime: 30_000,
  })

  const kpis = [
    {
      label: 'Campanhas Ativas',
      value: metrics?.campanhasAtivas ?? 0,
      icon: <Megaphone className="h-5 w-5 text-blue-500" />,
      iconBg: 'bg-blue-50',
    },
    {
      label: 'Mensagens Hoje',
      value: metrics?.mensagensHoje ?? 0,
      icon: <MessageCircle className="h-5 w-5 text-slate-500" />,
      iconBg: 'bg-slate-100',
    },
    {
      label: 'Total Conversas',
      value: metrics?.totalConversas ?? 0,
      icon: <TrendingUp className="h-5 w-5 text-emerald-500" />,
      iconBg: 'bg-emerald-50',
    },
    {
      label: 'Proprietários',
      value: metrics?.proprietarios ?? 0,
      icon: <Users className="h-5 w-5 text-amber-500" />,
      iconBg: 'bg-amber-50',
    },
    {
      label: 'Leads Positivos',
      value: metrics?.leadsPositivos ?? 0,
      icon: <UserCheck className="h-5 w-5 text-blue-600" />,
      iconBg: 'bg-blue-50',
    },
    {
      label: 'Leads Concluídos',
      value: metrics?.leadsConcluidos ?? 0,
      icon: <CheckCircle2 className="h-5 w-5 text-purple-500" />,
      iconBg: 'bg-purple-50',
    },
    {
      label: 'Taxa Conversão',
      value: `${metrics?.taxaConversao ?? 0}%`,
      sub: metrics ? `${metrics.conversaoBruto.num}/${metrics.conversaoBruto.den}` : '0/0',
      icon: <BarChart3 className="h-5 w-5 text-blue-500" />,
      iconBg: 'bg-blue-50',
    },
    {
      label: 'Taxa Resposta',
      value: `${metrics?.taxaResposta ?? 0}%`,
      sub: metrics ? `${metrics.respostaBruto.num}/${metrics.respostaBruto.den}` : '0/0',
      icon: <TrendingUp className="h-5 w-5 text-emerald-500" />,
      iconBg: 'bg-emerald-50',
      highlight: true,
    },
  ]

  const statusLabels: Record<string, string> = {
    positivo: 'Positivos',
    ambiguo: 'Ambíguos',
    negativo: 'Negativos',
    aberto: 'Abertos',
    concluido: 'Concluídos',
    cancelado: 'Cancelados',
    vizinho: 'Vizinhos',
  }

  return (
    <div className="p-6 space-y-6">
      {/* Filters */}
      <div className="flex items-center gap-3 flex-wrap">
        <Filter className="h-4 w-4 text-slate-400 shrink-0" />
        <Select>
          <SelectTrigger className="w-44 h-8 text-sm">
            <SelectValue placeholder="Todas Imobiliárias" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="todas">Todas Imobiliárias</SelectItem>
          </SelectContent>
        </Select>
        <Select>
          <SelectTrigger className="w-44 h-8 text-sm">
            <SelectValue placeholder="Todas Campanhas" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="todas">Todas Campanhas</SelectItem>
          </SelectContent>
        </Select>
        <Select>
          <SelectTrigger className="w-36 h-8 text-sm">
            <SelectValue placeholder="Todos os Chips" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="todos">Todos os Chips</SelectItem>
          </SelectContent>
        </Select>
        <input
          type="date"
          value={dataInicial}
          onChange={(e) => setDataInicial(e.target.value)}
          className="h-8 rounded-md border border-slate-200 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
        />
        <input
          type="date"
          value={dataFinal}
          onChange={(e) => setDataFinal(e.target.value)}
          placeholder="dd/mm/aaaa"
          className="h-8 rounded-md border border-slate-200 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
        />
        <Button size="sm" onClick={() => refetch()} disabled={isLoading}>
          <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`} />
          Atualizar
        </Button>
        <span className="text-xs text-slate-400 ml-auto">Atualizado {updatedAt}</span>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-8 gap-3">
        {kpis.map((kpi, i) => (
          <div
            key={i}
            className={`rounded-lg border bg-white shadow-sm p-3 flex flex-col ${
              kpi.highlight ? 'border-emerald-300 ring-1 ring-emerald-200' : 'border-slate-200'
            }`}
          >
            <div className={`inline-flex rounded-full p-1.5 ${kpi.iconBg} mb-2 self-start`}>{kpi.icon}</div>
            <p className="text-xl font-bold text-slate-900">{kpi.value}</p>
            {'sub' in kpi && kpi.sub && <p className="text-[10px] text-slate-400">{kpi.sub}</p>}
            <p className="text-xs text-slate-500 mt-0.5 leading-tight">{kpi.label}</p>
          </div>
        ))}
      </div>

      {/* Main grid */}
      <div className="grid grid-cols-2 gap-6">
        {/* Status dos Leads */}
        <div className="rounded-lg border border-slate-200 bg-white shadow-sm p-4">
          <h2 className="font-semibold text-slate-900 mb-4">Status dos Leads</h2>
          {isLoading ? (
            <div className="h-48 bg-slate-100 rounded animate-pulse" />
          ) : (
            <div className="flex items-center gap-4">
              <ResponsiveContainer width={160} height={160}>
                <PieChart>
                  <Pie
                    data={metrics?.leadsPorStatus ?? []}
                    cx="50%"
                    cy="50%"
                    innerRadius={45}
                    outerRadius={70}
                    dataKey="value"
                    paddingAngle={2}
                  >
                    {(metrics?.leadsPorStatus ?? []).map((entry, idx) => (
                      <Cell key={idx} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v) => (v as number).toLocaleString()} />
                </PieChart>
              </ResponsiveContainer>
              <div className="flex-1 space-y-1.5">
                {(metrics?.leadsPorStatus ?? []).map((item) => (
                  <div key={item.name} className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2">
                      <div className="h-2.5 w-2.5 rounded-full shrink-0" style={{ background: item.color }} />
                      <span className="text-slate-600">{statusLabels[item.name] ?? item.name}</span>
                    </div>
                    <span className="font-semibold text-slate-900">{item.value}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Campanhas Ativas */}
        <div className="rounded-lg border border-slate-200 bg-white shadow-sm p-4">
          <h2 className="font-semibold text-slate-900 mb-4">Campanhas Ativas</h2>
          <table className="w-full text-sm">
            <thead>
              <tr className="text-xs text-slate-400 border-b border-slate-100">
                <th className="pb-2 text-left font-medium">Nome</th>
                <th className="pb-2 text-left font-medium">Partes</th>
                <th className="pb-2 text-left font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {isLoading ? (
                Array.from({ length: 4 }).map((_, i) => (
                  <tr key={i}>
                    <td colSpan={3} className="py-2">
                      <div className="h-4 bg-slate-100 rounded animate-pulse" />
                    </td>
                  </tr>
                ))
              ) : (metrics?.campanhasAtList ?? []).length === 0 ? (
                <tr>
                  <td colSpan={3} className="py-4 text-center text-slate-400 text-xs">Nenhuma campanha ativa</td>
                </tr>
              ) : (
                (metrics?.campanhasAtList ?? []).map((c, i) => (
                  <tr key={i} className="hover:bg-slate-50">
                    <td className="py-2 text-slate-900 truncate max-w-[160px]" title={c.nome}>{c.nome}</td>
                    <td className="py-2 text-slate-600">{c.partes}</td>
                    <td className="py-2">
                      <Badge variant="success">Ativa</Badge>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
          {metrics && metrics.campanhasAtivas > 6 && (
            <p className="text-xs text-blue-500 mt-3 hover:underline cursor-pointer">
              Ver mais ({metrics.campanhasAtivas - 6})
            </p>
          )}
        </div>
      </div>

      {/* Taxa de Resposta por Campanha */}
      <div className="rounded-lg border border-slate-200 bg-white shadow-sm p-4">
        <h2 className="font-semibold text-slate-900 mb-4">Taxa de Resposta por Campanha</h2>
        {isLoading ? (
          <div className="h-48 bg-slate-100 rounded animate-pulse" />
        ) : (metrics?.taxaRespostaPorCampanha ?? []).length === 0 ? (
          <div className="py-8 text-center text-slate-400 text-sm">
            Nenhum dado de resposta disponível
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-xs text-slate-400 border-b border-slate-100">
                  <th className="pb-2 text-left font-medium">Campanha</th>
                  <th className="pb-2 text-left font-medium">Conversas</th>
                  <th className="pb-2 text-left font-medium">Respostas</th>
                  <th className="pb-2 text-left font-medium w-48">Taxa de Resposta</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {(metrics?.taxaRespostaPorCampanha ?? []).map((row, i) => (
                  <tr key={i} className="hover:bg-slate-50">
                    <td className="py-2 text-slate-900">{row.campanha}</td>
                    <td className="py-2 text-slate-600">{row.conversas}</td>
                    <td className="py-2 text-slate-600">{row.respostas}</td>
                    <td className="py-2">
                      <div className="flex items-center gap-2">
                        <div className="flex-1 h-1.5 rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-emerald-500"
                            style={{ width: `${Math.min(row.taxa, 100)}%` }}
                          />
                        </div>
                        <span className="text-xs font-medium text-slate-700 w-10 text-right">{row.taxa}%</span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
