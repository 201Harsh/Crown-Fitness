import type { Metadata } from 'next';
import { Supplements } from '@/components/dashboard/views/Modules';

export const metadata: Metadata = { title: 'Supplements' };

export default function Page() {
  return <Supplements />;
}
