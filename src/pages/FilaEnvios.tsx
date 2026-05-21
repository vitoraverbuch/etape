import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core'
import {
  SortableContext,
  verticalListSortingStrategy,
  useSortable,
  arrayMove,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { Zap, BarChart3, Clock, Wifi } from 'lucide-react'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { supabase } from '@/lib/supabase'
import { Badge } from '@/components/ui/badge'
import type { Database } from '@/types/database'

type Chip = Database['public']['Tables']['chips']['Row']
type Campanha = Database['public']['Tables']['campanhas']['Row']

export default function FilaEnvios() {
  const queryClient = useQueryClient()
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }))

  const { data: chips = [] } = useQuery({
    queryKey: ['chips'],
    queryFn: async () => {
      const { data, error } = await supabase.from('chips').select('*').order('nome')
      if (error) throw error
      return data as Chip[]
    },
    refetchInterval: 30_000,
  })

  const { data: filaCampanhas = [], isLoading: loadingFila } = useQuery({
    queryKey: ['fila-campanhas'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('campanhas')
        .select('*, imobiliarias(nome)')
        .eq('status', 'preparacao')
        .order('data_criacao')
      if (error) throw error
      return data as (Campanha & { imobiliarias: { nome: string } | null })[]
    },
  })

  const [localFila, setLocalFila] = useState<typeof filaCampanhas>([])
  const fila = localFila.length ? localFila : filaCampanhas

  const chipsAtivos = chips.filter((c) => c.ativo)
  const vazaoNominal = chipsAtivos.reduce((s, c) => s + c.vazao_max_hora, 0)
  const vazaoReal = chipsAtivos.reduce((s, c) => s + c.msgs_hora_atual, 0)
  const pendentes = fila.length

  const reorderMutation = useMutation({
    mutationFn: async (ids: string[]) => {
      await Promise.all(
        ids.map((id, idx) =>
          supabase.from('campanhas').update({ partes: idx + 1 } as any).eq('id', id)
        )
      )
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['fila-campanhas'] }),
  })

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event
    if (!over || active.id === over.id) return
    const oldIdx = fila.findIndex((c) => c.id === active.id)
    const newIdx = fila.findIndex((c) => c.id === over.id)
    const newOrder = arrayMove(fila, oldIdx, newIdx)
    setLocalFila(newOrder)
    reorderMutation.mutate(newOrder.map((c) => c.id))
  }

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">Fila de Envios</h1>
        <p className="text-sm text-slate-500">Gerencie a prioridade de disparos e monitore os chips</p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-4 gap-4">
        <KpiCard
          icon={<Zap className="h-5 w-5 text-amber-500" />}
          iconBg="bg-amber-50"
          title="Vazão Nominal"
          value={vazaoNominal.toString()}
          subtitle={`msgs/hora (${chipsAtivos.length} chips)`}
        />
        <KpiCard
          icon={<BarChart3 className="h-5 w-5 text-blue-500" />}
          iconBg="bg-blue-50"
          title="Vazão Real"
          value={vazaoReal.toString()}
          subtitle="msgs enviadas na última hora"
        />
        <KpiCard
          icon={<Clock className="h-5 w-5 text-slate-500" />}
          iconBg="bg-slate-100"
          title="Pendentes"
          value={pendentes.toString()}
          subtitle="contatos aguardando envio"
        />
        <KpiCard
          icon={<Clock className="h-5 w-5 text-emerald-500" />}
          iconBg="bg-emerald-50"
          title="Previsão de Conclusão"
          value="—"
          subtitle="baseado na vazão nominal"
        />
      </div>

      {/* Status dos Chips */}
      <div className="rounded-lg border border-slate-200 bg-white shadow-sm overflow-hidden">
        <div className="flex items-center gap-2 px-4 py-3 border-b border-slate-200">
          <Wifi className="h-4 w-4 text-slate-500" />
          <h2 className="font-semibold text-slate-900">Status dos Chips</h2>
        </div>
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200">
              <th className="px-4 py-3 text-left font-semibold text-slate-700">Chip</th>
              <th className="px-4 py-3 text-left font-semibold text-slate-700">Conexão</th>
              <th className="px-4 py-3 text-left font-semibold text-slate-700">Msgs/Hora</th>
              <th className="px-4 py-3 text-left font-semibold text-slate-700">Msgs/Hoje</th>
              <th className="px-4 py-3 text-left font-semibold text-slate-700">Último Lançamento</th>
            </tr>
          </thead>
          <tbody>
            {chips.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-slate-400">Nenhum chip cadastrado</td>
              </tr>
            ) : (
              chips.map((chip) => (
                <tr key={chip.id} className="border-b border-slate-100 hover:bg-slate-50">
                  <td className="px-4 py-3">
                    <p className="font-medium text-slate-900">{chip.nome}</p>
                    {chip.numero && <p className="text-xs text-slate-400">{chip.numero}</p>}
                  </td>
                  <td className="px-4 py-3">
                    {chip.conectado ? (
                      <Badge variant="success" className="gap-1">
                        <Wifi className="h-3 w-3" /> Online
                      </Badge>
                    ) : (
                      <Badge variant="danger">Offline</Badge>
                    )}
                  </td>
                  <td className="px-4 py-3 text-slate-600">
                    {chip.msgs_hora_atual} / {chip.vazao_max_hora}
                  </td>
                  <td className="px-4 py-3 text-slate-600">{chip.msgs_hoje}</td>
                  <td className="px-4 py-3 text-slate-500 text-xs">
                    {chip.ultimo_lancamento
                      ? format(new Date(chip.ultimo_lancamento), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })
                      : '—'}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Estoque de Campanhas */}
      <div className="rounded-lg border border-slate-200 bg-white shadow-sm overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200">
          <h2 className="font-semibold text-slate-900">Estoque de Campanhas (Fila de Prioridade)</h2>
          <span className="text-xs text-slate-400">Arraste para reordenar a prioridade</span>
        </div>

        {loadingFila ? (
          <div className="p-8 text-center">
            <div className="inline-block h-5 w-5 animate-spin rounded-full border-2 border-slate-200 border-t-slate-700" />
          </div>
        ) : fila.length === 0 ? (
          <div className="px-4 py-8 text-center text-slate-400 text-sm">
            Nenhuma campanha na fila
          </div>
        ) : (
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
            <SortableContext items={fila.map((c) => c.id)} strategy={verticalListSortingStrategy}>
              <div className="divide-y divide-slate-100">
                {fila.map((campanha, idx) => (
                  <FilaItem key={campanha.id} campanha={campanha} position={idx + 1} />
                ))}
              </div>
            </SortableContext>
          </DndContext>
        )}
      </div>
    </div>
  )
}

