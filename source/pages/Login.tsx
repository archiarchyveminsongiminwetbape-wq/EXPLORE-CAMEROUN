import { Link } from 'react-router-dom'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { LoginForm } from '@/components/auth/LoginForm'

export default function Login() {
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center py-12 px-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl font-bold">Connexion</CardTitle>
          <p className="text-gray-600">Connectez-vous à votre compte</p>
        </CardHeader>
        <CardContent>
          <LoginForm />
          <div className="text-center text-sm text-gray-600 space-y-2 mt-4">
            <Link to="/forgot-password" className="text-blue-600 hover:underline">
              Mot de passe oublié ?
            </Link>
            <div className="pt-2 border-t">
              Vous n'avez pas de compte ?{' '}
              <Link to="/signup" className="text-blue-600 hover:underline font-semibold">
                Créer un compte
              </Link>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}