import type { Metadata } from 'next';
import { Staff } from '@/components/dashboard/views/Modules';

export const metadata: Metadata = { title: 'Staff & trainers' };

export default function Page() {
  return <Staff />;
}
