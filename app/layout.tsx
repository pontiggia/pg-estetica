import type { Metadata, Viewport } from 'next'
import { GoogleAnalytics } from '@next/third-parties/google'
import { GA_ID } from '@/lib/analytics'
import { SITE } from '@/lib/site'

import './globals.css'

const TITLE = 'Paula Guerendiain | Estética Integral en Bahía Blanca'

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: {
    default: TITLE,
    template: '%s | Paula Guerendiain Estética Integral',
  },
  description: SITE.description,
  applicationName: SITE.name,
  authors: [{ name: SITE.owner, url: SITE.url }],
  creator: SITE.owner,
  publisher: SITE.name,
  category: 'Belleza y cuidado personal',
  keywords: [
    'estética Bahía Blanca',
    'estética integral Bahía Blanca',
    'centro de estética Bahía Blanca',
    'limpieza facial Bahía Blanca',
    'dermaplaning Bahía Blanca',
    'peeling Bahía Blanca',
    'microneedling Bahía Blanca',
    'masaje reductor Bahía Blanca',
    'presoterapia Bahía Blanca',
    'tratamientos faciales',
    'tratamientos corporales',
    'Paula Guerendiain',
  ],
  formatDetection: { telephone: true, address: true },
  openGraph: {
    type: 'website',
    locale: 'es_AR',
    url: SITE.url,
    siteName: SITE.name,
    title: TITLE,
    description: SITE.description,
    // The image comes from app/opengraph-image.png
  },
  twitter: {
    card: 'summary_large_image',
    title: TITLE,
    description: SITE.description,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1,
      'max-video-preview': -1,
    },
  },
  // Paste the codes Google Search Console and Bing Webmaster Tools give you
  verification: {
    google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION || undefined,
    other: process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION
      ? { 'msvalidate.01': process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION }
      : undefined,
  },
  // Where the business is, for engines that read these (Bing, Yandex)
  other: {
    'geo.region': 'AR-B',
    'geo.placename': SITE.city,
  },
}

export const viewport: Viewport = {
  themeColor: '#eaf5f7',
  width: 'device-width',
  initialScale: 1,
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="es-AR">
      <body className="font-sans antialiased">{children}</body>
      {GA_ID ? <GoogleAnalytics gaId={GA_ID} /> : null}
    </html>
  )
}
