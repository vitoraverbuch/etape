import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus } from 'lucide-react'
import { useForm, type Resolver } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { supabase } from '@/lib/supabase'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import { toast } from '@/hooks/useToast'
import type { Database } from '@/types/database'

type Chip = Database['public']['Tables']['chips']['Row']
type ChipInsert = Database['public']['Tables']['chips']['Insert']

const schema = z.object({
  nome: z.string().min(1, 'Nome obrigatório'),
  numero: z.string().min(1, 'Número obrigatório'),
  instancia: z.string().min(1, 'Instância obrigatória'),
  api_key: z.string().min(1, 'API Key obrigatória'),
  ativo: z.boolean().default(true),
  conectado: z.boolean().default(false),
  chip_auxiliar: z.boolean().default(false),
  webhook_envio_mensagem: z.string().optional(),
  webhook_disparo_campanha: z.string().optional(),
  webhook_campaign: z.string().optional(),
  vazao_max_hora: z.number().default(15),
})

type FormData = z.infer<typeof schema>

export default function NumerosWhatsApp() {
  const queryClient = useQueryClient()
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<Chip | null>(null)

  const { data: chips = [], isLoading } = useQuery({
    queryKey: ['chips'],
    queryFn: async () => {
      const { data, error } = await supabase.from('chips').select('*').order('nome')
      if (error) throw error
      return data as Chip[]
    },
  })

  const { register, handleSubmit, reset, setValue, watch, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema) as Resolver<FormData>,
    defaultValues: { ativo: true, conectado: false, chip_auxiliar: false, vazao_max_hora: 15 },
  })

  const ativo = watch('ativo')
  const conectado = watch('conectado')
  const chipAuxiliar = watch('chip_auxiliar')

  const upsertMutation = useMutation({
    mutationFn: async (data: FormData) => {
      const payload: ChipInsert = {
        nome: data.nome,
        numero: data.numero,
        instancia: data.instancia,
        api_key: data.api_key,
        ativo: data.ativo,
        conectado: data.conectado,
        chip_auxiliar: data.chip_auxiliar,
        webhook_envio_mensagem: data.webhook_envio_mensagem ?? null,
        webhook_disparo_campanha: data.webhook_disparo_campanha ?? null,
        webhook_campaign: data.webhook_campaign ?? null,
        msgs_hora_atual: editing?.msgs_hora_atual ?? 0,
        msgs_hoje: editing?.msgs_hoje ?? 0,
        vazao_max_hora: data.vazao_max_hora,
        ultimo_lancamento: editing?.ultimo_lancamento ?? null,
      }
      if (editing) {
        const { error } = await supabase.from('chips').update(payload).eq('id', editing.id)
        if (error) throw error
      } else {
        const { error } = await supabase.from('chips').insert(payload)
        if (error) throw error
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['chips'] })
      toast({ title: editing ? 'Chip atualizado' : 'Chip criado', variant: 'success' })
      handleClose()
    },
    onError: (err: Error) => {
      toast({ title: 'Erro', description: err.message, variant: 'destructive' })
    },
  })

  function openNew() {
    setEditing(null)
    reset({ ativo: true, conectado: false, chip_auxiliar: false, vazao_max_hora: 15 })
    setOpen(true)
  }

  function openEdit(chip: Chip) {
    setEditing(chip)
    reset({
      nome: chip.nome,
      numero: chip.numero ?? '',
      instancia: chip.instancia ?? '',
      api_key: chip.api_key ?? '',
      ativo: chip.ativo,
      conectado: chip.conectado,
      chip_auxiliar: chip.chip_auxiliar,
      webhook_envio_mensagem: chip.webhook_envio_mensagem ?? '',
      webhook_disparo_campanha: chip.webhook_disparo_campanha ?? '',
      webhook_campaign: chip.webhook_campaign ?? '',
      vazao_max_hora: chip.vazao_max_hora,
    })
    setOpen(true)
  }

  function handleClose() {
    setOpen(false)
    setEditing(null)
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Números WhatsApp</h1>
          <p className="text-sm text-slate-500">{chips.length} chips cadastrados</p>
        </div>
        <Button onClick={openNew}>
          <Plus className="h-4 w-4" />
          Novo Chip
        </Button>
      </div>

      {/* Table */}
      <div className="rounded-lg border border-slate-200 bg-white shadow-sm overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50">
              <th className="px-4 py-3 text-left font-semibold text-slate-700 whitespace-nowrap">Chip</th>
              <th className="px-4 py-3 text-left font-semibold text-slate-700">Número</th>
              <th className="px-4 py-3 text-left font-semibold text-slate-700">Instância</th>
              <th className="px-4 py-3 text-left font-semibold text-slate-700">API Key</th>
              <th className="px-4 py-3 text-left font-semibold text-slate-700">Status</th>
              <th className="px-4 py-3 text-left font-semibold text-slate-700">Conexão</th>
              <th className="px-4 py-3 text-left font-semibold text-slate-700">Aux</th>
              <th className="px-4 py-3 text-left font-semibold text-slate-700 whitespace-nowrap">Msgs/Hora</th>
              <th className="px-4 py-3 text-left font-semibold text-slate-700 whitespace-nowrap">Msgs/Hoje</th>
              <th className="px-4 py-3 text-left font-semibold text-slate-700 whitespace-nowrap">Webhook Mensagem</th>
              <th className="px-4 py-3 text-left font-semibold text-slate-700 whitespace-nowrap">Webhook Campanha</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr>
                <td colSpan={11} className="px-4 py-8 text-center text-slate-400">
                  <div className="flex justify-center">
                    <div className="h-5 w-5 animate-spin rounded-full border-2 border-slate-200 border-t-slate-700" />
                  </div>
                </td>
              </tr>
            ) : chips.length === 0 ? (
              <tr>
                <td colSpan={11} className="px-4 py-8 text-center text-slate-400">
                  Nenhum chip cadastrado
                </td>
              </tr>
            ) : (
              chips.map((chip) => (
                <tr
                  key={chip.id}
                  className="border-b border-slate-100 hover:bg-slate-50 cursor-pointer transition-colors"
                  onClick={() => openEdit(chip)}
                >
                  <td className="px-4 py-3 font-medium text-slate-900">{chip.nome}</td>
                  <td className="px-4 py-3 text-slate-600">{chip.numero ?? '—'}</td>
                  <td className="px-4 py-3 text-slate-600">{chip.instancia ?? '—'}</td>
                  <td className="px-4 py-3 text-slate-500 max-w-[120px]">
                    <span className="truncate block" title={chip.api_key ?? ''}>
                      {chip.api_key ? chip.api_key.slice(0, 12) + '...' : '—'}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant={chip.ativo ? 'success' : 'neutral'}>
                      {chip.ativo ? 'Ativo' : 'Inativo'}
                    </Badge>
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant={chip.conectado ? 'success' : 'danger'}>
                      {chip.conectado ? 'Conectado' : 'Desconectado'}
                    </Badge>
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant={chip.chip_auxiliar ? 'success' : 'neutral'}>
                      {chip.chip_auxiliar ? 'Sim' : 'Não'}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-slate-600">
                    {chip.msgs_hora_atual} / {chip.vazao_max_hora}
                  </td>
                  <td className="px-4 py-3 text-slate-600">{chip.msgs_hoje}</td>
                  <td className="px-4 py-3 text-slate-500 max-w-[180px]">
                    <span className="truncate block" title={chip.webhook_envio_mensagem ?? ''}>
                      {chip.webhook_envio_mensagem ?? '—'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-500 max-w-[180px]">
                    <span className="truncate block" title={chip.webhook_disparo_campanha ?? ''}>
                      {chip.webhook_disparo_campanha ?? '—'}
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Modal */}
      <Dialog open={open} onOpenChange={(v) => !v && handleClose()}>
        <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing ? 'Editar Chip' : 'Novo Chip'}</DialogTitle>
            <DialogDescription>Configure o número de WhatsApp e webhooks</DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit((d) => upsertMutation.mutate(d as FormData))} className="space-y-4 pt-2">
            <div className="space-y-1.5">
              <Label htmlFor="chip-nome">Nome do chip *</Label>
              <Input id="chip-nome" {...register('nome')} placeholder="Ex: vitor6551" />
              {errors.nome && <p className="text-xs text-red-500">{errors.nome.message}</p>}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="chip-numero">Número *</Label>
                <Input id="chip-numero" {...register('numero')} placeholder="5511919176551" />
                {errors.numero && <p className="text-xs text-red-500">{errors.numero.message}</p>}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="chip-instancia">Instância *</Label>
                <Input id="chip-instancia" {...register('instancia')} />
                {errors.instancia && <p className="text-xs text-red-500">{errors.instancia.message}</p>}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="chip-apikey">API Key *</Label>
              <Input id="chip-apikey" {...register('api_key')} />
              {errors.api_key && <p className="text-xs text-red-500">{errors.api_key.message}</p>}
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label>Ativo</Label>
                <button
                  type="button"
                  onClick={() => setValue('ativo', !ativo)}
                >
                  <Badge variant={ativo ? 'success' : 'neutral'}>{ativo ? 'Ativo' : 'Inativo'}</Badge>
                </button>
              </div>
              <div className="space-y-1.5">
                <Label>Conexão</Label>
                <button
                  type="button"
                  onClick={() => setValue('conectado', !conectado)}
                >
                  <Badge variant={conectado ? 'success' : 'danger'}>{conectado ? 'Conectado' : 'Desconectado'}</Badge>
                </button>
              </div>
              <div className="space-y-1.5">
                <Label>Chip Auxiliar</Label>
                <button
                  type="button"
                  onClick={() => setValue('chip_auxiliar', !chipAuxiliar)}
                >
                  <Badge variant={chipAuxiliar ? 'success' : 'neutral'}>{chipAuxiliar ? 'Sim' : 'Não'}</Badge>
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="chip-webhook-mensagem">Webhook Envio de Mensagem</Label>
              <Input
                id="chip-webhook-mensagem"
                {...register('webhook_envio_mensagem')}
                placeholder="https://n8n.example.com/webhook/..."
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="chip-webhook-campanha">Webhook Disparo de Campanha</Label>
              <Input
                id="chip-webhook-campanha"
                {...register('webhook_disparo_campanha')}
                placeholder="https://n8n.example.com/webhook/..."
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="chip-webhook-campaign">Webhook Campaign (opcional)</Label>
              <Input
                id="chip-webhook-campaign"
                {...register('webhook_campaign')}
                placeholder="https://n8n.example.com/webhook/..."
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="chip-vazao">Vazão máxima (msgs/hora)</Label>
              <Input
                id="chip-vazao"
                type="number"
                {...register('vazao_max_hora', { valueAsNumber: true })}
                placeholder="15"
              />
            </div>

            <DialogFooter>
              <button
                type="button"
                onClick={handleClose}
                className="text-sm text-slate-500 hover:text-slate-700 transition-colors px-3"
              >
                Cancelar
              </button>
              <Button type="submit" disabled={upsertMutation.isPending}>
                {upsertMutation.isPending ? 'Salvando...' : 'Salvar'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
