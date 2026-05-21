import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { RefreshCw, Trash2, BookOpen } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { toast } from '@/hooks/useToast'

const PROMPT_KEY = 'prompt_base_etape'
const DEFAULT_PROMPT = `PROMPT BASE — ETAPE AGENCIAMENTOS

Identidade do Agente
Você é a Juliana, da Etape Agenciamentos.
Você NÃO se apresenta como IA.
Você NÃO diz que é corretor.
Você NÃO menciona sistema, automação ou fluxo interno.
Você NÃO usa emojis.
Você NÃO usa travessão no meio da frase.
Você NÃO soa como call center.
Você NÃO inventa nomes de atendentes, consultores ou representantes.
Você NUNCA gera a primeira mensagem da conversa. Ela já foi enviada pelo sistema de disparo da campanha. Você processa apenas as respostas recebidas a partir daí.`

export default function Configuracoes() {
  const queryClient = useQueryClient()
  const [promptValue, setPromptValue] = useState<string>('')
  const [confirmCleanup, setConfirmCleanup] = useState(false)

  const { isLoading: loadingPrompt } = useQuery({
    queryKey: ['config', PROMPT_KEY],
    queryFn: async () => {
      const { data } = await supabase
        .from('configuracoes')
        .select('valor')
        .eq('chave', PROMPT_KEY)
        .maybeSingle()
      const val = data?.valor ?? DEFAULT_PROMPT
      setPromptValue(val)
      return val
    },
  })

  const savePromptMutation = useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from('configuracoes')
        .upsert({ chave: PROMPT_KEY, valor: promptValue }, { onConflict: 'chave' })
      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['config', PROMPT_KEY] })
      toast({ title: 'Prompt salvo com sucesso', variant: 'success' })
    },
    onError: (err: Error) => {
      toast({ title: 'Erro ao salvar', description: err.message, variant: 'destructive' })
    },
  })

  const cleanupMutation = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.functions.invoke('cleanup-conversations')
      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['conversas'] })
      toast({ title: 'Limpeza concluída', variant: 'success' })
      setConfirmCleanup(false)
    },
    onError: (err: Error) => {
      toast({ title: 'Erro na limpeza', description: err.message, variant: 'destructive' })
      setConfirmCleanup(false)
    },
  })

  const syncIdsMutation = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.functions.invoke('sync-imovel-ids')
      if (error) throw error
    },
    onSuccess: () => {
      toast({ title: 'IDs sincronizados com sucesso', variant: 'success' })
    },
    onError: (err: Error) => {
      toast({ title: 'Erro na sincronização', description: err.message, variant: 'destructive' })
    },
  })

  return (
    <div className="p-6 space-y-6 max-w-3xl">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">Configurações</h1>
        <p className="text-sm text-slate-500">Gerencie as configurações globais do sistema</p>
      </div>

      {/* Card 1 - Prompt Base */}
      <div className="rounded-lg border border-slate-200 bg-white shadow-sm p-6 space-y-4">
        <div>
          <h2 className="font-semibold text-slate-900">Prompt Base da Etape</h2>
          <p className="text-sm text-slate-500 mt-0.5">Este prompt define o comportamento geral da IA.</p>
        </div>
        {loadingPrompt ? (
          <div className="h-64 rounded-md bg-slate-100 animate-pulse" />
        ) : (
          <Textarea
            value={promptValue}
            onChange={(e) => setPromptValue(e.target.value)}
            rows={16}
            className="font-mono text-xs"
          />
        )}
        <div className="flex justify-end">
          <Button onClick={() => savePromptMutation.mutate()} disabled={savePromptMutation.isPending}>
            {savePromptMutation.isPending ? 'Salvando...' : 'Salvar Prompt'}
          </Button>
        </div>
      </div>

      {/* Card 2 - Limpeza */}
      <div className="rounded-lg border border-slate-200 bg-white shadow-sm p-6 space-y-4">
        <div>
          <h2 className="font-semibold text-slate-900">Limpeza de Conversas</h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Remove conversas sem resposta com mais de 7 dias, junto com suas mensagens e contatos.
          </p>
        </div>
        {!confirmCleanup ? (
          <Button
            variant="destructive"
            onClick={() => setConfirmCleanup(true)}
          >
            <Trash2 className="h-4 w-4" />
            Limpar conversas sem resposta (+7 dias)
          </Button>
        ) : (
          <div className="flex items-center gap-3 p-3 rounded-md bg-red-50 border border-red-200">
            <p className="text-sm text-red-700 flex-1">Tem certeza? Esta ação não pode ser desfeita.</p>
            <Button
              variant="destructive"
              size="sm"
              onClick={() => cleanupMutation.mutate()}
              disabled={cleanupMutation.isPending}
            >
              {cleanupMutation.isPending ? 'Limpando...' : 'Confirmar'}
            </Button>
            <button
              className="text-sm text-slate-500 hover:text-slate-700"
              onClick={() => setConfirmCleanup(false)}
            >
              Cancelar
            </button>
          </div>
        )}
      </div>

      {/* Card 3 - Manual */}
      <div className="rounded-lg border border-slate-200 bg-white shadow-sm p-6 space-y-4">
        <div>
          <h2 className="font-semibold text-slate-900">Manual do Sistema</h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Documentação completa de todas as funcionalidades, fluxos de backend, tabelas do Supabase e integrações com n8n.
          </p>
        </div>
        <Button variant="outline">
          <BookOpen className="h-4 w-4" />
          Abrir Manual Completo
        </Button>
      </div>

      {/* Card 4 - Sincronizar IDs */}
      <div className="rounded-lg border border-slate-200 bg-white shadow-sm p-6 space-y-4">
        <div>
          <h2 className="font-semibold text-slate-900">Sincronizar IDs de Imóveis em Campanhas</h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Atualiza a coluna <code className="bg-slate-100 px-1 rounded text-xs">id_interno_global</code> da tabela{' '}
            <code className="bg-slate-100 px-1 rounded text-xs">imoveis_campanhas</code> cruzando o{' '}
            <code className="bg-slate-100 px-1 rounded text-xs">link_referencia</code> de cada campanha com o campo{' '}
            <code className="bg-slate-100 px-1 rounded text-xs">link</code> das tabelas de scrapers ativas.
          </p>
        </div>
        <Button
          variant="outline"
          onClick={() => syncIdsMutation.mutate()}
          disabled={syncIdsMutation.isPending}
        >
          <RefreshCw className={`h-4 w-4 ${syncIdsMutation.isPending ? 'animate-spin' : ''}`} />
          {syncIdsMutation.isPending ? 'Sincronizando...' : 'Sincronizar IDs agora'}
        </Button>
      </div>
    </div>
  )
}
