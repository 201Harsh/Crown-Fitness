import type { Metadata } from 'next';
import { Tasks } from '@/components/dashboard/views/Modules';

export const metadata: Metadata = { title: 'Tasks' };

export default function Page() {
  return <Tasks />;
}
