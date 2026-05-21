import { lazy, Suspense } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { AppLayout } from '@/components/layout/AppLayout'
import { ProtectedRoute } from '@/components/layout/ProtectedRoute'
import { Toaster } from '@/components/ui/toaster'

const Login = lazy(() => import('@/pages/Login'))
const Dashboard = lazy(() => import('@/pages/Dashboard'))
const Campanhas = lazy(() => import('@/pages/Campanhas'))
const ImoveisMercado = lazy(() => import('@/pages/ImoveisMercado'))
const Conversas = lazy(() => import('@/pages/Conversas'))
const Leads = lazy(() => import('@/pages/Leads'))
const Imobiliarias = lazy(() => import('@/pages/Imobiliarias'))
const NumerosWhatsApp = lazy(() => import('@/pages/NumerosWhatsApp'))
const FilaEnvios = lazy(() => import('@/pages/FilaEnvios'))
const Configuracoes = lazy(() => import('@/pages/Configuracoes'))

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 1,
    },
  },
})

function PageLoader() {
  return (
    <div className="flex flex-1 items-center justify-center min-h-[60vh]">
      <div className="h-7 w-7 animate-spin rounded-full border-4 border-slate-200 border-t-slate-900" />
    </div>
  )
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Suspense fallback={<PageLoader />}>
          <Routes>
            <Route path="/login" element={<Login />} />

            <Route
              element={
                <ProtectedRoute>
                  <AppLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<Navigate to="/dashboard" replace />} />
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/campanhas" element={<Campanhas />} />
              <Route path="/imoveis" element={<ImoveisMercado />} />
              <Route path="/conversas" element={<Conversas />} />
              <Route path="/conversas/:id" element={<Conversas />} />
              <Route path="/leads" element={<Leads />} />
              <Route path="/imobiliarias" element={<Imobiliarias />} />
              <Route path="/whatsapp" element={<NumerosWhatsApp />} />
              <Route path="/fila" element={<FilaEnvios />} />
              <Route path="/configuracoes" element={<Configuracoes />} />
            </Route>

            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
      <Toaster />
    </QueryClientProvider>
  )
}
