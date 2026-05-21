import { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  Search,
  Star,
  Trash2,
  Send,
  Sparkles,
  UserPlus,
  CheckCircle2,
  XCircle,
} from 'lucide-react'
import { formatDistanceToNow, format, isToday, isYesterday } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { supabase } from '@/lib/supabase'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { toast } from '@/hooks/useToast'
import type { Database } from '@/types/database'

type Conversa = Database['public']['Tables']['conversas']['Row']
type Mensagem = Database['public']['Tables']['mensagens']['Row']

const STATUS_OPTIONS = [
  { value: 'aberto', label: 'Aberto', variant: 'neutral' as const },
  { value: 'positivo', label: 'Positivo', variant: 'success' as const },
  { value: 'ambiguo', label: 'Ambíguo', variant: 'warning' as const },
  { value: 'negativo', label: 'Negativo', variant: 'danger' as const },
  { value: 'vizinho', label: 'Vizinho', variant: 'neutral' as const },
  { value: 'concluido', label: 'Concluído', variant: 'purple' as const },
  { value: 'cancelado', label: 'Cancelado', variant: 'neutral' as const },
]

const FILTER_PILLS = ['ativos', 'aberto', 'positivo', 'ambiguo', 'negativo', 'vizinho', 'concluido', 'cancelado'] as const

function statusVariant(s: Conversa['status']) {
  return STATUS_OPTIONS.find((o) => o.value === s)?.variant ?? 'neutral'
}

function statusLabel(s: Conversa['status']) {
  return STATUS_OPTIONS.find((o) => o.value === s)?.label ?? s
}

function formatMsgTime(ts: string) {
  const d = new Date(ts)
  if (isToday(d)) return `Hoje ${format(d, 'HH:mm')}`
  if (isYesterday(d)) return `Ontem ${format(d, 'HH:mm')}`
  return format(d, 'dd/MM', { locale: ptBR })
}

