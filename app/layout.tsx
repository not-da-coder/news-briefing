import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: "Your Morning Pulse",
  description: "Personal AI news briefing — ELI5 edition",
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  )
}
