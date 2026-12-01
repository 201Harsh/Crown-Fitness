import type { Metadata } from 'next';
import { Campaigns } from '@/components/dashboard/views/Modules';

export const metadata: Metadata = { title: 'Campaigns' };

export default function Page() {
  return <Campaigns />;
}
