import { FormEvent, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { supabase } from '@/lib/supabase'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

export default function ResetPassword() {
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [loading, setLoading] = useState(false)
  const [recoverySession, setRecoverySession] = useState<boolean | null>(null)
  const navigate = useNavigate()

  useEffect(() => {
    let active = true
    const loadSession = async () => {
      try {
        const { data, error } = await supabase.auth.getSession()
        if (error) throw error
        if (active) setRecoverySession(Boolean(data.session))
      } catch (error) {
        if (active) {
          setRecoverySession(false)
          toast.error(error instanceof Error ? error.message : 'Impossible de vérifier le lien de récupération.')
        }
      }
    }

    void loadSession()
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (active && session) setRecoverySession(true)
    })

    return () => {
      active = false
      subscription.unsubscribe()
    }
  }, [])

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!recoverySession) {
      toast.error('Le lien de récupération est expiré ou invalide. Demandez-en un nouveau.')
      return
    }
    if (password.length < 8) {
      toast.error('Le mot de passe doit contenir au moins 8 caractères')
      return
    }
    if (password !== confirmation) {
      toast.error('Les mots de passe ne correspondent pas')
      return
    }

    setLoading(true)
    try {
      const { error } = await supabase.auth.updateUser({ password })
      if (error) throw error
      toast.success('Mot de passe mis à jour. Vous pouvez vous connecter.')
      navigate('/login', { replace: true })
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'La mise à jour du mot de passe a échoué.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <section className="w-full max-w-md rounded-lg bg-white p-8 shadow-md">
        <h1 className="mb-6 text-center text-2xl font-bold">Nouveau mot de passe</h1>
        {recoverySession === false ? (
          <div className="space-y-4 text-center">
            <p className="text-sm text-gray-600">Ce lien est invalide ou expiré. Demandez un nouveau lien de récupération.</p>
            <Link to="/forgot-password" className="text-sm font-medium text-blue-600 hover:underline">
              Demander un nouveau lien
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="new-password">Nouveau mot de passe</Label>
              <Input id="new-password" type="password" autoComplete="new-password" minLength={8} value={password} onChange={(event) => setPassword(event.target.value)} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="confirmation-password">Confirmer le mot de passe</Label>
              <Input id="confirmation-password" type="password" autoComplete="new-password" minLength={8} value={confirmation} onChange={(event) => setConfirmation(event.target.value)} required />
            </div>
            <Button type="submit" className="w-full" disabled={loading || recoverySession === null}>
              {loading ? 'Mise à jour…' : recoverySession === null ? 'Vérification du lien…' : 'Mettre à jour le mot de passe'}
            </Button>
          </form>
        )}
      </section>
    </main>
  )
}
