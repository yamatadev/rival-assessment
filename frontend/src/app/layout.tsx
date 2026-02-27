import type { Metadata } from 'next';
import './globals.css';
import Providers from './providers';
import Navbar from '@/components/Navbar';

export const metadata: Metadata = {
  title: 'Rival Blog',
  description: 'A secure, production-ready blog platform',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="bg-[#0d0d0d] min-h-screen text-zinc-100 antialiased">
        <Providers>
          <Navbar />
          <main className="max-w-5xl mx-auto px-4 py-10">{children}</main>
        </Providers>
      </body>
    </html>
  );
}
