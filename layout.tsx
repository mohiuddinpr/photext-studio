import './globals.css';
import type { Metadata } from 'next';
import { fontsHref } from '@/lib/fonts';

export const metadata: Metadata = { title: 'PhoText Studio – Edit text in any image with AI', description: 'Detect, edit and replace text in images and PDFs.' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head><link rel="stylesheet" href={fontsHref} /></head>
      <body className="bg-white text-slate-900 antialiased">{children}</body>
    </html>
  );
}
