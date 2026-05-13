import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'BuffCowLand — System Status',
  description: 'Real-time uptime monitoring for BCL infrastructure',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
