import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: '问路 Wenlu | 好问题，遇见对的人',
  description: '从一个真实问题开始，连接愿意交流的人。',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="zh"><body className="font-sans antialiased bg-gray-50">{children}</body></html>;
}
