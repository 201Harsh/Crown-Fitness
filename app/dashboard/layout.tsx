import type { Metadata } from 'next';
import { Shell } from '@/components/dashboard/Shell';
import { WorkspaceProvider } from '@/components/dashboard/store';
import './dashboard.css';

export const metadata: Metadata = {
  title: { default: 'Dashboard', template: '%s · Crown Fitness dashboard' },
  robots: { index: false, follow: false },
};

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <WorkspaceProvider>
      <Shell>{children}</Shell>
    </WorkspaceProvider>
  );
}
