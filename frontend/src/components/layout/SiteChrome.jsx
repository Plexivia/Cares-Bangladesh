'use client';

import { usePathname } from 'next/navigation';

// Landing pages that must keep visitors on the page: no top bar, menu or footer
const BARE_PATHS = ['/free-screening'];

// Renders the site header/footer everywhere except the bare landing pages
const SiteChrome = ({ children }) => {
  const pathname = usePathname() || '';
  if (BARE_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`))) return null;
  return children;
};

export default SiteChrome;
