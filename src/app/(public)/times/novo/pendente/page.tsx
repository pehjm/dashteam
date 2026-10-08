import Link from 'next/link'

/**
 * Team Request Pending — static Server Component.
 * Shown after a successful POST /api/teams (status 'pending').
 */
export default function TeamRequestPendingPage() {
  return (
    <main className="pending-page page-main">
      <div className="pending-page__card">
        <div className="pending-page__icon" aria-hidden="true">
          ⏳
        </div>
        <h1 className="pending-page__title">Solicitação enviada!</h1>
        <p className="pending-page__message">
          Seu time está aguardando aprovação. Um administrador irá revisá-lo em
          breve e ele aparecerá na Home após a aprovação.
        </p>
        <Link href="/" className="btn-outline-accent">
          ← Voltar para a Home
        </Link>
      </div>
    </main>
  )
}
