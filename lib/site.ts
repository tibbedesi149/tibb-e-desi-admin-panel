/** The website's address, if set. On a developer's computer it is port 3000. */
export const SITE =
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.NODE_ENV === 'development' ? 'http://localhost:3000' : null);

/** The code the website shows to people who join the mailing list. */
export const WELCOME_CODE = 'TIBB15';
