const endpoint = 'https://postie.duncanclaw.ai/submissions';
// Public, site-scoped browser key from the previous Base13 contact form.
const siteKey = 'GiiAEDg7LSErArfDrx2_b_dYwl5CT9k3';

export async function sendLead({ company, email, message, nickname }) {
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Api-Key': siteKey },
    body: JSON.stringify({
      name: company,
      email,
      message: message?.trim() || 'Pre-flight Audit enquiry',
      nickname,
    }),
  });
  if (!response.ok || (await response.json()).ok !== true) {
    throw new Error('Postie did not accept the enquiry');
  }
}
