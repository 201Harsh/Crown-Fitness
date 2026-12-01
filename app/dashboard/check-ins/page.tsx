import type { Metadata } from 'next';
import { CheckIns } from '@/components/dashboard/views/CheckIns';

export const metadata: Metadata = { title: 'Check-ins' };

export default function Page() {
  return <CheckIns />;
}
