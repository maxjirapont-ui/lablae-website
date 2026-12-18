import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function proxy(request: NextRequest) {
  const url = request.nextUrl.clone();
  const rawPath = request.nextUrl.pathname;
  if (rawPath.startsWith('/shop/orders/')) {
    const response = NextResponse.next();
    response.headers.set('Cache-Control', 'private, no-store');
    response.headers.set('Referrer-Policy', 'no-referrer');
    response.headers.set('X-Robots-Tag', 'noindex, nofollow');
    return response;
  }

  let decodedPath = '';
  try {
    decodedPath = decodeURIComponent(rawPath);
  } catch {
    decodedPath = rawPath;
  }

  // 1. Google Sites Menu URLs
  // Send every shared Google Sites menu URL to the recommended dishes first.
  if (
    decodedPath.includes('เมนอาหาร') ||
    decodedPath.includes('เมนูอาหาร') ||
    rawPath.includes('%E0%B9%80%E0%B8%A1%E0%B8%99%E0%B8%AD%E0%B8%B2%E0%B8%AB%E0%B8%B2%E0%B8%A3') ||
    rawPath.includes('%E0%B9%80%E0%B8%A1%E0%B8%99%E0%B8%B9%E0%B8%AD%E0%B8%B2%E0%B8%AB%E0%B8%B2%E0%B8%A3')
  ) {
    url.pathname = '/menu';
    url.search = '?category=' + encodeURIComponent('เมนูแนะนำ');
    return NextResponse.redirect(url, 301);
  }

  // 2. Google Sites About / Directions URLs
  // Matches: /รจกเรา/เสนทางมาราน, /รู้จักเรา/เส้นทางมาร้าน, /รจกเรา/บาน-100-ป, etc.
  if (
    decodedPath.includes('รจกเรา') ||
    decodedPath.includes('รู้จักเรา') ||
    rawPath.includes('%E0%B8%A3%E0%B8%88%E0%B8%81%E0%B9%80%E0%B8%A3%E0%B8%B2') ||
    rawPath.includes('%E0%B8%A3%E0%B8%B9%E0%B9%89%E0%B8%88%E0%B8%B1%E0%B8%81%E0%B9%80%E0%B8%A3%E0%B8%B2')
  ) {
    if (
      decodedPath.includes('เสนทาง') ||
      decodedPath.includes('เส้นทาง') ||
      decodedPath.includes('แผนที่') ||
      decodedPath.includes('มาราน') ||
      decodedPath.includes('มาร้าน')
    ) {
      url.pathname = '/directions';
      url.search = '';
      return NextResponse.redirect(url, 301);
    }
    url.pathname = '/about';
    url.search = '';
    return NextResponse.redirect(url, 301);
  }

  // 3. Google Sites Articles / Blog URLs
  // Matches: /บทความ/...
  if (
    decodedPath.includes('บทความ') ||
    rawPath.includes('%E0%B8%9A%E0%B8%97%E0%B8%84%E0%B8%A7%E0%B8%B2%E0%B8%A1')
  ) {
    url.pathname = '/blog';
    url.search = '';
    return NextResponse.redirect(url, 301);
  }

  // 4. Old /home
  if (decodedPath === '/home' || decodedPath === '/home/') {
    url.pathname = '/';
    url.search = '';
    return NextResponse.redirect(url, 301);
  }

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-public-entry", rawPath);
  return NextResponse.next({request:{headers:requestHeaders}});
}

export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - uploads (uploaded files)
     * - images (static images)
     * - api routes
     */
    '/((?!_next/static|_next/image|favicon.ico|uploads|images|api).*)',
  ],
};
