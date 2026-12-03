# MBSNK Admission Form

The browser sends API requests to the same-origin `/api/proxy` Vercel function.
The function forwards supported routes to Laravel and adds the API key on the
server, so the key is not included in the frontend bundle.

Configure these variables in the Vercel project settings for every deployment
environment:

- `LARAVEL_API_BASE_URL`: Laravel API base URL, for example
  `https://mbsnadmin.aliruddro.digital/api`
- `LARAVEL_API_KEY`: a key that exists in the Laravel server's `api_keys` table

Do not use a `VITE_` prefix for the API key. Vite exposes `VITE_` variables to
the browser.

`VITE_FILE_BASE_URL` remains the base URL for downloadable files. The deployed
frontend routes all Laravel API calls through the Vercel function; local
development continues to use `VITE_API_BASE_URL`.
