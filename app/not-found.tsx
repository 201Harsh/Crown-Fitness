import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="not-found">
      <h1>Page not found</h1>
      <p>This page doesn’t exist. The website and the dashboard are one click away.</p>
      <p><Link href="/">Crown Fitness website</Link> · <Link href="/dashboard">Dashboard</Link></p>
    </main>
  );
}
