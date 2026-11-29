import type { Metadata } from 'next';
import React from 'react';
import './globals.css';
import { ThemeProvider } from '@/components/ThemeProvider';
import { SessionProvider } from '@/components/SessionProvider';
import { NotificationsProvider } from '@/components/notifications/NotificationsProvider';

export const metadata: Metadata = {
  title: 'Foundary OS — Full Foundry Management Operating System (MES, Edge IoT, CRM, ERM & Fleet)',
  description:
    'Foundary OS unifies metal smelting MES, legacy furnace Edge IoT retrofits, Customer Relationship Management (CRM), Employee Relationship Management (ERM), multi-currency ERP, live LME & USD/GHS FX quoting, weighbridge automation, lab MTRs, and GPS fleet telemetry.',
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: 'any' },
      { url: '/favicon-32x32.png', sizes: '32x32', type: 'image/png' },
      { url: '/logo.png', sizes: '512x512', type: 'image/png' },
    ],
    shortcut: '/favicon.ico',
    apple: '/apple-icon.png',
  },
};

const ANTI_FOUC_SCRIPT = `
(function(){
  try {
    var p = window.location.pathname || '/';
    if (
      p === '/' ||
      p.startsWith('/features') ||
      p.startsWith('/how-it-works') ||
      p.startsWith('/pricing') ||
      p.startsWith('/contact-sales') ||
      p.startsWith('/faq') ||
      p.startsWith('/auth') ||
      p.startsWith('/verify') ||
      p.startsWith('/track') ||
      p.startsWith('/sms-consent')
    ) {
      document.documentElement.classList.remove('dark');
      return;
    }
    var t = localStorage.getItem('foundary-theme');
    if (t === 'dark') document.documentElement.classList.add('dark');
    else document.documentElement.classList.remove('dark');
  } catch (e) {}
})();
`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&family=Space+Grotesk:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
        <script dangerouslySetInnerHTML={{ __html: ANTI_FOUC_SCRIPT }} />
      </head>
      <body className="min-h-screen bg-background text-foreground antialiased">
        <ThemeProvider>
          <SessionProvider>
            <NotificationsProvider>{children}</NotificationsProvider>
          </SessionProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
