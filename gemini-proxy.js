/* LichenLens: Gemini proxy for Cloudflare Workers.
   The Gemini key lives only here, as the secret GEMINI_API_KEY. The site sends just a photo;
   the prompt, schema and model are fixed on this side so the proxy cannot be used as a free general chatbot.

   Optional variables (Worker > Settings > Variables):
     ALLOWED_ORIGINS  comma list, e.g. https://lichenlens-school.netlify.app  (recommended)
     MODEL            default gemini-3.5-flash-lite
*/

const SYSTEM = 'You help Thai students identify the GROWTH FORM of lichens from photos taken in the field. ' +
  'Decide only from what is visible. Growth forms: crustose (flat crust fused to the surface, cannot be lifted, no lobes), ' +
  'foliose (flat leaf-like lobes with free edges), fruticose (shrubby or hanging branched threads attached at a base), ' +
  'squamulose (small overlapping scales with raised edges, often on soil), leprose (powdery granular, no skin). ' +
  'Be conservative: if the photo is too blurry, too far, or could be moss, algae, fungus, liverwort or paint, say is_lichen=false or growth_form=unknown with low confidence. ' +
  'Never claim a species. genus_guess is an optional Latin genus, or an empty string if unsure. ' +
  'features: up to 3 visible identifying features, each with a short Thai label (at most 6 words) and the approximate centre as x,y fractions 0..1 of the image width and height (0,0 is top-left). ' +
  'setting_cues: one Thai sentence about what the surroundings suggest (tree type, shade, wall, road). ' +
  'photo_issues: Thai notes on how to take a better photo, empty if the photo is fine. ' +
  'reason: one or two Thai sentences saying why you chose this form.';

const FORMS = ['crustose', 'foliose', 'fruticose', 'squamulose', 'leprose'];
const SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['is_lichen', 'growth_form', 'confidence', 'alt_form', 'substrate', 'setting_cues', 'genus_guess', 'features', 'photo_issues', 'reason'],
  properties: {
    is_lichen: { type: 'boolean' },
    growth_form: { type: 'string', enum: FORMS.concat(['unknown']) },
    confidence: { type: 'string', enum: ['high', 'medium', 'low'] },
    alt_form: { type: 'string', enum: FORMS.concat(['none']) },
    substrate: { type: 'string', enum: ['tree_bark', 'rock', 'soil', 'concrete_wall', 'roof_tile', 'leaf', 'other'] },
    setting_cues: { type: 'string' },
    genus_guess: { type: 'string' },
    features: {
      type: 'array',
      items: {
        type: 'object', additionalProperties: false, required: ['label', 'x', 'y'],
        properties: { label: { type: 'string' }, x: { type: 'number' }, y: { type: 'number' } }
      }
    },
    photo_issues: { type: 'array', items: { type: 'string' } },
    reason: { type: 'string' }
  }
};

const MAX_B64 = 3500000; /* about 2.6 MB of image */

function cors(origin) {
  return {
    'access-control-allow-origin': origin || '*',
    'access-control-allow-methods': 'POST, OPTIONS',
    'access-control-allow-headers': 'content-type',
    'access-control-max-age': '86400',
    'vary': 'origin'
  };
}

function reply(obj, origin, status) {
  return new Response(JSON.stringify(obj), {
    status: status || 200,
    headers: Object.assign({ 'content-type': 'application/json; charset=utf-8' }, cors(origin))
  });
}

async function callGemini(model, key, body) {
  const res = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-goog-api-key': key },
    body: JSON.stringify(body)
  });
  let data = {};
  try { data = await res.json(); } catch (e) { /* keep empty */ }
  return { status: res.status, data };
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get('origin') || '';
    const allowed = (env.ALLOWED_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean);
    if (allowed.length && !allowed.includes(origin)) {
      return reply({ status: 403, data: { error: { message: 'origin not allowed', status: 'PERMISSION_DENIED' } } }, null, 403);
    }
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(origin) });
    if (request.method !== 'POST') return reply({ status: 405, data: { error: { message: 'POST only' } } }, origin, 405);
    if (!env.GEMINI_API_KEY) return reply({ status: 500, data: { error: { message: 'proxy has no key', status: 'INTERNAL' } } }, origin, 500);

    let image = '';
    try { image = String((await request.json()).image || ''); } catch (e) { /* fall through */ }
    if (!image || image.length > MAX_B64 || /[^A-Za-z0-9+/=]/.test(image)) {
      return reply({ status: 400, data: { error: { message: 'bad image', status: 'INVALID_ARGUMENT' } } }, origin, 400);
    }

    const model = env.MODEL || 'gemini-3.5-flash-lite';
    const body = {
      systemInstruction: { parts: [{ text: SYSTEM }] },
      contents: [{ parts: [
        { inline_data: { mime_type: 'image/jpeg', data: image } },
        { text: 'ภาพนี้คือไลเคนกลุ่มไหน ตอบเป็น JSON ตาม schema' }
      ] }],
      generationConfig: {
        responseMimeType: 'application/json',
        responseJsonSchema: SCHEMA,
        thinkingConfig: { thinkingLevel: 'minimal' }
      }
    };

    let r = await callGemini(model, env.GEMINI_API_KEY, body);
    const e = (r.data && r.data.error) || {};
    if (r.status === 400 && e.status === 'INVALID_ARGUMENT' && !/API key/i.test(e.message || '')) {
      const plain = JSON.parse(JSON.stringify(body));
      delete plain.generationConfig.thinkingConfig;
      if (/schema/i.test(e.message || '')) {
        delete plain.generationConfig.responseJsonSchema;
        plain.systemInstruction.parts[0].text += ' Reply with JSON only, with these keys: ' + Object.keys(SCHEMA.properties).join(', ') + '.';
      }
      r = await callGemini(model, env.GEMINI_API_KEY, plain);
    }
    return reply(r, origin, 200);
  }
};
