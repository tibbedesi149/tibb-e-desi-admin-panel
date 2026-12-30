import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { SESSION_COOKIE, isValidSessionToken } from '@/lib/session';

// Sends signed-out visitors to the login page. This is for convenience only:
// the admin layout and every server action check the session themselves.
export function proxy(request: NextRequest) {
  // Actions report an ended session in their result, so let them answer.
  if (request.method === 'POST' && request.headers.has('next-action')) {
    return NextResponse.next();
  }

  const signedIn = isValidSessionToken(request.cookies.get(SESSION_COOKIE)?.value);
  const onLogin = request.nextUrl.pathname === '/login';

  if (!signedIn && !onLogin) return NextResponse.redirect(new URL('/login', request.url));
  if (signedIn && onLogin) return NextResponse.redirect(new URL('/', request.url));
  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!api/shadowfax$|api/new-orders$|sw\\.js$|manifest\\.webmanifest$|_next/static|_next/image|images/|icon\\.svg$|apple-icon\\.png$).*)'],
};
