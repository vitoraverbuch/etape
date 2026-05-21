import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  Plus,
  Search,
  Download,
  Eye,
  EyeOff,
  Rocket,
  Clock,
  Trash2,
  ClipboardList,
  FileText,
} from 'lucide-react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { supabase } from '@/lib/supabase'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { toast } from '@/hooks/useToast'
import type { Database } from '@/types/database'

type Campanha = Database['public']['Tables']['campanhas']['Row']
type ListaContato = Database['public']['Tables']['listas_contatos']['Row']
type Imobiliaria = Database['public']['Tables']['imobiliarias']['Row']

const novaCampanhaSchema = z.object({
  nome: z.string().min(1, 'Nome obrigatório'),
  imobiliaria_id: z.string().optional(),
  rua: z.string().optional(),
  numero: z.string().optional(),
  bairro: z.string().optional(),
  cidade: z.string().optional(),
  prompt_campanha: z.string().optional(),
  link_imovel: z.string().optional(),
  mensagem_disparo: z.string().optional(),
})
type NovaCampanhaForm = z.infer<typeof novaCampanhaSchema>

const gerarListaSchema = z.object({
  telefones: z.string().min(1, 'Cole ao menos um número'),
})
type GerarListaForm = z.infer<typeof gerarListaSchema>

function statusBadge(status: Campanha['status']) {
  const map: Record<Campanha['status'], { label: string; variant: 'success' | 'warning' | 'neutral' | 'purple' | 'danger' }> = {
    preparacao: { label: 'Preparação', variant: 'neutral' },
    aguardando_verificacao: { label: 'Aguardando Verificação', variant: 'warning' },
    ativa: { label: 'Ativa', variant: 'success' },
    pausada: { label: 'Pausada', variant: 'warning' },
    concluida: { label: 'Concluída', variant: 'purple' },
  }
  const s = map[status]
  return <Badge variant={s.variant}>{s.label}</Badge>
}

