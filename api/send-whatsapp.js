// SIRC 2026 — WhatsApp Member Booth Broadcaster (Vercel Serverless Function)
// Sends an APPROVED Meta WhatsApp Cloud API *template* message with 6 body
// variables ({{1}}..{{6}}) to one opted-in member per request. No npm deps.
//
// POST /api/send-whatsapp
//   { pin, action:"verify" }                    -> { ok:true } if PIN is correct
//   { pin, contact:{ name, memberId, serialNo, date, booth, location, phone } }
//                                                -> sends one template message
//
// Required Vercel env vars:
//   ADMIN_BROADCAST_PIN        - admin unlock PIN (validated on every request)
//   WHATSAPP_TOKEN             - Meta system-user / permanent access token
//   WHATSAPP_PHONE_NUMBER_ID   - Cloud API phone number id
//   WHATSAPP_TEMPLATE_NAME     - approved template name (6 body variables, in order below)
//   WHATSAPP_TEMPLATE_LANG     - template language code (e.g. "en" or "en_US"); default "en"
//   WHATSAPP_API_VERSION       - optional, default "v21.0"
//
// Template body variable order MUST be:
//   {{1}} Member Name  {{2}} Member ID  {{3}} Serial No
//   {{4}} Date & Timings  {{5}} Assigned Booth  {{6}} Location / Mode

function readBody(req) {
  return new Promise((resolve) => {
    if (req.body && typeof req.body === 'object') return resolve(req.body);
    let raw = '';
    try {
      req.on('data', (c) => { raw += c; });
      req.on('end', () => { try { resolve(raw ? JSON.parse(raw) : {}); } catch (e) { resolve({}); } });
      req.on('error', () => resolve({}));
    } catch (e) { resolve({}); }
  });
}

function normalizePhone(v) {
  let d = String(v == null ? '' : v).replace(/[^\d]/g, '');
  d = d.replace(/^0+/, '');
  if (d.length === 10) d = '91' + d;
  // tolerate a already-prefixed 12-digit India number
  if (d.length === 12 && d.indexOf('91') === 0) return d;
  if (d.length === 10) return '91' + d;
  return d; // caller validates
}
function validPhone(d) { return /^91\d{10}$/.test(d); }

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Access-Control-Allow-Origin', '*');

  if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'method-not-allowed' });

  const PIN = process.env.ADMIN_BROADCAST_PIN;
  if (!PIN) return res.status(500).json({ ok: false, error: 'admin-pin-not-configured' });

  const body = await readBody(req);
  if (!body || String(body.pin || '') !== String(PIN)) {
    return res.status(401).json({ ok: false, error: 'unauthorized' });
  }

  if (body.action === 'verify') return res.status(200).json({ ok: true });

  const token = process.env.WHATSAPP_TOKEN;
  const phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  const template = process.env.WHATSAPP_TEMPLATE_NAME;
  const lang = process.env.WHATSAPP_TEMPLATE_LANG || 'en';
  const apiVersion = process.env.WHATSAPP_API_VERSION || 'v21.0';
  if (!token || !phoneId || !template) {
    return res.status(500).json({ ok: false, error: 'whatsapp-not-configured' });
  }

  const c = body.contact || {};
  const phone = normalizePhone(c.phone);
  if (!validPhone(phone)) return res.status(200).json({ ok: false, error: 'invalid-phone', phone });

  const field = (v) => ({ type: 'text', text: String(v == null || v === '' ? '-' : v).slice(0, 1024) });
  const payload = {
    messaging_product: 'whatsapp',
    to: phone,
    type: 'template',
    template: {
      name: template,
      language: { code: lang },
      components: [{
        type: 'body',
        parameters: [
          field(c.name),      // {{1}}
          field(c.memberId),  // {{2}}
          field(c.serialNo),  // {{3}}
          field(c.date),      // {{4}}
          field(c.booth),     // {{5}}
          field(c.location),  // {{6}}
        ],
      }],
    },
  };

  try {
    const r = await fetch(`https://graph.facebook.com/${apiVersion}/${phoneId}/messages`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) {
      const msg = (data && data.error && data.error.message) || ('HTTP ' + r.status);
      return res.status(200).json({ ok: false, error: msg, to: phone });
    }
    const id = data && data.messages && data.messages[0] && data.messages[0].id;
    return res.status(200).json({ ok: true, id: id || null, to: phone });
  } catch (e) {
    return res.status(200).json({ ok: false, error: String((e && e.message) || e), to: phone });
  }
};
