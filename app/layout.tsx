import type { Metadata } from 'next'
import './globals.css'
export const metadata: Metadata = {
  title: 'AIVI MarketOS • Pharmacy workspace',
  description:
    'Build a pharmacy website, prepare a counter QR and try the owner dashboard in a founder demo.',
  icons: { icon: '/favicon.svg' },
  robots: { index: false, follow: false },
}
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN">
      <body>{children}</body>
    </html>
  )
}
