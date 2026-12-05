import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { supabase } from '@/lib/supabase'
import { toast } from 'sonner'

export default function ForgotPassword() {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
        redirectTo: `${window.location.origin}/reset-password`,
      })

      if (error) throw error
      toast.success('Si cette adresse correspond à un compte, un lien de récupération vient d’être envoyé.')
    } catch (error) {
      const status = error && typeof error === 'object' && 'status' in error
        ? Number(error.status)
        : undefined
      const message = error instanceof Error ? error.message.toLowerCase() : ''
      if (message.includes('rate limit') || message.includes('too many requests') || status === 429) {
        toast.error('Limite d’envoi atteinte : attendez quelques minutes avant de demander un nouveau lien.')
      } else if (status === 500 || message.includes('smtp')) {
        toast.error('L’envoi de l’email a échoué. Vérifiez la configuration SMTP de Supabase.')
      } else {
        toast.error(error instanceof Error ? error.message : 'La demande de récupération a échoué.')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="w-full max-w-md p-8 bg-white rounded-lg shadow-md">
        <h1 className="text-2xl font-bold mb-6 text-center">Mot de passe oublié ?</h1>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              autoComplete="email"
              placeholder="votre@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? 'Envoi...' : 'Envoyer le lien de récupération'}
          </Button>
          <div className="text-center">
            <Link to="/login" className="text-sm text-blue-600 hover:underline">
              Retour à la connexion
            </Link>
          </div>
        </form>
      </div>
    </div>
  )
}
