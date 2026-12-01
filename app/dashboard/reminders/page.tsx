import type { Metadata } from 'next';
import { Reminders } from '@/components/dashboard/views/Reminders';

export const metadata: Metadata = { title: 'WhatsApp reminders' };

export default function Page() {
  return <Reminders />;
}
