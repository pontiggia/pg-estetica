import type { Metadata } from 'next';

// Behind a login: nothing here should show up in a search engine
export const metadata: Metadata = {
  title: 'Administración',
  robots: { index: false, follow: false },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
