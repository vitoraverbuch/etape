import { useState, useCallback } from 'react'
import { useInfiniteQuery } from '@tanstack/react-query'
import {
  Search,
  RefreshCw,
  Home,
  BedDouble,
  Bath,
  Car,
  MapPin,
} from 'lucide-react'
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
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import type { Database } from '@/types/database'

type Imovel = Database['public']['Tables']['imoveis_mercado']['Row']

const PAGE_SIZE = 20

export default function ImoveisMercado() {
  const [search, setSearch] = useState('')
  const [finalidade, setFinalidade] = useState('todos')
  const [tipo, setTipo] = useState('todos')
  const [imobiliaria, setImobiliaria] = useState('todos')
  const [apenasDuplicados, setApenasDuplicados] = useState(false)
  const [mostrarOcultos, setMostrarOcultos] = useState(false)
  const [updatedAt] = useState(() => format(new Date(), 'HH:mm:ss', { locale: ptBR }))

  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isLoading,
    refetch,
  } = useInfiniteQuery({
    queryKey: ['imoveis', search, finalidade, tipo, imobiliaria, apenasDuplicados, mostrarOcultos],
    queryFn: async ({ pageParam = 0 }) => {
      let q = supabase
        .from('imoveis_mercado')
        .select('*', { count: 'exact' })
        .order('atualizado_em', { ascending: false })
        .range(pageParam * PAGE_SIZE, (pageParam + 1) * PAGE_SIZE - 1)

      if (!mostrarOcultos) q = q.eq('oculto', false)
      if (apenasDuplicados) q = q.eq('possivel_duplicata', true)
      if (finalidade !== 'todos') q = q.ilike('finalidade', `%${finalidade}%`)
      if (tipo !== 'todos') q = q.ilike('tipo', `%${tipo}%`)
      if (imobiliaria !== 'todos') q = q.eq('imobiliaria_origem', imobiliaria)
      if (search) {
        q = q.or(`rua.ilike.%${search}%,bairro.ilike.%${search}%,id_interno_global.ilike.%${search}%`)
      }

      const { data, error, count } = await q
      if (error) throw error
      return { items: (data ?? []) as Imovel[], count: count ?? 0, page: pageParam }
    },
    getNextPageParam: (last) => {
      const loaded = (last.page + 1) * PAGE_SIZE
      return loaded < last.count ? last.page + 1 : undefined
    },
    initialPageParam: 0,
  })

  const imoveis = data?.pages.flatMap((p) => p.items) ?? []
  const total = data?.pages[0]?.count ?? 0

  const handleScroll = useCallback(
    (e: React.UIEvent<HTMLDivElement>) => {
      const el = e.currentTarget
      if (el.scrollHeight - el.scrollTop - el.clientHeight < 300 && hasNextPage && !isFetchingNextPage) {
        fetchNextPage()
      }
    },
    [fetchNextPage, hasNextPage, isFetchingNextPage]
  )

  function formatPrice(p: number | null) {
    if (!p) return '—'
    return p.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 })
  }

  return (
    <div className="flex flex-col h-full">
      {/* Tabs */}
      <div className="px-6 pt-6">
        <Tabs defaultValue="mercado">
          <TabsList>
            <TabsTrigger value="mercado">Imóveis do Mercado</TabsTrigger>
            <TabsTrigger value="campanha">Imóveis com Campanha</TabsTrigger>
            <TabsTrigger value="lancadas">Campanhas Lançadas</TabsTrigger>
          </TabsList>

          <TabsContent value="mercado" className="mt-4">
            {/* Filtros */}
            <div className="space-y-2 mb-4">
              <div className="flex flex-wrap gap-2">
                <div className="relative">
                  <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
                  <Input className="pl-8 w-56" placeholder="Buscar rua, bairro..." value={search} onChange={(e) => setSearch(e.target.value)} />
                </div>

                <Select value={imobiliaria} onValueChange={setImobiliaria}>
                  <SelectTrigger className="w-44">
                    <SelectValue placeholder="Todas imobiliárias" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="todos">Todas imobiliárias</SelectItem>
                    <SelectItem value="Noblesse">Noblesse</SelectItem>
                    <SelectItem value="Luxton">Luxton</SelectItem>
                    <SelectItem value="A Casa Imóveis">A Casa Imóveis</SelectItem>
                  </SelectContent>
                </Select>

                <Select value={finalidade} onValueChange={setFinalidade}>
                  <SelectTrigger className="w-36">
                    <SelectValue placeholder="Finalidade" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="todos">Toda finalidade</SelectItem>
                    <SelectItem value="Venda">Venda</SelectItem>
                    <SelectItem value="Aluguel">Aluguel</SelectItem>
                  </SelectContent>
                </Select>

                <Select value={tipo} onValueChange={setTipo}>
                  <SelectTrigger className="w-40">
                    <SelectValue placeholder="Tipo de imóvel" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="todos">Todo tipo</SelectItem>
                    <SelectItem value="APARTAMENTO">Apartamento</SelectItem>
                    <SelectItem value="COBERTURA">Cobertura</SelectItem>
                    <SelectItem value="CASA">Casa</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex items-center gap-4 text-sm text-slate-600">
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={apenasDuplicados}
                    onChange={(e) => setApenasDuplicados(e.target.checked)}
                    className="rounded"
                  />
                  Apenas duplicados
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={mostrarOcultos}
                    onChange={(e) => setMostrarOcultos(e.target.checked)}
                    className="rounded"
                  />
                  Mostrar ocultos
                </label>
                <Button size="sm" variant="outline" onClick={() => refetch()}>
                  <RefreshCw className="h-3.5 w-3.5" />
                  Atualizar
                </Button>
                <span className="text-slate-400 text-xs">
                  {total.toLocaleString()} imóveis · atualizado {updatedAt}
                </span>
              </div>
            </div>

            {/* Grid de cards */}
            <div
              className="overflow-y-auto"
              style={{ maxHeight: 'calc(100vh - 280px)' }}
              onScroll={handleScroll}
            >
              {isLoading ? (
                <div className="grid grid-cols-4 gap-4">
                  {Array.from({ length: 8 }).map((_, i) => (
                    <div key={i} className="rounded-lg bg-slate-200 animate-pulse h-72" />
                  ))}
                </div>
              ) : imoveis.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-20 text-slate-400">
                  <Home className="h-12 w-12 mb-3 opacity-30" />
                  <p>Nenhum imóvel encontrado</p>
                </div>
              ) : (
                <div className="grid grid-cols-4 gap-4 pb-6">
                  {imoveis.map((imovel) => (
                    <ImovelCard key={imovel.id} imovel={imovel} formatPrice={formatPrice} />
                  ))}
                  {isFetchingNextPage && (
                    <div className="col-span-4 flex justify-center py-4">
                      <div className="h-5 w-5 animate-spin rounded-full border-2 border-slate-200 border-t-slate-700" />
                    </div>
                  )}
                </div>
              )}
            </div>
          </TabsContent>

          <TabsContent value="campanha" className="mt-4">
            <div className="flex items-center justify-center py-20 text-slate-400">
              <p>Imóveis com campanhas ativas serão exibidos aqui</p>
            </div>
          </TabsContent>

          <TabsContent value="lancadas" className="mt-4">
            <div className="flex items-center justify-center py-20 text-slate-400">
              <p>Campanhas lançadas serão exibidas aqui</p>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}

