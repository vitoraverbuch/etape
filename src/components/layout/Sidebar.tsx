import { useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import {
  LayoutGrid,
  Megaphone,
  Home,
  MessageCircle,
  Users,
  Building2,
  Smartphone,
  ListTodo,
  Settings,
  ChevronLeft,
  ChevronRight,
  LogOut,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { supabase } from '@/lib/supabase'
import { useUnreadCount } from '@/hooks/useUnreadCount'

const navItems = [
  { to: '/dashboard', icon: LayoutGrid, label: 'Dashboard' },
  { to: '/campanhas', icon: Megaphone, label: 'Campanhas' },
  { to: '/imoveis', icon: Home, label: 'Imóveis do Mercado' },
  { to: '/conversas', icon: MessageCircle, label: 'Conversas', badge: true },
  { to: '/leads', icon: Users, label: 'Leads / Proprietários' },
  { to: '/imobiliarias', icon: Building2, label: 'Imobiliárias' },
  { to: '/whatsapp', icon: Smartphone, label: 'Números WhatsApp' },
  { to: '/fila', icon: ListTodo, label: 'Fila de Envios' },
  { to: '/configuracoes', icon: Settings, label: 'Configurações' },
]

export function Sidebar() {
  const [collapsed, setCollapsed] = useState(false)
  const navigate = useNavigate()
  const { count: unreadCount } = useUnreadCount()

  async function handleLogout() {
    await supabase.auth.signOut()
    navigate('/login')
  }

  return (
    <aside
      className={cn(
        'relative flex flex-col bg-slate-900 transition-all duration-200 shrink-0',
        collapsed ? 'w-16' : 'w-60'
      )}
      style={{ minHeight: '100vh' }}
    >
      {/* Logo */}
      <div className={cn('flex items-center gap-3 px-4 py-5', collapsed && 'justify-center px-0')}>
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-black font-bold text-white text-sm">
          E
        </div>
        {!collapsed && (
          <span className="text-white font-semibold text-base tracking-tight">Etape</span>
        )}
      </div>

      {/* Collapse button */}
      <button
        onClick={() => setCollapsed(!collapsed)}
        className="absolute -right-3 top-6 z-10 flex h-6 w-6 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 shadow-sm hover:bg-slate-50"
      >
        {collapsed ? <ChevronRight className="h-3 w-3" /> : <ChevronLeft className="h-3 w-3" />}
      </button>

      {/* Nav */}
      <nav className="flex-1 px-2 py-2 space-y-0.5">
        {navItems.map(({ to, icon: Icon, label, badge }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors relative',
                isActive
                  ? 'bg-white text-slate-900 border-l-2 border-blue-500'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white',
                collapsed && 'justify-center px-0'
              )
            }
            title={collapsed ? label : undefined}
          >
            <Icon className="h-4 w-4 shrink-0" />
            {!collapsed && <span className="truncate">{label}</span>}
            {badge && unreadCount > 0 && (
              <span
                className={cn(
                  'flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white',
                  collapsed ? 'absolute -top-1 -right-1' : 'ml-auto'
                )}
              >
                {unreadCount > 99 ? '99+' : unreadCount}
              </span>
            )}
          </NavLink>
        ))}
      </nav>

      {/* Footer */}
      <div className={cn('border-t border-slate-800 p-3', collapsed && 'flex flex-col items-center')}>
        <UserFooter collapsed={collapsed} onLogout={handleLogout} />
      </div>
    </aside>
  )
}

function UserFooter({ collapsed, onLogout }: { collapsed: boolean; onLogout: () => void }) {
  const [email] = useState(() => {
    const stored = localStorage.getItem('etape_user_email') ?? 'usuario@etape.com'
    return stored
  })

  const initial = email.charAt(0).toUpperCase()

  if (collapsed) {
    return (
      <button
        onClick={onLogout}
        className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-600 text-white text-sm font-semibold hover:bg-red-500 transition-colors"
        title="Sair"
      >
        {initial}
      </button>
    )
  }

  return (
    <div className="flex items-center gap-2">
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-600 text-white text-sm font-semibold">
        {initial}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-xs text-slate-400 truncate">{email}</p>
      </div>
      <button
        onClick={onLogout}
        className="shrink-0 text-slate-400 hover:text-red-400 transition-colors"
        title="Sair"
      >
        <LogOut className="h-4 w-4" />
      </button>
    </div>
  )
}
