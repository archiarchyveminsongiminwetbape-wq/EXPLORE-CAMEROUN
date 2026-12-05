import { Link } from 'react-router-dom'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { SignUpForm } from '@/components/auth/SignUpForm'

export default function SignUp() {
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center py-12 px-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl font-bold">Créer un compte</CardTitle>
          <p className="text-gray-600">Rejoignez Explore Cameroun</p>
        </CardHeader>
        <CardContent>
          <SignUpForm />
          <div className="text-center text-sm text-gray-600 mt-4">
            Vous avez déjà un compte ?{' '}
            <Link to="/login" className="text-blue-600 hover:underline font-semibold">
              Se connecter
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}