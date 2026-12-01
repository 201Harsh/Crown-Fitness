import type { Metadata } from 'next';
import { Challenges } from '@/components/dashboard/views/Modules';

export const metadata: Metadata = { title: 'Challenges' };

export default function Page() {
  return <Challenges />;
}