export default function Campanhas() {
  const queryClient = useQueryClient()
  const [search, setSearch] = useState('')
  const [showEnviadas, setShowEnviadas] = useState(false)
  const [openNovaCampanha, setOpenNovaCampanha] = useState(false)
  const [openGerarLista, setOpenGerarLista] = useState(false)
  const [gerarListaTab, setGerarListaTab] = useState<'texto' | 'upload'>('texto')

  const { data: campanhas = [], isLoading } = useQuery({
    queryKey: ['campanhas'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('campanhas')
        .select('*, imobiliarias(nome)')
        .order('data_criacao', { ascending: false })
      if (error) throw error
      return data as (Campanha & { imobiliarias: { nome: string } | null })[]
    },
  })

  const { data: listas = [] } = useQuery({
    queryKey: ['listas_contatos', showEnviadas],
    queryFn: async () => {
      let q = supabase.from('listas_contatos').select('*').order('created_at', { ascending: false })
      if (!showEnviadas) q = q.eq('enviada', false)
      const { data, error } = await q
      if (error) throw error
      return data as ListaContato[]
    },
  })

  const { data: imobiliarias = [] } = useQuery({
    queryKey: ['imobiliarias'],
    queryFn: async () => {
      const { data } = await supabase.from('imobiliarias').select('id, nome').order('nome')
      return (data ?? []) as Imobiliaria[]
    },
  })

  const novaCampanhaForm = useForm<NovaCampanhaForm>({
    resolver: zodResolver(novaCampanhaSchema),
  })
  const gerarListaForm = useForm<GerarListaForm>({
    resolver: zodResolver(gerarListaSchema),
  })

  const criarCampanhaMutation = useMutation({
    mutationFn: async (data: NovaCampanhaForm) => {
      const { error } = await supabase.from('campanhas').insert({
        nome: data.nome,
        imobiliaria_id: data.imobiliaria_id ?? null,
        rua: data.rua ?? null,
        numero: data.numero ?? null,
        bairro: data.bairro ?? null,
        cidade: data.cidade ?? null,
        prompt_campanha: data.prompt_campanha ?? null,
        link_imovel: data.link_imovel ?? null,
        mensagem_disparo: data.mensagem_disparo ?? null,
        partes: 1,
        status: 'preparacao',
        usa_ia: false,
        data_criacao: new Date().toISOString(),
      })
      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['campanhas'] })
      toast({ title: 'Campanha criada', variant: 'success' })
      setOpenNovaCampanha(false)
      novaCampanhaForm.reset()
    },
    onError: (err: Error) => toast({ title: 'Erro', description: err.message, variant: 'destructive' }),
  })

  const gerarListaMutation = useMutation({
    mutationFn: async (data: GerarListaForm) => {
      const { error } = await supabase.functions.invoke('process-contact-list', {
        body: { telefones: data.telefones },
      })
      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['listas_contatos'] })
      toast({ title: 'Lista gerada com sucesso', variant: 'success' })
      setOpenGerarLista(false)
      gerarListaForm.reset()
    },
    onError: (err: Error) => toast({ title: 'Erro', description: err.message, variant: 'destructive' }),
  })

  const lancarCampanhaMutation = useMutation({
    mutationFn: async (campanha: Campanha) => {
      await supabase.from('campanhas').update({ status: 'ativa', data_lancamento: new Date().toISOString() }).eq('id', campanha.id)
      const { error } = await supabase.functions.invoke('launch-campaign', { body: { campanha_id: campanha.id } })
      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['campanhas'] })
      toast({ title: 'Campanha lançada!', variant: 'success' })
    },
    onError: (err: Error) => toast({ title: 'Erro ao lançar', description: err.message, variant: 'destructive' }),
  })

  const deletarCampanhaMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('campanhas').delete().eq('id', id)
      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['campanhas'] })
      toast({ title: 'Campanha removida', variant: 'success' })
    },
  })

  const toggleIAMutation = useMutation({
    mutationFn: async ({ id, usa_ia }: { id: string; usa_ia: boolean }) => {
      await supabase.from('campanhas').update({ usa_ia }).eq('id', id)
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['campanhas'] }),
  })

  const campsPorStatus = (status: Campanha['status']) =>
    campanhas.filter((c) => c.status === status && c.nome.toLowerCase().includes(search.toLowerCase()))

  const preparacao = campsPorStatus('preparacao')
  const aguardando = campsPorStatus('aguardando_verificacao')

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div>
            <h1 className="text-xl font-semibold text-slate-900">Campanhas</h1>
            <p className="text-sm text-slate-500">{campanhas.length} campanhas cadastradas</p>
          </div>
          <div className="relative">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
            <Input
              className="pl-8 w-64"
              placeholder="Buscar campanha..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setOpenGerarLista(true)}>
            <FileText className="h-4 w-4" />
            Gerar Lista de Contatos
          </Button>
          <Button onClick={() => setOpenNovaCampanha(true)}>
            <Plus className="h-4 w-4" />
            Nova Campanha
          </Button>
        </div>
      </div>

      {/* Listas Pendentes */}
      <div className="rounded-lg border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200">
          <h2 className="font-semibold text-slate-900">Listas Pendentes</h2>
          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
              <Input className="pl-7 h-7 text-xs w-48" placeholder="Pesquisar lista..." />
            </div>
            <button
              className="flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-700"
              onClick={() => setShowEnviadas(!showEnviadas)}
            >
              {showEnviadas ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              {showEnviadas ? 'Ocultar enviadas' : 'Mostrar enviadas'}
            </button>
          </div>
        </div>
        <div className="divide-y divide-slate-100">
          {listas.length === 0 ? (
            <p className="px-4 py-6 text-sm text-slate-400 text-center">Nenhuma lista pendente</p>
          ) : (
            listas.map((lista) => (
              <div key={lista.id} className="flex items-center justify-between px-4 py-3">
                <div className="flex items-center gap-3">
                  <FileText className="h-4 w-4 text-slate-400 shrink-0" />
                  <div>
                    <p className="text-sm font-medium text-slate-900">{lista.nome}</p>
                    <p className="text-xs text-slate-400">
                      {lista.total_contatos} contatos —{' '}
                      {lista.data ? format(new Date(lista.data), 'dd/MM/yyyy', { locale: ptBR }) : '—'} —{' '}
                      {lista.criado_por ?? 'Operador'}
                    </p>
                  </div>
                </div>
                {lista.arquivo_url && (
                  <a href={lista.arquivo_url} download className="text-slate-500 hover:text-slate-700">
                    <Download className="h-4 w-4" />
                  </a>
                )}
              </div>
            ))
          )}
        </div>
      </div>

      {/* Aguardando Verificação */}
      {aguardando.length > 0 && (
        <div className="rounded-lg border-l-4 border-l-orange-400 border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center gap-2 px-4 py-3 border-b border-slate-200">
            <ClipboardList className="h-4 w-4 text-orange-500" />
            <h2 className="font-semibold text-slate-900">Campanhas Aguardando Verificação</h2>
          </div>
          <div className="divide-y divide-slate-100">
            {aguardando.map((c) => (
              <div key={c.id} className="flex items-center justify-between px-4 py-3">
                <div>
                  <p className="text-sm font-medium text-slate-900">{c.nome}</p>
                  <p className="text-xs text-slate-400">
                    {(c as any).imobiliarias?.nome ?? '—'} — {[c.rua, c.numero, c.cidade].filter(Boolean).join(', ')}
                  </p>
                </div>
                <Button size="sm" variant="warning">
                  <ClipboardList className="h-3.5 w-3.5" />
                  Verificar no CRM
                </Button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Em Preparação */}
      <div className="rounded-lg border border-slate-200 bg-white shadow-sm overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200">
          <h2 className="font-semibold text-slate-900">Campanhas em Preparação</h2>
        </div>
        {isLoading ? (
          <div className="p-8 text-center">
            <div className="inline-block h-5 w-5 animate-spin rounded-full border-2 border-slate-200 border-t-slate-700" />
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200">
                <th className="px-4 py-3 text-left font-semibold text-slate-700">Nome</th>
                <th className="px-4 py-3 text-left font-semibold text-slate-700">Imobiliária</th>
                <th className="px-4 py-3 text-left font-semibold text-slate-700">Endereço</th>
                <th className="px-4 py-3 text-left font-semibold text-slate-700">Partes</th>
                <th className="px-4 py-3 text-left font-semibold text-slate-700">Data</th>
                <th className="px-4 py-3 text-left font-semibold text-slate-700">Ações</th>
              </tr>
            </thead>
            <tbody>
              {preparacao.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                    Nenhuma campanha em preparação
                  </td>
                </tr>
              ) : (
                preparacao.map((c) => (
                  <tr key={c.id} className="border-b border-slate-100 hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-900">{c.nome}</div>
                      <div className="text-xs text-slate-400 mt-0.5">
                        Parte 1 &nbsp;
                        <span className="inline-flex items-center rounded-full bg-orange-100 px-2 py-0.5 text-[10px] font-medium text-orange-700">
                          Preparação
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{(c as any).imobiliarias?.nome ?? '—'}</td>
                    <td className="px-4 py-3 text-slate-600 text-xs">
                      {[c.rua, c.numero, c.bairro, c.cidade].filter(Boolean).join(', ') || '—'}
                    </td>
                    <td className="px-4 py-3 text-slate-600">{c.partes}</td>
                    <td className="px-4 py-3 text-slate-600 text-xs">
                      {c.data_criacao ? format(new Date(c.data_criacao), 'dd/MM/yyyy', { locale: ptBR }) : '—'}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <label className="flex items-center gap-1 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={c.usa_ia}
                            onChange={(e) => toggleIAMutation.mutate({ id: c.id, usa_ia: e.target.checked })}
                            className="w-3.5 h-3.5 rounded"
                          />
                          <span className="text-xs text-slate-600">IA</span>
                        </label>
                        <Button
                          size="sm"
                          variant="success"
                          onClick={() => lancarCampanhaMutation.mutate(c)}
                          disabled={lancarCampanhaMutation.isPending}
                        >
                          <Rocket className="h-3.5 w-3.5" />
                          Lançar Agora
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          title="Agendar (Fila)"
                        >
                          <Clock className="h-3.5 w-3.5" />
                        </Button>
                        <button
                          className="text-red-400 hover:text-red-600 transition-colors"
                          onClick={() => {
                            if (confirm('Remover esta campanha?')) deletarCampanhaMutation.mutate(c.id)
                          }}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        )}
      </div>

      {/* Modal Nova Campanha */}
      <Dialog open={openNovaCampanha} onOpenChange={setOpenNovaCampanha}>
        <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Nova Campanha</DialogTitle>
            <DialogDescription>Preencha os dados e selecione a lista de contatos</DialogDescription>
          </DialogHeader>
          <form onSubmit={novaCampanhaForm.handleSubmit((d) => criarCampanhaMutation.mutate(d))} className="space-y-4 pt-2">
            <div className="space-y-3">
              <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Informações Básicas</h3>
              <div className="space-y-1.5">
                <Label>Nome da campanha *</Label>
                <Input {...novaCampanhaForm.register('nome')} placeholder="Ex: Captação Anita 1400" />
                {novaCampanhaForm.formState.errors.nome && (
                  <p className="text-xs text-red-500">{novaCampanhaForm.formState.errors.nome.message}</p>
                )}
              </div>
              <div className="space-y-1.5">
                <Label>Imobiliária</Label>
                <Select onValueChange={(v) => novaCampanhaForm.setValue('imobiliaria_id', v)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecionar imobiliária..." />
                  </SelectTrigger>
                  <SelectContent>
                    {imobiliarias.map((i) => (
                      <SelectItem key={i.id} value={i.id}>{i.nome}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-3">
              <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Endereço</h3>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Rua</Label>
                  <Input {...novaCampanhaForm.register('rua')} />
                </div>
                <div className="space-y-1.5">
                  <Label>Número</Label>
                  <Input {...novaCampanhaForm.register('numero')} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Bairro</Label>
                  <Input {...novaCampanhaForm.register('bairro')} />
                </div>
                <div className="space-y-1.5">
                  <Label>Cidade</Label>
                  <Input {...novaCampanhaForm.register('cidade')} />
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Informações da Campanha</h3>
              <div className="space-y-1.5">
                <Label>Prompt da campanha (para a IA)</Label>
                <Textarea {...novaCampanhaForm.register('prompt_campanha')} rows={3} />
              </div>
              <div className="space-y-1.5">
                <Label>Link do imóvel (opcional)</Label>
                <Input {...novaCampanhaForm.register('link_imovel')} placeholder="https://..." />
              </div>
              <div className="space-y-1.5">
                <Label>Mensagem de disparo</Label>
                <Textarea
                  {...novaCampanhaForm.register('mensagem_disparo')}
                  rows={4}
                  placeholder="Ex: Olá! Temos uma oportunidade incrível para você..."
                />
              </div>
            </div>

            <DialogFooter>
              <button
                type="button"
                onClick={() => setOpenNovaCampanha(false)}
                className="text-sm text-slate-500 hover:text-slate-700 px-3"
              >
                Cancelar
              </button>
              <Button type="submit" disabled={criarCampanhaMutation.isPending}>
                {criarCampanhaMutation.isPending ? 'Criando...' : 'Gerar Campanha'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal Gerar Lista */}
      <Dialog open={openGerarLista} onOpenChange={setOpenGerarLista}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Gerar Lista de Contatos</DialogTitle>
            <DialogDescription>Normalize telefones para uso em campanhas</DialogDescription>
          </DialogHeader>

          <div className="flex border-b border-slate-200 mb-4">
            {(['texto', 'upload'] as const).map((tab) => (
              <button
                key={tab}
                className={`px-4 py-2 text-sm font-medium transition-colors border-b-2 -mb-px ${
                  gerarListaTab === tab
                    ? 'border-slate-900 text-slate-900'
                    : 'border-transparent text-slate-500 hover:text-slate-700'
                }`}
                onClick={() => setGerarListaTab(tab)}
              >
                {tab === 'texto' ? 'Inserir por Texto' : 'Upload de Planilha'}
              </button>
            ))}
          </div>

          {gerarListaTab === 'texto' && (
            <form onSubmit={gerarListaForm.handleSubmit((d) => gerarListaMutation.mutate(d))} className="space-y-4">
              <div className="space-y-1.5">
                <Label>Cole os números separados por ENTER.</Label>
                <Textarea
                  {...gerarListaForm.register('telefones')}
                  rows={10}
                  placeholder={'51999999999\n51988888888\n51977777777'}
                  className="font-mono text-sm"
                />
                {gerarListaForm.formState.errors.telefones && (
                  <p className="text-xs text-red-500">{gerarListaForm.formState.errors.telefones.message}</p>
                )}
              </div>
              <DialogFooter>
                <button
                  type="button"
                  onClick={() => setOpenGerarLista(false)}
                  className="text-sm text-slate-500 hover:text-slate-700 px-3"
                >
                  Cancelar
                </button>
                <Button
                  type="submit"
                  disabled={gerarListaMutation.isPending || !gerarListaForm.watch('telefones')}
                >
                  {gerarListaMutation.isPending ? 'Processando...' : 'Processar'}
                </Button>
              </DialogFooter>
            </form>
          )}

          {gerarListaTab === 'upload' && (
            <div className="space-y-4">
              <div className="flex flex-col items-center justify-center border-2 border-dashed border-slate-200 rounded-lg p-8 text-center">
                <FileText className="h-8 w-8 text-slate-400 mb-2" />
                <p className="text-sm text-slate-500">Arraste um arquivo .xlsx ou .csv</p>
                <p className="text-xs text-slate-400 mt-1">ou clique para selecionar</p>
                <input type="file" accept=".xlsx,.csv" className="mt-3" />
              </div>
              <DialogFooter>
                <button
                  onClick={() => setOpenGerarLista(false)}
                  className="text-sm text-slate-500 hover:text-slate-700 px-3"
                >
                  Cancelar
                </button>
                <Button>Processar</Button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
