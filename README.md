# MBSNK Admission Form

The browser calls the Laravel API directly. Configure the Vite environment
variables in the Vercel project:

- `VITE_API_BASE_URL`: `https://mbsnadmin.aliruddro.digital/api`
- `VITE_FILE_BASE_URL`: `https://mbsnadmin.aliruddro.digital`

These values are public URLs, not secrets. Do not put an API key in a `VITE_`
variable because Vite embeds those values in the browser bundle.

Laravel CORS must allow `https://mbsnk.vercel.app`. Student admission, fee,
and result endpoints remain protected on the Laravel server; do not make those
routes public without adding proper user authentication.
