import { ClerkProvider } from '@clerk/nextjs';
import '../ui/styles.css';

export const metadata = {
  metadataBase: new URL('http://localhost:3000'),
  title: 'TEMPLE OF RA — Chronicles of the Eternal Sun',
  description: 'Temple of Ra — An Ancient Egyptian card-merge turn-based gacha RPG inspired by Reverse: 1999.',
  manifest: '/manifest.webmanifest',
  icons: {
    icon: '/art/ico_gold.webp',
    apple: '/art/ico_gold.webp',
  },
  openGraph: {
    title: 'Temple of Ra — Chronicles of the Eternal Sun',
    description: "Command ancient Egyptian deities in tactical card-merge combat, convene signature relics, and ascend the Trials of Ma'at.",
    images: ['/art/splash_ra.webp'],
    type: 'website',
  },
};

export const viewport = {
  themeColor: '#0d0a07',
};

export default function RootLayout({ children }) {
  const hasClerk = !!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;
  const content = (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Cinzel:wght@600;700&family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,500;1,600&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>{children}</body>
    </html>
  );
  return hasClerk ? <ClerkProvider>{content}</ClerkProvider> : content;
}
