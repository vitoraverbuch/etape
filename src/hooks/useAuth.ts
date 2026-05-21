import { useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '@/lib/supabase'

export function useAuth() {
  const [session, setSession] = useState<Session | null | undefined>(undefined)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      if (data.session?.user?.email) {
        localStorage.setItem('etape_user_email', data.session.user.email)
      }
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s)
      if (s?.user?.email) {
        localStorage.setItem('etape_user_email', s.user.email)
      }
    })

    return () => subscription.unsubscribe()
  }, [])

  return { session, loading: session === undefined }
}
