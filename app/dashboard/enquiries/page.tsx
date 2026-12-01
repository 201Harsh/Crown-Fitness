import type { Metadata } from 'next';
import { Enquiries } from '@/components/dashboard/views/Enquiries';

export const metadata: Metadata = { title: 'Enquiries' };

export default function Page() {
  return <Enquiries />;
}