export default function Conversas() {
  const { id } = useParams<{ id?: string }>()
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const [filtro, setFiltro] = useState<typeof FILTER_PILLS[number]>('ativos')
  const [somenteComResposta, setSomenteComResposta] = useState(true)
  const [search, setSearch] = useState('')
  const [selectedId, setSelectedId] = useState<string | null>(id ?? null)
  const [novaMensagem, setNovaMensagem] = useState('')
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const { data: conversas = [] } = useQuery({
    queryKey: ['conversas', filtro, somenteComResposta, search],
    queryFn: async () => {
      let q = supabase
        .from('conversas')
        .select('*, chips(nome), campanhas(nome), imobiliarias(nome)')
        .order('ultima_mensagem_em', { ascending: false, nullsFirst: false })

      if (filtro === 'ativos') {
        q = q.in('status', ['aberto', 'positivo', 'ambiguo'])
      } else {
        q = q.eq('status', filtro)
      }

      if (somenteComResposta) {
        q = q.not('ultima_mensagem_preview', 'is', null)
      }

      if (search) {
        q = q.or(`nome.ilike.%${search}%,telefone.ilike.%${search}%`)
      }

      const { data, error } = await q.limit(200)
      if (error) throw error
      return data as (Conversa & { chips: { nome: string } | null; campanhas: { nome: string } | null; imobiliarias: { nome: string } | null })[]
    },
    staleTime: 10_000,
  })

  const conversa = conversas.find((c) => c.id === selectedId) ?? null

  const { data: mensagens = [] } = useQuery({
    queryKey: ['mensagens', selectedId],
    queryFn: async () => {
      if (!selectedId) return []
      const { data, error } = await supabase
        .from('mensagens')
        .select('*')
        .eq('conversa_id', selectedId)
        .order('enviada_em')
      if (error) throw error
      // Mark as read
      await supabase
        .from('mensagens')
        .update({ lida: true })
        .eq('conversa_id', selectedId)
        .eq('direcao', 'recebida')
        .eq('lida', false)
      return data as Mensagem[]
    },
    enabled: !!selectedId,
    staleTime: 0,
  })

  // Realtime subscription
  useEffect(() => {
    if (!selectedId) return
    const channel = supabase
      .channel(`mensagens-${selectedId}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'mensagens', filter: `conversa_id=eq.${selectedId}` },
        () => {
          queryClient.invalidateQueries({ queryKey: ['mensagens', selectedId] })
          queryClient.invalidateQueries({ queryKey: ['conversas'] })
        }
      )
      .subscribe()
    return () => { supabase.removeChannel(channel) }
  }, [selectedId, queryClient])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [mensagens])

  const enviarMensagemMutation = useMutation({
    mutationFn: async () => {
      if (!selectedId || !novaMensagem.trim()) return
      const { error } = await supabase.from('mensagens').insert({
        conversa_id: selectedId,
        direcao: 'enviada',
        autor: 'Operador CRM',
        conteudo: novaMensagem.trim(),
        enviada_em: new Date().toISOString(),
        lida: true,
      })
      if (error) throw error

      // Dispara webhook do chip se houver
      if (conversa?.chip_id) {
        const { data: chip } = await supabase
          .from('chips')
          .select('webhook_envio_mensagem, numero')
          .eq('id', conversa.chip_id)
          .single()
        if (chip?.webhook_envio_mensagem) {
          fetch(chip.webhook_envio_mensagem, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              telefone: conversa.telefone,
              mensagem: novaMensagem.trim(),
            }),
          }).catch(() => {})
        }
      }
    },
    onSuccess: () => {
      setNovaMensagem('')
      queryClient.invalidateQueries({ queryKey: ['mensagens', selectedId] })
    },
    onError: (err: Error) => toast({ title: 'Erro ao enviar', description: err.message, variant: 'destructive' }),
  })

  const toggleIAMutation = useMutation({
    mutationFn: async (ia_ativa: boolean) => {
      await supabase.from('conversas').update({ ia_ativa }).eq('id', selectedId!)
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['conversas'] }),
  })

  const alterarStatusMutation = useMutation({
    mutationFn: async (status: Conversa['status']) => {
      await supabase.from('conversas').update({ status }).eq('id', selectedId!)
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['conversas'] }),
  })

  const resumoIAMutation = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.functions.invoke('conversation-summary', {
        body: { conversa_id: selectedId },
      })
      if (error) throw error
      return data
    },
    onSuccess: (data) => {
      toast({ title: 'Resumo da IA', description: data?.resumo ?? 'Resumo gerado com sucesso', variant: 'default' })
    },
    onError: (err: Error) => toast({ title: 'Erro no resumo', description: err.message, variant: 'destructive' }),
  })

  const criarProprietarioMutation = useMutation({
    mutationFn: async () => {
      if (!selectedId || !conversa) return
      const { error } = await supabase.from('proprietarios').insert({
        conversa_id: selectedId,
        imobiliaria_id: conversa.imobiliaria_id,
        nome: conversa.nome,
        telefone: conversa.telefone,
        sincronizado_crm: false,
      })
      if (error) throw error
    },
    onSuccess: () => toast({ title: 'Proprietário criado no banco', variant: 'success' }),
    onError: (err: Error) => toast({ title: 'Erro', description: err.message, variant: 'destructive' }),
  })

  function handleSelectConversa(c: Conversa) {
    setSelectedId(c.id)
    navigate(`/conversas/${c.id}`, { replace: true })
  }

  return (
    <div className="flex h-[calc(100vh-48px)] overflow-hidden">
      {/* Column 1 - Lista */}
      <div className="w-[340px] shrink-0 border-r border-slate-200 bg-white flex flex-col">
        {/* Pills */}
        <div className="p-3 space-y-2 border-b border-slate-100">
          <div className="flex flex-wrap gap-1">
            {(['ativos', 'aberto', 'positivo', 'ambiguo', 'negativo'] as const).map((f) => (
              <button
                key={f}
                onClick={() => setFiltro(f)}
                className={`px-2.5 py-1 rounded-full text-xs font-medium transition-colors ${
                  filtro === f
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {f.charAt(0).toUpperCase() + f.slice(1)}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-1">
            {(['vizinho', 'concluido', 'cancelado'] as const).map((f) => (
              <button
                key={f}
                onClick={() => setFiltro(f)}
                className={`px-2.5 py-1 rounded-full text-xs font-medium transition-colors ${
                  filtro === f
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {f.charAt(0).toUpperCase() + f.slice(1)}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-3 text-xs text-slate-500">
            <label className="flex items-center gap-1 cursor-pointer">
              <input type="checkbox" className="rounded" />
              <span>Não lidas</span>
            </label>
            <label className="flex items-center gap-1 cursor-pointer">
              <input
                type="checkbox"
                checked={somenteComResposta}
                onChange={(e) => setSomenteComResposta(e.target.checked)}
                className="rounded accent-emerald-500"
              />
              <span>Só com resposta</span>
            </label>
          </div>
          <div className="relative">
            <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
            <Input
              className="pl-8 h-8 text-xs"
              placeholder="Buscar contato (nome ou telefone)..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        {/* Lista */}
        <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
          {conversas.length === 0 ? (
            <div className="flex items-center justify-center py-12 text-slate-400 text-sm">
              Nenhuma conversa encontrada
            </div>
          ) : (
            conversas.map((c) => (
              <div
                key={c.id}
                className={`flex items-start gap-2 px-3 py-3 cursor-pointer hover:bg-slate-50 transition-colors ${
                  selectedId === c.id ? 'bg-slate-100' : ''
                }`}
                onClick={() => handleSelectConversa(c)}
              >
                <button
                  className={`mt-0.5 shrink-0 ${c.favorito ? 'text-amber-400' : 'text-slate-300 hover:text-amber-400'}`}
                  onClick={(e) => {
                    e.stopPropagation()
                    supabase.from('conversas').update({ favorito: !c.favorito }).eq('id', c.id).then(() => {
                      queryClient.invalidateQueries({ queryKey: ['conversas'] })
                    })
                  }}
                >
                  <Star className="h-3.5 w-3.5 fill-current" />
                </button>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium text-slate-900 truncate">{c.nome ?? c.telefone}</span>
                    <Badge variant={statusVariant(c.status)} className="shrink-0 text-[10px]">
                      {statusLabel(c.status)}
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between gap-2 mt-0.5">
                    <p className="text-xs text-slate-400 truncate">{c.ultima_mensagem_preview ?? '—'}</p>
                    {c.ultima_mensagem_em && (
                      <span className="text-[10px] text-slate-400 shrink-0">
                        {formatMsgTime(c.ultima_mensagem_em)}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Column 2 - Chat */}
      {selectedId && conversa ? (
        <div className="flex-1 flex flex-col min-w-0 bg-slate-50">
          {/* Chat Header */}
          <div className="flex items-center justify-between px-4 py-3 bg-white border-b border-slate-200">
            <div>
              <p className="font-semibold text-slate-900">{conversa.nome ?? conversa.telefone}</p>
              <div className="flex items-center gap-2 mt-0.5">
                <span className="text-xs text-slate-500">{conversa.telefone}</span>
                {(conversa as any).chips?.nome && (
                  <Badge variant="neutral" className="text-[10px]">{(conversa as any).chips.nome}</Badge>
                )}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => toggleIAMutation.mutate(!conversa.ia_ativa)}
                className={`px-2.5 py-1 rounded-full text-xs font-medium transition-colors ${
                  conversa.ia_ativa ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-600'
                }`}
              >
                {conversa.ia_ativa ? 'IA On' : 'IA Off'}
              </button>
              <Select
                value={conversa.status}
                onValueChange={(v) => alterarStatusMutation.mutate(v as Conversa['status'])}
              >
                <SelectTrigger className="h-7 text-xs w-32">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {STATUS_OPTIONS.map((s) => (
                    <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <button className="text-red-400 hover:text-red-600">
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {mensagens.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${msg.direcao === 'enviada' ? 'items-end' : 'items-start'}`}
              >
                <p className={`text-[10px] mb-1 text-slate-400 ${msg.direcao === 'enviada' ? 'text-right' : 'text-left'}`}>
                  {msg.autor}
                </p>
                <div
                  className={`max-w-[70%] rounded-lg px-3 py-2 text-sm ${
                    msg.direcao === 'enviada'
                      ? 'bg-slate-900 text-white rounded-tr-none'
                      : 'bg-white text-slate-900 border border-slate-200 rounded-tl-none shadow-sm'
                  }`}
                >
                  {msg.conteudo}
                </div>
                <p className="text-[10px] text-slate-400 mt-1">
                  {format(new Date(msg.enviada_em), 'HH:mm', { locale: ptBR })}
                </p>
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <div className="p-3 bg-white border-t border-slate-200">
            <form
              className="flex gap-2"
              onSubmit={(e) => {
                e.preventDefault()
                enviarMensagemMutation.mutate()
              }}
            >
              <Input
                className="flex-1"
                placeholder="Digite uma mensagem..."
                value={novaMensagem}
                onChange={(e) => setNovaMensagem(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault()
                    enviarMensagemMutation.mutate()
                  }
                }}
              />
              <Button type="submit" size="icon" disabled={!novaMensagem.trim() || enviarMensagemMutation.isPending}>
                <Send className="h-4 w-4" />
              </Button>
            </form>
          </div>
        </div>
      ) : (
        <div className="flex-1 flex items-center justify-center bg-slate-50 text-slate-400">
          <div className="text-center">
            <p className="text-lg font-medium">Selecione uma conversa</p>
            <p className="text-sm mt-1">Escolha uma conversa na lista para visualizar o chat</p>
          </div>
        </div>
      )}

      {/* Column 3 - Ficha */}
      {selectedId && conversa && (
        <div className="w-[300px] shrink-0 border-l border-slate-200 bg-white flex flex-col overflow-y-auto">
          <div className="p-4 border-b border-slate-200">
            <h3 className="font-semibold text-slate-900">Ficha do Proprietário</h3>
          </div>

          <div className="p-4 space-y-4 flex-1">
            <section>
              <h4 className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide mb-2">Proprietário</h4>
              <div className="space-y-1.5 text-sm">
                <Row label="Nome" value={conversa.nome} />
                <Row label="Telefone" value={conversa.telefone} />
                <Row label="ID Contato" value={conversa.contato_id?.toString()} />
                <Row label="Imobiliária" value={(conversa as any).imobiliarias?.nome} />
                <Row label="Status" value={statusLabel(conversa.status)} />
              </div>
            </section>

            <section>
              <h4 className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide mb-2">Imóvel</h4>
              <div className="space-y-1.5 text-sm">
                <Row label="Campanha" value={(conversa as any).campanhas?.nome} />
                <Row label="Rua" value={conversa.rua} />
                <Row label="Número" value={conversa.numero} />
                <Row label="Bairro" value={conversa.bairro} />
                <Row label="Cidade" value={conversa.cidade} />
                {conversa.link_referencia && (
                  <div className="flex gap-2">
                    <span className="text-xs text-slate-400 w-24 shrink-0">Link ref.</span>
                    <a
                      href={conversa.link_referencia}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs text-blue-500 hover:underline truncate"
                      title={conversa.link_referencia}
                    >
                      {conversa.link_referencia}
                    </a>
                  </div>
                )}
              </div>
            </section>
          </div>

          {/* Ações */}
          <div className="p-4 space-y-2 border-t border-slate-200">
            <Button
              variant="success"
              className="w-full"
              onClick={() => alterarStatusMutation.mutate('concluido')}
            >
              <CheckCircle2 className="h-4 w-4" />
              Finalizar Lead
            </Button>
            <Button
              className="w-full"
              onClick={() => resumoIAMutation.mutate()}
              disabled={resumoIAMutation.isPending}
            >
              <Sparkles className="h-4 w-4" />
              {resumoIAMutation.isPending ? 'Gerando...' : 'Resumo IA'}
            </Button>
            <Button
              variant="outline"
              className="w-full"
              onClick={() => criarProprietarioMutation.mutate()}
              disabled={criarProprietarioMutation.isPending}
            >
              <UserPlus className="h-4 w-4" />
              Criar Proprietário no Banco
            </Button>
            <button
              className="w-full text-sm text-slate-400 hover:text-slate-600 transition-colors py-1"
              onClick={() => alterarStatusMutation.mutate('cancelado')}
            >
              <XCircle className="h-4 w-4 inline mr-1.5" />
              Cancelar Atendimento
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

function Row({ label, value }: { label: string; value: string | null | undefined }) {
  return (
    <div className="flex gap-2">
      <span className="text-xs text-slate-400 w-24 shrink-0">{label}</span>
      <span className="text-xs text-slate-700 flex-1">{value ?? '—'}</span>
    </div>
  )
}
