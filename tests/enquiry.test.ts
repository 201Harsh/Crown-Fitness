import assert from 'node:assert/strict';
import test from 'node:test';
import { EnquiryError, parseEnquiry, whatsappText } from '../lib/enquiry.ts';

test('a valid visit request is parsed and labelled', () => {
  const enquiry = parseEnquiry({ name: ' Sample Visitor ', phone: '+1 202 555 0101', interest: 'annual', contact: true });
  assert.deepEqual(enquiry, { name: 'Sample Visitor', phone: '+12025550101', interest: 'annual', interestLabel: '12 months membership' });
  assert.match(whatsappText(enquiry), /Sample Visitor.*12 months membership/);
});

test('invalid requests explain what to fix', () => {
  assert.throws(() => parseEnquiry({ name: 'A', phone: '9825362580', contact: true }), EnquiryError);
  assert.throws(() => parseEnquiry({ name: 'Asha', phone: '123', contact: true }), /mobile number/);
  assert.throws(() => parseEnquiry({ name: 'Asha', phone: '9825362580', contact: false }), /Tick the box/);
  assert.throws(() => parseEnquiry(null), EnquiryError);
});
