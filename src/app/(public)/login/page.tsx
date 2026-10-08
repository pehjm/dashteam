import { redirect } from 'next/navigation'
import { headers } from 'next/headers'
import { auth } from '@/lib/auth'
import LoginForm from './LoginForm'

export default async function LoginPage() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (session) {
    redirect('/admin')
  }

  return (
    <div className="login-page">
      <div className="login-card">
        <h1 className="login-card__title">DashTeam</h1>
        <p className="login-card__subtitle">Acesso restrito</p>

        <LoginForm />
      </div>
    </div>
  )
}
