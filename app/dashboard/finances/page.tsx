import type { Metadata } from 'next';
import { Finances } from '@/components/dashboard/views/Modules';

export const metadata: Metadata = { title: 'Salaries & expenses' };

export default function Page() {
  return <Finances />;
}
