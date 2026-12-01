import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import './globals.css';

const sans = localFont({ src: './fonts/dm-sans.woff2', variable: '--font-sans', weight: '100 1000', display: 'swap' });
const display = localFont({
  src: [{ path: './fonts/barlow-condensed.woff2', weight: '700', style: 'italic' }],
  variable: '--font-display',
  display: 'swap',
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL
  ?? (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : 'http://localhost:3000');

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: 'Crown Fitness · Gym in Anand', template: '%s · Crown Fitness' },
  description: 'Crown Fitness, Anand: 16,000 sq. ft. of strength, cardio, rooftop training and recovery across the 4th and 5th floors of H.R. Stone. Book a visit.',
  icons: { icon: '/assets/crown-mark.webp' },
  openGraph: {
    type: 'website',
    title: 'Crown Fitness · Train like royalty',
    description: 'Strength, cardio, rooftop training and recovery on two floors of H.R. Stone, Anand.',
    images: [{ url: '/assets/campaign-hero.webp', width: 1536, height: 1024, alt: 'An athlete training at Crown Fitness' }],
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: dark)', color: '#0e0e0d' },
    { media: '(prefers-color-scheme: light)', color: '#f5f5f3' },
  ],
};

// Sets the saved or system theme before the first paint, so there is no flash of the wrong colours.
const themeScript = `(function(){try{var t=localStorage.getItem('crown-theme');if(t!=='light'&&t!=='dark'){t=matchMedia('(prefers-color-scheme: light)').matches?'light':'dark'}document.documentElement.dataset.theme=t}catch(e){document.documentElement.dataset.theme='dark'}})()`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN" className={`${sans.variable} ${display.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
