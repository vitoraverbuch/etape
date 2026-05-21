import { Outlet } from 'react-router-dom'
import { Bell } from 'lucide-react'
import { Sidebar } from './Sidebar'

export function AppLayout() {
  return (
    <div className="flex min-h-screen w-full">
      <Sidebar />
      <div className="flex flex-1 flex-col min-w-0">
        <header className="flex h-12 items-center justify-end px-6 border-b border-slate-200 bg-white shrink-0">
          <button className="relative text-slate-500 hover:text-slate-900 transition-colors">
            <Bell className="h-5 w-5" />
            <span className="absolute -top-0.5 -right-0.5 flex h-2 w-2 items-center justify-center rounded-full bg-red-500" />
          </button>
        </header>
        <main className="flex-1 overflow-auto bg-slate-50">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
