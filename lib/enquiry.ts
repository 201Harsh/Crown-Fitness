import { normalisePhone, planFor } from './rules.ts';

export type EnquiryInterest = 'Tour' | 'monthly' | 'quarterly' | 'halfyear' | 'annual';
export type Enquiry = { name: string; phone: string; interest: EnquiryInterest; interestLabel: string };

export class EnquiryError extends Error {}

/** Validates the website's visit request. Throws an EnquiryError with a message the visitor can act on. */
export function parseEnquiry(input: unknown): Enquiry {
  if (!input || typeof input !== 'object') throw new EnquiryError('Fill in the form and try again.');
  const data = input as Record<string, unknown>;
  const name = typeof data.name === 'string' ? data.name.trim() : '';
  if (name.length < 2 || name.length > 80) throw new EnquiryError('Enter your full name.');
  const phone = normalisePhone(typeof data.phone === 'string' ? data.phone : '');
  if (!phone) throw new EnquiryError('Enter a 10-digit mobile number, or include the country code.');
  if (data.contact !== true) throw new EnquiryError('Tick the box so the team can call you back.');
  const interest = (typeof data.interest === 'string' ? data.interest : 'Tour') as EnquiryInterest;
  const interestLabel = interest === 'Tour' ? 'Gym tour' : `${planFor(interest).name} membership`;
  return { name, phone, interest, interestLabel };
}

/** The message a visitor can send on WhatsApp when the site has no form inbox configured. */
export function whatsappText(enquiry: Enquiry) {
  return `Hi Crown Fitness, I'm ${enquiry.name} (${enquiry.phone}). I'd like to arrange a visit: ${enquiry.interestLabel}.`;
}

export const WHATSAPP_NUMBER = '919825362580';
