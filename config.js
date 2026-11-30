/* LichenLens: site configuration.

   GEMINI_KEY  Paste your Gemini API key between the quotes. Everyone who opens the site can read it
               (View Source), so use a free key with no billing, only for the classroom, and replace it
               if it leaks. Never share this file publicly with a key inside.
   PROXY_URL   Optional safer setup: address of the Cloudflare Worker in gemini-proxy.js that holds the
               key instead. If GEMINI_KEY is filled, the key is used and PROXY_URL is ignored.
   MODEL       Gemini model used when GEMINI_KEY is set.

   Leave both empty to run without AI (on-device estimate and pick-a-group list). */
window.LL_CONFIG = {
  GEMINI_KEY: 'AQ.Ab8RN6JGi3bbF0LWd9VtgJ3HHoxUXsFvqEyTutO9TTQxWu9k5w',
  PROXY_URL: '',
  MODEL: 'gemini-3.5-flash-lite'
};
