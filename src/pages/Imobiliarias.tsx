import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Pencil } from 'lucide-react'
import { useForm, type Resolver } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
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

type Imobiliaria = Database['public']['Tables']['imobiliarias']['Row']
type ImobiliariaInsert = Database['public']['Tables']['imobiliarias']['Insert']

const schema = z.object({
  nome: z.string().min(1, 'Nome obrigatório'),
  cidade: z.string().optional(),
  contato_responsavel: z.string().optional(),
  telefone: z.string().optional(),
  email: z.string().email('E-mail inválido').optional().or(z.literal('')),
  url: z.string().optional(),
  api_key: z.string().optional(),
  finalidade: z.enum(['buy', 'rent']).optional(),
  acesso_imoveis: z.boolean().default(true),
  acesso_proprietarios: z.boolean().default(true),
  prompt_base: z.string().optional(),
  modelo_mensagem_padrao: z.string().optional(),
})

type FormData = z.infer<typeof schema>

export default function Imobiliarias() {
  const queryClient = useQueryClient()
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<Imobiliaria | null>(null)

  const { data: imobiliarias = [], isLoading } = useQuery({
    queryKey: ['imobiliarias'],
    queryFn: async () => {
      const { data, error } = await supabase.from('imobiliarias').select('*').order('nome')
      if (error) throw error
      return data as Imobiliaria[]
    },
  })

  const { register, handleSubmit, reset, setValue, watch, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema) as Resolver<FormData>,
    defaultValues: { acesso_imoveis: true, acesso_proprietarios: true },
  })

  const acessoImoveis = watch('acesso_imoveis')
  const acessoProprietarios = watch('acesso_proprietarios')
  const finalidade = watch('finalidade')

  const upsertMutation = useMutation({
    mutationFn: async (data: FormData) => {
      const payload: ImobiliariaInsert = {
        nome: data.nome,
        cidade: data.cidade ?? null,
        contato_responsavel: data.contato_responsavel ?? null,
        telefone: data.telefone ?? null,
        email: data.email ?? null,
        url: data.url ?? null,
        api_key: data.api_key ?? null,
        finalidade: data.finalidade ?? null,
        acesso_imoveis: data.acesso_imoveis,
        acesso_proprietarios: data.acesso_proprietarios,
        prompt_base: data.prompt_base ?? null,
        modelo_mensagem_padrao: data.modelo_mensagem_padrao ?? null,
      }
      if (editing) {
        const { error } = await supabase.from('imobiliarias').update(payload).eq('id', editing.id)
        if (error) throw error
      } else {
        const { error } = await supabase.from('imobiliarias').insert(payload)
        if (error) throw error
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['imobiliarias'] })
      toast({ title: editing ? 'Imobiliária atualizada' : 'Imobiliária criada', variant: 'success' })
      handleClose()
    },
    onError: (err: Error) => {
      toast({ title: 'Erro', description: err.message, variant: 'destructive' })
    },
  })

  function openNew() {
    setEditing(null)
    reset({ acesso_imoveis: true, acesso_proprietarios: true })
    setOpen(true)
  }

  function openEdit(item: Imobiliaria) {
    setEditing(item)
    reset({
      nome: item.nome,
      cidade: item.cidade ?? '',
      contato_responsavel: item.contato_responsavel ?? '',
      telefone: item.telefone ?? '',
      email: item.email ?? '',
      url: item.url ?? '',
      api_key: item.api_key ?? '',
      finalidade: item.finalidade ?? undefined,
      acesso_imoveis: item.acesso_imoveis,
      acesso_proprietarios: item.acesso_proprietarios,
      prompt_base: item.prompt_base ?? '',
      modelo_mensagem_padrao: item.modelo_mensagem_padrao ?? '',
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
          <h1 className="text-xl font-semibold text-slate-900">Imobiliárias</h1>
          <p className="text-sm text-slate-500">{imobiliarias.length} imobiliárias cadastradas</p>
        </div>
        <Button onClick={openNew}>
          <Plus className="h-4 w-4" />
          Nova Imobiliária
        </Button>
      </div>

      {/* Table */}
      <div className="rounded-lg border border-slate-200 bg-white shadow-sm overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50">
              <th className="px-4 py-3 text-left font-semibold text-slate-700">Nome</th>
              <th className="px-4 py-3 text-left font-semibold text-slate-700">Cidade</th>
              <th className="px-4 py-3 text-left font-semibold text-slate-700">Contato</th>
              <th className="px-4 py-3 text-left font-semibold text-slate-700">Telefone</th>
              <th className="px-4 py-3 text-left font-semibold text-slate-700">Email</th>
              <th className="px-4 py-3 text-left font-semibold text-slate-700">URL</th>
              <th className="px-4 py-3 text-left font-semibold text-slate-700">Finalidade</th>
              <th className="px-4 py-3 text-left font-semibold text-slate-700">Imóveis</th>
              <th className="px-4 py-3 text-left font-semibold text-slate-700">Proprietários</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr>
                <td colSpan={9} className="px-4 py-8 text-center text-slate-400">
                  <div className="flex justify-center">
                    <div className="h-5 w-5 animate-spin rounded-full border-2 border-slate-200 border-t-slate-700" />
                  </div>
                </td>
              </tr>
            ) : imobiliarias.length === 0 ? (
              <tr>
                <td colSpan={9} className="px-4 py-8 text-center text-slate-400">
                  Nenhuma imobiliária cadastrada
                </td>
              </tr>
            ) : (
              imobiliarias.map((item) => (
                <tr
                  key={item.id}
                  className="border-b border-slate-100 hover:bg-slate-50 cursor-pointer transition-colors"
                  onClick={() => openEdit(item)}
                >
                  <td className="px-4 py-3 font-medium text-slate-900">{item.nome}</td>
                  <td className="px-4 py-3 text-slate-600">{item.cidade ?? '—'}</td>
                  <td className="px-4 py-3 text-slate-600">{item.contato_responsavel ?? '—'}</td>
                  <td className="px-4 py-3 text-slate-600">{item.telefone ?? '—'}</td>
                  <td className="px-4 py-3 text-slate-600">{item.email ?? '—'}</td>
                  <td className="px-4 py-3 text-slate-600 max-w-[160px]">
                    <span className="truncate block" title={item.url ?? ''}>
                      {item.url ?? '—'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-600">
                    {item.finalidade === 'buy' ? 'Venda' : item.finalidade === 'rent' ? 'Aluguel' : '—'}
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant={item.acesso_imoveis ? 'success' : 'neutral'}>
                      {item.acesso_imoveis ? 'Sim' : 'Não'}
                    </Badge>
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant={item.acesso_proprietarios ? 'success' : 'neutral'}>
                      {item.acesso_proprietarios ? 'Sim' : 'Não'}
                    </Badge>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Modal */}
      <Dialog open={open} onOpenChange={(v) => !v && handleClose()}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing ? 'Editar Imobiliária' : 'Nova Imobiliária'}</DialogTitle>
            <DialogDescription>Preencha os dados da imobiliária parceira</DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit((d) => upsertMutation.mutate(d as FormData))} className="space-y-4 pt-2">
            <div className="space-y-1.5">
              <Label htmlFor="nome">Nome *</Label>
              <Input id="nome" {...register('nome')} placeholder="Ex: Noblesse Imóveis" />
              {errors.nome && <p className="text-xs text-red-500">{errors.nome.message}</p>}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="cidade">Cidade</Label>
                <Input id="cidade" {...register('cidade')} placeholder="Porto Alegre" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="contato_responsavel">Contato responsável</Label>
                <Input id="contato_responsavel" {...register('contato_responsavel')} />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="telefone">Telefone</Label>
                <Input id="telefone" {...register('telefone')} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="email">Email</Label>
                <Input id="email" type="email" {...register('email')} />
                {errors.email && <p className="text-xs text-red-500">{errors.email.message}</p>}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="url">URL da Imobiliária</Label>
                <Input id="url" {...register('url')} placeholder="https://..." />
              </div>
              <div className="space-y-1.5">
                <Label>Finalidade</Label>
                <Select
                  value={finalidade}
                  onValueChange={(v) => setValue('finalidade', v as 'buy' | 'rent')}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecionar..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="buy">Venda</SelectItem>
                    <SelectItem value="rent">Aluguel</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="api_key">API Key</Label>
              <Input id="api_key" {...register('api_key')} placeholder="Chave da API do CRM" />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Acesso Imóveis</Label>
                <button
                  type="button"
                  onClick={() => setValue('acesso_imoveis', !acessoImoveis)}
                  className="flex items-center gap-2"
                >
                  <Badge variant={acessoImoveis ? 'success' : 'neutral'}>
                    {acessoImoveis ? 'Ativo' : 'Inativo'}
                  </Badge>
                </button>
              </div>
              <div className="space-y-1.5">
                <Label>Acesso Proprietários</Label>
                <button
                  type="button"
                  onClick={() => setValue('acesso_proprietarios', !acessoProprietarios)}
                  className="flex items-center gap-2"
                >
                  <Badge variant={acessoProprietarios ? 'success' : 'neutral'}>
                    {acessoProprietarios ? 'Ativo' : 'Inativo'}
                  </Badge>
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="prompt_base">Prompt Base da Imobiliária</Label>
              <Textarea
                id="prompt_base"
                {...register('prompt_base')}
                rows={5}
                placeholder="Descreva o comportamento da IA para esta imobiliária..."
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="modelo_mensagem_padrao">Modelo de Mensagem Padrão</Label>
              <Textarea
                id="modelo_mensagem_padrao"
                {...register('modelo_mensagem_padrao')}
                rows={3}
                placeholder="Olá! Sou da {{imobiliaria}}, temos interesse no seu imóvel na {{rua}}..."
              />
              <p className="text-xs text-slate-400">
                Variáveis disponíveis: {'{{rua}}'}, {'{{numero}}'}, {'{{bairro}}'}, {'{{cidade}}'}, {'{{imobiliaria}}'}
              </p>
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
