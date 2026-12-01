/* LichenLens: site configuration.

   PROXY_URL  Address of your Cloudflare Worker (code in gemini-proxy.js). The Gemini API key is stored
              ONLY there, as the Worker secret GEMINI_API_KEY.

   NEVER put an API key in this file or anywhere in the GitHub repository: it would be public,
   and Google revokes keys that leak.

   Leave PROXY_URL empty to run without AI (on-device estimate and pick-a-group list). */
window.LL_CONFIG = {
  PROXY_URL: 'https://lichenlens-proxy.jaktam15462.workers.dev'
};
