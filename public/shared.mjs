export const money = (value) => new Intl.NumberFormat('en-IN', {
  style: 'currency', currency: 'INR', maximumFractionDigits: 0,
}).format(value);

export const dateLabel = (value, options = { dateStyle: 'medium' }) =>
  new Intl.DateTimeFormat('en-IN', { ...options, timeZone: 'UTC' }).format(new Date(value));

export const escape = (value) => String(value ?? '').replace(/[&<>"']/g, (character) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[character]));

export async function request(url, body) {
  const options = body === undefined ? {} : {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  };
  const response = await fetch(url, options);
  if (response.headers.get('Content-Type')?.includes('application/json')) {
    const result = await response.json();
    if (response.ok) return result;
    throw new Error(result.error || 'Something went wrong. Try again.');
  }
  throw new Error('The connection was interrupted. Try again.');
}
