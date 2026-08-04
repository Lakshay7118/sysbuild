import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { QueryProvider } from '@/components/query-provider';
import { OrgProvider } from '@/lib/rbac/permissions';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-sans',
});

export const metadata: Metadata = {
  title: 'TaskFlow Suite — Premium ERP SaaS Platform',
  description: 'Enterprise resource planning and project management workspace.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className={`${inter.variable} font-sans antialiased`}>
        <QueryProvider>
          <OrgProvider>
            {children}
          </OrgProvider>
        </QueryProvider>
      </body>
    </html>
  );
}
