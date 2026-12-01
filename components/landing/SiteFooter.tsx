import Link from 'next/link';
import { WHATSAPP_NUMBER } from '@/lib/enquiry';

export function SiteFooter() {
  const year = new Date().getFullYear();
  return (
    <footer className="site-footer">
      <p className="footer-mark" aria-hidden="true">{[...'CROWN'].map((letter, index) => <span key={index} className="char">{letter}</span>)}</p>
      <div className="footer-grid">
        <div>
          <h2 className="footer-title">Visit</h2>
          <address>4th &amp; 5th Floor, H.R. Stone<br />Near Croma, A.V. Road, Anand</address>
          <p>Monday to Saturday</p>
        </div>
        <div>
          <h2 className="footer-title">Call</h2>
          <a href="tel:+918141521111">+91 81415 21111</a>
          <a href="tel:+918141531111">+91 81415 31111</a>
        </div>
        <div>
          <h2 className="footer-title">Follow</h2>
          <a href="https://www.instagram.com/crown_fitness_anand/" target="_blank" rel="noopener noreferrer">Instagram</a>
          <a href={`https://wa.me/${WHATSAPP_NUMBER}`} target="_blank" rel="noopener noreferrer">WhatsApp</a>
        </div>
        <div>
          <h2 className="footer-title">Club</h2>
          <a href="#memberships">Memberships</a>
          <Link href="/dashboard">Admin dashboard</Link>
        </div>
      </div>
      <div className="footer-base">
        <p>© {year} Crown Fitness, Anand</p>
        <p>Campaign photographs are illustrative.</p>
      </div>
    </footer>
  );
}
