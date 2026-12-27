import type { Metadata } from 'next';
import './globals.css';
import { Header } from '@/components/header';
import { getWhatsNewEntries } from '@/lib/whats-new';

export const metadata: Metadata = {
  title: 'Pen & Paper Games',
  description: 'Classic pen and paper games reimagined for the digital age',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const whatsNewEntries = getWhatsNewEntries();

  return (
    <html lang="en">
      <body className="antialiased">
        <Header whatsNewEntries={whatsNewEntries} />
        {children}
      </body>
    </html>
  );
}
