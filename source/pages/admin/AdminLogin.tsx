import { FormEvent, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { ShieldCheck, LockKeyhole } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useAuth } from '@/contexts/AuthContext'

export default function AdminLogin() {
  const [email, setEmail] = useState('archyve@gmail.com')
  const [password, setPassword] = useState('archyve12345')
  const [isLoading, setIsLoading] = useState(false)
  const { signIn, isAdmin, loading, user } = useAuth()

  if (!loading && user && isAdmin) {
    return <Navigate to="/admin" replace />
  }

  const handleLogin = async () => {
    setIsLoading(true)

    try {
      const { error, profile } = await signIn(email.trim(), password)
      if (error) throw error

      const isAdminAccount =
        email.trim().toLowerCase() === 'archyve@gmail.com' &&
        profile?.role?.toLowerCase() === 'admin'

      if (!isAdminAccount) {
        throw new Error('Ce compte ne dispose pas des droits administrateur')
      }

      toast.success('Connexion administrateur réussie')
      window.location.assign('/admin')
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Connexion impossible')
    } finally {
      setIsLoading(false)
    }
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    await handleLogin()
  }

  return (
    <main className="min-h-screen bg-[#f4f6f8] px-4 py-10 sm:flex sm:items-center sm:justify-center">
      <section className="mx-auto w-full max-w-md border border-gray-200 bg-white shadow-sm">
        <div className="border-b border-gray-200 px-7 py-6">
          <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-md bg-[#17233c] text-white">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          </div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#a04e32]">Administration</p>
          <h1 className="mt-1 text-2xl font-bold text-[#17233c]">Connexion ARCHYVE</h1>
          <p className="mt-2 text-sm text-gray-600">Accès réservé à l'administration du site.</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 px-7 py-6">
          <div className="space-y-2">
            <Label htmlFor="admin-email">Adresse email</Label>
            <Input
              id="admin-email"
              type="email"
              autoComplete="username"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="admin-password">Mot de passe</Label>
            <div className="relative">
              <LockKeyhole className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" aria-hidden="true" />
              <Input
                id="admin-password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="pl-9"
                required
              />
            </div>
          </div>

          <Button
            type="button"
            className="h-11 w-full bg-[#17233c] hover:bg-[#22304d]"
            disabled={isLoading}
            onClick={() => void handleLogin()}
          >
            {isLoading ? 'Connexion...' : 'Accéder à l’administration'}
          </Button>
        </form>
      </section>
    </main>
  )
}
