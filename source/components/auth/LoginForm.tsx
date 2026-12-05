import { useState } from 'react'
import { Link, useLocation, useNavigate, type To } from 'react-router-dom'
import { useAuth } from '@/contexts/AuthContext'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { toast } from 'sonner'

interface LoginLocationState {
  from?: To
  email?: string
}

export function LoginForm() {
  const location = useLocation()
  const locationState = location.state as LoginLocationState | null
  const [email, setEmail] = useState(locationState?.email || '')
  const [password, setPassword] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const { signIn } = useAuth()
  const navigate = useNavigate()

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setIsLoading(true)

    try {
      const { error, profile } = await signIn(email, password)
      if (error) {
        const message = error.message.toLowerCase()
        if (message.includes('invalid login credentials')) {
          throw new Error('Email ou mot de passe incorrect.')
        }
        if (message.includes('email not confirmed')) {
          throw new Error('Confirmez votre adresse email avant de vous connecter.')
        }
        if (message.includes('too many requests') || message.includes('rate limit')) {
          throw new Error('Trop de tentatives. Attendez quelques minutes avant de réessayer.')
        }
        throw error
      }

      toast.success('Connexion réussie.')
      const role = profile?.role?.toLowerCase()
      if (role === 'admin') navigate('/admin', { replace: true })
      else if (role === 'owner') navigate('/partner', { replace: true })
      else navigate(locationState?.from || '/dashboard', { replace: true })
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'La connexion a échoué.')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="w-full max-w-md mx-auto p-6 space-y-6">
      <div className="space-y-2 text-center">
        <h1 className="text-3xl font-bold">Connexion</h1>
        <p className="text-gray-500 dark:text-gray-400">
          Connectez-vous avec l’email et le mot de passe de votre compte.
        </p>
      </div>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="login-email">Email</Label>
          <Input
            id="login-email"
            autoComplete="email"
            placeholder="votre@email.com"
            required
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </div>
        <div className="space-y-2">
          <div className="flex items-center">
            <Label htmlFor="login-password">Mot de passe</Label>
            <Link to="/forgot-password" className="ml-auto inline-block text-sm underline">
              Mot de passe oublié ?
            </Link>
          </div>
          <Input
            id="login-password"
            autoComplete="current-password"
            required
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </div>
        <Button className="w-full" type="submit" disabled={isLoading}>
          {isLoading ? 'Connexion en cours…' : 'Se connecter'}
        </Button>
      </form>
      <p className="text-center text-sm text-gray-600">
        Vous n’avez pas encore de compte ?{' '}
        <Link to="/signup" className="font-semibold text-blue-600 hover:underline">
          Créer un compte
        </Link>
      </p>
    </div>
  )
}
