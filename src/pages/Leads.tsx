import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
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
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { supabase } from '@/lib/supabase'
import { Input } from '@/components/ui/input'
import { toast } from '@/hooks/useToast'
import type { Database } from '@/types/database'

type Conversa = Database['public']['Tables']['conversas']['Row']

type StatusCol = {
  status: Conversa['status']
  label: string
  bg: string
  border: string
  cardBg: string
}

const COLUMNS: StatusCol[] = [
  { status: 'aberto', label: 'Abertos', bg: 'bg-slate-50', border: 'border-slate-200', cardBg: 'bg-white' },
  { status: 'positivo', label: 'Positivos', bg: 'bg-emerald-50', border: 'border-emerald-200', cardBg: 'bg-emerald-50' },
  { status: 'ambiguo', label: 'Ambíguos', bg: 'bg-amber-50', border: 'border-amber-200', cardBg: 'bg-amber-50' },
  { status: 'negativo', label: 'Negativos', bg: 'bg-red-50', border: 'border-red-200', cardBg: 'bg-red-50' },
  { status: 'concluido', label: 'Concluídos', bg: 'bg-purple-50', border: 'border-purple-200', cardBg: 'bg-purple-50' },
  { status: 'cancelado', label: 'Cancelados', bg: 'bg-slate-50', border: 'border-slate-200', cardBg: 'bg-white' },
]

const STATUS_COLORS: Record<Conversa['status'], string> = {
  aberto: 'text-slate-600 bg-slate-100',
  positivo: 'text-emerald-700 bg-emerald-100',
  ambiguo: 'text-amber-700 bg-amber-100',
  negativo: 'text-red-700 bg-red-100',
  vizinho: 'text-slate-600 bg-slate-100',
  concluido: 'text-purple-700 bg-purple-100',
  cancelado: 'text-slate-500 bg-slate-100',
}

export default function Leads() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [search, setSearch] = useState('')
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }))

  const { data: conversas = [] } = useQuery({
    queryKey: ['leads-conversas', search],
    queryFn: async () => {
      let q = supabase
        .from('conversas')
        .select('*')
        .order('ultima_mensagem_em', { ascending: false, nullsFirst: false })

      if (search) {
        q = q.or(`nome.ilike.%${search}%,telefone.ilike.%${search}%`)
      }

      const { data, error } = await q
      if (error) throw error
      return data as Conversa[]
    },
  })

  const updateStatusMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: Conversa['status'] }) => {
      const { error } = await supabase.from('conversas').update({ status }).eq('id', id)
      if (error) throw error
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['leads-conversas'] }),
    onError: (err: Error) => toast({ title: 'Erro ao mover', description: err.message, variant: 'destructive' }),
  })

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event
    if (!over) return
    const overId = String(over.id)
    const targetStatus = COLUMNS.find((c) => c.status === overId)?.status
    if (!targetStatus) return
    const conv = conversas.find((c) => c.id === active.id)
    if (!conv || conv.status === targetStatus) return
    updateStatusMutation.mutate({ id: conv.id, status: targetStatus })
  }

  function getColConversas(status: Conversa['status']) {
    return conversas.filter((c) => c.status === status)
  }

  return (
    <div className="p-6 h-[calc(100vh-48px)] flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Leads / Proprietários</h1>
          <p className="text-sm text-slate-500">{conversas.length} contatos</p>
        </div>
        <Input
          className="w-56"
          placeholder="Buscar contato..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {/* Kanban */}
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
        <div className="flex gap-4 flex-1 overflow-x-auto pb-4">
          {COLUMNS.map((col) => {
            const items = getColConversas(col.status)
            return (
              <div
                key={col.status}
                className={`flex flex-col rounded-lg ${col.bg} border ${col.border} min-w-[220px] w-[220px] shrink-0`}
              >
                {/* Column header */}
                <div className="flex items-center justify-between px-3 py-2.5 border-b border-current/10">
                  <span className="text-xs font-semibold text-slate-700">{col.label}</span>
                  <span className={`text-xs px-1.5 py-0.5 rounded-full font-medium ${STATUS_COLORS[col.status]}`}>
                    {items.length}
                  </span>
                </div>

                {/* Cards */}
                <SortableContext
                  id={col.status}
                  items={items.map((c) => c.id)}
                  strategy={verticalListSortingStrategy}
                >
                  <div
                    className="flex-1 overflow-y-auto p-2 space-y-2 min-h-[100px]"
                    data-droppable-id={col.status}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault()
                      const id = e.dataTransfer.getData('text/plain')
                      if (id) updateStatusMutation.mutate({ id, status: col.status })
                    }}
                  >
                    {items.map((c) => (
                      <LeadCard
                        key={c.id}
                        conversa={c}
                        cardBg={col.cardBg}
                        onClick={() => navigate(`/conversas/${c.id}`)}
                      />
                    ))}
                    {items.length === 0 && (
                      <div className="flex items-center justify-center h-16 text-xs text-slate-400">
                        Arraste aqui
                      </div>
                    )}
                  </div>
                </SortableContext>
              </div>
            )
          })}
        </div>
      </DndContext>
    </div>
  )
}

function LeadCard({
  conversa,
  cardBg,
  onClick,
}: {
  conversa: Conversa
  cardBg: string
  onClick: () => void
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: conversa.id,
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
      className={`${cardBg} rounded-md border border-slate-200 p-2.5 cursor-pointer hover:shadow-sm transition-shadow select-none`}
      draggable
      onDragStart={(e) => e.dataTransfer.setData('text/plain', conversa.id)}
      onClick={onClick}
    >
      <p className="text-xs font-semibold text-slate-900 truncate">{conversa.nome ?? conversa.telefone}</p>
      <p className="text-[11px] text-slate-500 mt-0.5">{conversa.telefone}</p>
      {(conversa.rua || conversa.bairro) && (
        <p className="text-[10px] text-slate-400 mt-1 leading-tight">
          {[conversa.rua, conversa.numero, conversa.bairro].filter(Boolean).join(', ')}
        </p>
      )}
    </div>
  )
}
