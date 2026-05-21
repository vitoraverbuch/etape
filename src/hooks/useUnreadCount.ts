import { useQuery } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'

export function useUnreadCount() {
  const { data: count = 0 } = useQuery({
    queryKey: ['unread-count'],
    queryFn: async () => {
      const { count } = await supabase
        .from('mensagens')
        .select('*', { count: 'exact', head: true })
        .eq('lida', false)
        .eq('direcao', 'recebida')
      return count ?? 0
    },
    staleTime: 30_000,
  })

  return { count }
}
