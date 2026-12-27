import type { Metadata, Viewport } from 'next';
import { DM_Sans, JetBrains_Mono, Plus_Jakarta_Sans } from 'next/font/google';
import type { ReactNode } from 'react';
import { Providers } from '../src/components/Providers';
import '../src/index.css';

const dmSans = DM_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-dm-sans',
  display: 'swap',
});

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['500', '600', '700', '800'],
  variable: '--font-plus-jakarta-sans',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--font-jetbrains-mono',
  display: 'swap',
});

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
};

export const metadata: Metadata = {
  title: 'Simplify.dev — Software Engineered to Move Businesses Forward',
  description:
    'Simplify.dev is an independent software studio founded by Stephen Chigbu, building web platforms, mobile apps, SaaS products, and blockchain solutions.',
  openGraph: {
    title: 'Simplify.dev — Software Engineered to Move Businesses Forward',
    description:
      'Simplify.dev is an independent software studio founded by Stephen Chigbu, building web platforms, mobile apps, SaaS products, and blockchain solutions.',
    type: 'website',
    siteName: 'Simplify.dev',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Simplify.dev — Software Engineered to Move Businesses Forward',
    description:
      'Independent software studio founded by Stephen Chigbu. Web platforms, mobile apps, SaaS products, and blockchain/Web3 solutions.',
  },
};

const organizationSchema = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: 'Simplify.dev',
  description:
    'Independent software development studio founded by Stephen Chigbu, engineering digital products including web platforms, mobile apps, SaaS products, and blockchain/Web3 solutions.',
  founder: {
    '@type': 'Person',
    name: 'Stephen Chigbu',
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      className={`dark ${dmSans.variable} ${plusJakartaSans.variable} ${jetbrainsMono.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationSchema) }}
        />
      </head>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
