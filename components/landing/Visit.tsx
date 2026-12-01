import Image from 'next/image';
import { WHATSAPP_NUMBER } from '@/lib/enquiry';
import { VisitForm } from './VisitForm';

const maps = 'https://www.google.com/maps/search/?api=1&query=H.R.%20Stone%20Near%20Croma%20A.V.%20Road%20Anand';

/** The visit request is set as a guest pass: the stub on the left is where you are going, the form is the pass. */
export function Visit() {
  return (
    <section className="visit" id="visit" aria-labelledby="visit-title">
      <div className="visit-head" data-rise>
        <h2 id="visit-title" className="section-title">Book a visit</h2>
        <p>Tell us when suits you and the team will call to arrange a tour of both floors.</p>
      </div>
      <div className="pass" data-rise>
        <div className="pass-stub">
          <div className="pass-photo">
            <Image src="/assets/visit.webp" alt="The Crown Fitness entrance with its gold lettering" fill sizes="200px" />
          </div>
          <h3>Guest pass</h3>
          <address>4th &amp; 5th Floor, H.R. Stone<br />Near Croma, A.V. Road, Anand</address>
          <p>Monday to Saturday</p>
          <div className="pass-links">
            <a href={maps} target="_blank" rel="noopener noreferrer">Get directions</a>
            <a href={`https://wa.me/${WHATSAPP_NUMBER}`} target="_blank" rel="noopener noreferrer">WhatsApp the desk</a>
          </div>
        </div>
        <VisitForm />
      </div>
    </section>
  );
}
