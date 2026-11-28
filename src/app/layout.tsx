import type { Metadata } from 'next';
import React from 'react';
import './globals.css';
import { ThemeProvider } from '@/components/ThemeProvider';
import { SessionProvider } from '@/components/SessionProvider';
import { NotificationsProvider } from '@/components/notifications/NotificationsProvider';

export const metadata: Metadata = {
  title: 'Foundary — Multi-Tenant Industrial Metal Foundry SaaS & Edge IoT Platform',
  description:
    'End-to-end metal smelting MES, legacy furnace Edge IoT retrofit, live LME & USD/GHS FX quoting, GPS cargo telemetry, weighbridge automation, metallurgy lab MTRs, and omnichannel SMS/Telegram alerting.',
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
    if (p === '/' || p.startsWith('/auth') || p.startsWith('/verify') || p.startsWith('/track') || p.startsWith('/sms-consent')) {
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
