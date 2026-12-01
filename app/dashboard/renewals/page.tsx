import type { Metadata } from 'next';
import { Renewals } from '@/components/dashboard/views/Renewals';

export const metadata: Metadata = { title: 'Renewals' };

export default function Page() {
  return <Renewals />;
}
