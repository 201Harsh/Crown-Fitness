import { NextResponse } from 'next/server';
import { EnquiryError, WHATSAPP_NUMBER, parseEnquiry, whatsappText } from '@/lib/enquiry';

/**
 * Receives the website's visit request.
 * With ENQUIRY_WEBHOOK_URL set (Google Apps Script, Zapier, Make, a CRM), the request is posted there as JSON.
 * Without it, the visitor is handed a prefilled WhatsApp message to the front desk, so no request is lost.
 */
export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Fill in the form and try again.' }, { status: 400 });
  }

  let enquiry;
  try {
    enquiry = parseEnquiry(body);
  } catch (error) {
    const message = error instanceof EnquiryError ? error.message : 'Fill in the form and try again.';
    return NextResponse.json({ error: message }, { status: 400 });
  }

  const webhook = process.env.ENQUIRY_WEBHOOK_URL;
  if (webhook) {
    try {
      const response = await fetch(webhook, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...enquiry, receivedAt: new Date().toISOString(), source: 'crownfitness website' }),
        signal: AbortSignal.timeout(8000),
      });
      if (response.ok) return NextResponse.json({ delivered: true, enquiry }, { status: 201 });
      console.error('Enquiry webhook responded', response.status);
    } catch (error) {
      console.error('Enquiry webhook failed', error);
    }
  }

  const whatsapp = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(whatsappText(enquiry))}`;
  return NextResponse.json({ delivered: false, whatsapp, enquiry }, { status: 200 });
}
