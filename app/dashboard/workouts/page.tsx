import type { Metadata } from 'next';
import { Workouts } from '@/components/dashboard/views/Modules';

export const metadata: Metadata = { title: 'Workouts' };

export default function Page() {
  return <Workouts />;
}
