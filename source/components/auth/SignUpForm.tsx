import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '@/contexts/AuthContext'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { toast } from 'sonner'

export function SignUpForm() {
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const { signUp } = useAuth()
  const navigate = useNavigate()

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (password !== confirmPassword) {
      toast.error('Les deux mots de passe ne correspondent pas.')
      return
    }

    setIsLoading(true)
    try {
      const result = await signUp(email, password, fullName)
      if (result.error) throw result.error

      if (result.requiresEmailConfirmation) {
        toast.success('Compte créé. Consultez votre email pour confirmer votre adresse avant de vous connecter.')
        navigate('/login', {
          replace: true,
          state: { email: email.trim().toLowerCase() }
        })
        return
      }

      toast.success('Votre compte est créé.')
      navigate('/dashboard', { replace: true })
    } catch (error) {
      if (error instanceof Error) {
        const message = error.message.toLowerCase()
        if (message.includes('already registered') || message.includes('already been registered')) {
          toast.error('Un compte utilise déjà cette adresse email.')
        } else if (message.includes('weak password') || message.includes('password should')) {
          toast.error('Choisissez un mot de passe plus robuste, d’au moins 8 caractères.')
        } else {
          toast.error(error.message)
        }
      } else {
        toast.error('La création du compte a échoué.')
      }
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="signup-full-name">Nom complet</Label>
        <Input
          id="signup-full-name"
          type="text"
          autoComplete="name"
          maxLength={120}
          placeholder="Jean Dupont"
          value={fullName}
          onChange={(event) => setFullName(event.target.value)}
          required
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="signup-email">Email</Label>
        <Input
          id="signup-email"
          type="email"
          autoComplete="email"
          placeholder="votre@email.com"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="signup-password">Mot de passe (8 caractères minimum)</Label>
        <Input
          id="signup-password"
          type="password"
          autoComplete="new-password"
          minLength={8}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          required
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="signup-confirm-password">Confirmer le mot de passe</Label>
        <Input
          id="signup-confirm-password"
          type="password"
          autoComplete="new-password"
          minLength={8}
          value={confirmPassword}
          onChange={(event) => setConfirmPassword(event.target.value)}
          required
        />
      </div>
      <p className="text-xs text-gray-500">
        Votre nom et votre email sont enregistrés dans votre profil. Le mot de passe est géré par Supabase Auth.
      </p>
      <Button className="w-full" type="submit" disabled={isLoading}>
        {isLoading ? 'Création en cours…' : 'Créer mon compte'}
      </Button>
    </form>
  )
}