function ImovelCard({ imovel, formatPrice }: { imovel: Imovel; formatPrice: (p: number | null) => string }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white shadow-sm overflow-hidden hover:shadow-md transition-shadow cursor-pointer group">
      {/* Image */}
      <div className="relative bg-slate-100 aspect-video overflow-hidden">
        {imovel.imagem_url ? (
          <img
            src={imovel.imagem_url}
            alt={imovel.tipo ?? ''}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
        ) : (
          <div className="flex h-full items-center justify-center">
            <Home className="h-10 w-10 text-slate-300" />
          </div>
        )}
        <div className="absolute top-2 left-2 flex gap-1">
          {imovel.finalidade && (
            <Badge variant={imovel.finalidade === 'Venda' ? 'success' : 'navy'} className="text-[10px] px-1.5 py-0.5">
              {imovel.finalidade}
            </Badge>
          )}
          {imovel.possivel_duplicata && (
            <Badge variant="orange" className="text-[10px] px-1.5 py-0.5">Possível duplicata</Badge>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="p-3 space-y-1.5">
        {imovel.tipo && (
          <p className="text-[10px] uppercase tracking-wide text-slate-400 font-medium">{imovel.tipo}</p>
        )}
        <p className="text-base font-bold text-slate-900">{formatPrice(imovel.preco)}</p>
        <p className="text-xs text-slate-700 truncate">
          {[imovel.rua, imovel.numero].filter(Boolean).join(', ')}
        </p>
        <div className="flex items-center gap-1 text-xs text-slate-500">
          <MapPin className="h-3 w-3 shrink-0" />
          <span className="truncate">{[imovel.bairro, imovel.cidade].filter(Boolean).join(', ')}</span>
        </div>
        <div className="flex items-center gap-3 text-xs text-slate-500 pt-0.5">
          {imovel.metragem && (
            <span className="flex items-center gap-0.5">
              <Home className="h-3 w-3" />
              {imovel.metragem}m²
            </span>
          )}
          {imovel.quartos != null && (
            <span className="flex items-center gap-0.5">
              <BedDouble className="h-3 w-3" />
              {imovel.quartos}
            </span>
          )}
          {imovel.banheiros != null && (
            <span className="flex items-center gap-0.5">
              <Bath className="h-3 w-3" />
              {imovel.banheiros}
            </span>
          )}
          {imovel.vagas != null && (
            <span className="flex items-center gap-0.5">
              <Car className="h-3 w-3" />
              {imovel.vagas}
            </span>
          )}
        </div>
        {imovel.imobiliaria_origem && (
          <p className="text-[10px] text-slate-400">{imovel.imobiliaria_origem}</p>
        )}
      </div>
    </div>
  )
}