function FilaItem({ campanha, position }: { campanha: Campanha & { imobiliarias?: { nome: string } | null }; position: number }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: campanha.id,
  })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      className="flex items-center gap-4 px-4 py-3 hover:bg-slate-50 cursor-grab active:cursor-grabbing select-none"
    >
      <span className="w-6 h-6 flex items-center justify-center rounded-full bg-slate-100 text-xs font-semibold text-slate-500 shrink-0">
        {position}
      </span>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-slate-900 truncate">{campanha.nome}</p>
        <p className="text-xs text-slate-400">
          {(campanha as any).imobiliarias?.nome ?? '—'} — {[campanha.rua, campanha.numero, campanha.cidade].filter(Boolean).join(', ')}
        </p>
      </div>
      <Badge variant="neutral" className="shrink-0">Preparação</Badge>
    </div>
  )
}

function KpiCard({
  icon,
  iconBg,
  title,
  value,
  subtitle,
}: {
  icon: React.ReactNode
  iconBg: string
  title: string
  value: string
  subtitle: string
}) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white shadow-sm p-4">
      <div className={`inline-flex rounded-full p-2 ${iconBg} mb-3`}>{icon}</div>
      <p className="text-2xl font-bold text-slate-900">{value}</p>
      <p className="text-sm font-medium text-slate-700 mt-0.5">{title}</p>
      <p className="text-xs text-slate-400 mt-0.5">{subtitle}</p>
    </div>
  )
}
