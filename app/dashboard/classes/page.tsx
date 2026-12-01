import type { Metadata } from 'next';
import { Classes } from '@/components/dashboard/views/Modules';

export const metadata: Metadata = { title: 'Classes' };

export default function Page() {
  return <Classes />;
}
