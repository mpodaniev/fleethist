import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Fleethist',
  description: 'Vehicle maintenance history tracker',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="uk">
      <body>{children}</body>
    </html>
  )
}
