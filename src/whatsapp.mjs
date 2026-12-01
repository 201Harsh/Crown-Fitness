/**
 * Adapted from Fitness360's Meta Cloud client under Apache-2.0. Renewal
 * reminders use approved templates with the member name and end date.
 */
import { dateLabel } from './rules.mjs';

const config = {
  token: process.env.META_WABA_ACCESS_TOKEN,
  phoneId: process.env.META_WABA_PHONE_NUMBER_ID,
  version: process.env.META_GRAPH_VERSION,
  upcoming: process.env.META_TEMPLATE_UPCOMING,
  expired: process.env.META_TEMPLATE_EXPIRED,
  language: process.env.META_TEMPLATE_LANGUAGE || 'en',
};

export const whatsappReady = Boolean(
  config.token && /^\d+$/.test(config.phoneId || '') &&
  /^v\d+\.\d+$/.test(config.version || '') && config.upcoming && config.expired,
);

export async function sendTemplate(member, stage) {
  try {
    const response = await fetch(
      `https://graph.facebook.com/${config.version}/${config.phoneId}/messages`,
      {
        method: 'POST',
        headers: { Authorization: `Bearer ${config.token}`, 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(12_000),
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          to: member.phone.slice(1),
          type: 'template',
          template: {
            name: config[stage],
            language: { code: config.language },
            components: [{
              type: 'body',
              parameters: [member.name.split(/\s+/)[0], dateLabel(member.ends)]
                .map((value) => ({ type: 'text', text: value })),
            }],
          },
        }),
      },
    );
    if (!response.ok) {
      return { status: response.status >= 500 ? 'Review required' : 'Rejected', detail: `Meta HTTP ${response.status}` };
    }
    const result = await response.json();
    const id = result.messages?.[0]?.id;
    return id ? { status: 'Accepted', providerId: id } : { status: 'Review required' };
  } catch {
    return { status: 'Review required' };
  }
}
