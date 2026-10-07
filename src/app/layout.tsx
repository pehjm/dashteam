import type { Metadata } from 'next'
import '@/styles/globals.css'
import { ThemeProvider } from '@/components/ui/theme-provider'

export const metadata: Metadata = {
  title: 'DashTeam',
  description: 'Centralize seus times de tecnologia',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    // Dark mode is the server-side default (AD-7).
    // ThemeProvider (client) hydrates from localStorage on the browser.
    <html lang="pt-BR" data-theme="dark">
      <body>
        <ThemeProvider />
        <div className="bg-mesh" aria-hidden="true" />
        {children}
      </body>
    </html>
  )
}
