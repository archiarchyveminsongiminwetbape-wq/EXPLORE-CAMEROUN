import { Outlet } from 'react-router-dom'
import { AdminNav } from '@/components/admin/AdminNav'
import { useAuth } from '@/contexts/AuthContext'
import { Navigate } from 'react-router-dom'

export function AdminLayout() {
  const { user, loading, isAdmin } = useAuth()

  if (loading && !user) {
    return <div className="flex min-h-screen items-center justify-center">Chargement de l’administration...</div>
  }

  if (!user) {
    return <Navigate to="/admin/login" replace />
  }

  if (!isAdmin) {
    return <Navigate to="/" replace />
  }

  return (
    <div className="flex h-screen overflow-hidden">
      <AdminNav />
      <div className="flex-1 overflow-auto p-6">
        <Outlet />
      </div>
    </div>
  )
}
