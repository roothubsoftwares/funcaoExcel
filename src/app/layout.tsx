import '../../globals.css';
import type { Metadata } from 'next';
import { Inter } from 'next/font/google';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });

export const metadata: Metadata = {
    title: 'Import Export MVP',
    description: 'Módulo de importação de dados',
};

export default function RootLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    // suppressHydrationWarning resolve os erros de extensões do browser no SSR
    return (
        <html lang="pt-BR" suppressHydrationWarning>
            <body className={`${inter.variable} antialiased`} suppressHydrationWarning>
                {children}
            </body>
        </html>
    );
}
