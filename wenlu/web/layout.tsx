import type { Metadata } from 'next';
export const metadata: Metadata = {
  title: '问路 Wenlu | 好问题，遇见对的人',
  description: '为创业者和企业经营者连接有经验的人。',
  referrer: 'no-referrer',
};
export default function WenluLayout({ children }: { children: React.ReactNode }) { return children; }
