import type { Metadata } from 'next'
import { Lora, JetBrains_Mono } from 'next/font/google'
import './globals.css'

const lora = Lora({
  subsets: ['latin'],
  variable: '--font-serif',
})

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-mono',
})

export const metadata: Metadata = {
  title: 'Filing Digest',
  description: '10-Q × earnings call cross-analysis',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${lora.variable} ${jetbrainsMono.variable}`}>
      <body className="bg-neutral-950 text-neutral-100 font-serif antialiased min-h-screen">
        {children}
      </body>
    </html>
  )
}
