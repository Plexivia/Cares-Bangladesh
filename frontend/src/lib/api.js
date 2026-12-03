import fallbackTeam from '@/data/team.json';
import fallbackPosts from '@/data/posts.json';
import fallbackSeo from '@/data/seoMetadata.json';
import siteConfig from '@/data/siteConfig.json';

// Resolves base API URL based on runtime environment
export const getApiBaseUrl = () => {
  if (typeof window !== 'undefined') {
    if (process.env.NEXT_PUBLIC_API_URL) {
      return process.env.NEXT_PUBLIC_API_URL;
    }
    const isLocal =
      window.location.hostname === 'localhost' ||
      window.location.hostname === '127.0.0.1' ||
      window.location.hostname.startsWith('192.168.');
    return isLocal ? 'http://localhost:5092' : '';
  }
  return (
    process.env.INTERNAL_API_URL ||
    process.env.NEXT_PUBLIC_API_URL ||
    (process.env.NODE_ENV === 'production' ? 'http://server:5092' : 'http://localhost:5092')
  );
};

// Fetches public branding assets with fallback values
export const getBranding = async () => {
  const fallback = {
    logoUrl: '/uploads/2024/09/CARES-Bangladesh-Logo-5__1_-removebg-preview.png',
    faviconUrl: '/uploads/2024/08/site_icon-removebg-preview.png',
  };

  try {
    const res = await fetch(`${getApiBaseUrl()}/api/v1/settings/public/branding`, {
      next: { revalidate: 60 },
    });
    if (!res.ok) return fallback;
    const json = await res.json();
    return {
      logoUrl: json.data?.logoUrl || fallback.logoUrl,
      faviconUrl: json.data?.faviconUrl || fallback.faviconUrl,
    };
  } catch (err) {
    return fallback;
  }
};

// Fetches site-wide or slug-specific SEO configuration
export const getSeoConfig = async (slug = '') => {
  const fallbackKey = slug || 'home';
  const localSeo = fallbackSeo[fallbackKey] || fallbackSeo['home'] || {};

  const fallback = {
    metaTitle: localSeo.title || 'Cares Bangladesh | Occupational & Speech Therapy Center in Dhaka',
    metaDescription: localSeo.description || 'Best Occupational, Speech & Language Therapy, ABA & Early Childhood Learning center in Dhaka Bangladesh.',
    keywords: ['Occupational Therapy', 'Speech Therapy', 'ABA Therapy', 'Autism Care Center', 'Dhaka'],
    ogImage: localSeo.openGraphImage || '/uploads/2024/09/CARES-Bangladesh-Logo-5__1_-removebg-preview.png',
    siteName: 'Cares Bangladesh',
    twitterHandle: '@caresbangladesh',
    canonicalBaseUrl: siteConfig.siteUrl,
    canonical: localSeo.canonical || `${siteConfig.siteUrl}${slug ? `/${slug}` : ''}`,
    isRobotsNoindex: Boolean(localSeo.isRobotsNoindex),
  };

  try {
    const endpoint = slug ? `${getApiBaseUrl()}/api/v1/settings/public/seo/${slug}` : `${getApiBaseUrl()}/api/v1/settings/public/seo`;
    const res = await fetch(endpoint, { next: { revalidate: 60 } });
    if (!res.ok) return fallback;
    const json = await res.json();
    if (json.status !== 'success' || !json.data) return fallback;
    return {
      ...fallback,
      ...json.data,
      metaTitle: json.data.metaTitle || json.data.title || fallback.metaTitle,
      metaDescription: json.data.metaDescription || json.data.description || fallback.metaDescription,
      canonical: json.data.canonical || fallback.canonical,
      ogImage: json.data.ogImage || fallback.ogImage,
    };
  } catch (err) {
    return fallback;
  }
};

// Fetches clinical team members with local fallback
export const getTeam = async () => {
  try {
    const res = await fetch(`${getApiBaseUrl()}/api/v1/team/public`, {
      next: { revalidate: 60 },
    });
    if (!res.ok) return fallbackTeam;
    const json = await res.json();
    if (json.status === 'success' && Array.isArray(json.data)) {
      // The dashboard is the source of truth: show exactly what it holds
      return json.data;
    }
    return fallbackTeam;
  } catch (err) {
    return fallbackTeam;
  }
};

// Fetches active home sliders with local fallback
export const getHomeSliders = async () => {
  try {
    const res = await fetch(`${getApiBaseUrl()}/api/v1/home-slider/public`, {
      next: { revalidate: 60 },
    });
    if (!res.ok) return [];
    const json = await res.json();
    if (json.status === 'success' && Array.isArray(json.data)) {
      return json.data;
    }
    return [];
  } catch (err) {
    return [];
  }
};

// Fetches published blog articles with search and pagination
export const getBlogs = async (params = {}) => {
  const { page = 1, limit = 9, search = '', category = '' } = params;
  const query = new URLSearchParams();
  if (page) query.set('page', String(page));
  if (limit) query.set('limit', String(limit));
  if (search) query.set('search', search);
  if (category && category !== 'All') query.set('category', category);

  try {
    const res = await fetch(`${getApiBaseUrl()}/api/v1/blogs/public?${query.toString()}`, {
      next: { revalidate: 30 },
    });
    if (res.ok) {
      const json = await res.json();
      if (json.status === 'success' && Array.isArray(json.data)) {
        if (json.data.length > 0 || (search || (category && category !== 'All'))) {
          return {
            blogs: json.data,
            pagination: json.pagination || {
              total: json.data.length,
              page,
              limit,
              totalPages: Math.ceil(json.data.length / limit) || 1,
            },
          };
        }
      }
    }
  } catch (err) {}

  const filtered = (fallbackPosts || []).filter((p) => {
    const matchSearch = !search || p.title.toLowerCase().includes(search.toLowerCase()) || (p.excerpt && p.excerpt.toLowerCase().includes(search.toLowerCase()));
    const matchCat = !category || category === 'All' || (p.categories && p.categories.some((c) => (typeof c === 'string' ? c === category : c.name === category || c.slug === category)));
    return matchSearch && matchCat;
  });

  const total = filtered.length;
  const totalPages = Math.ceil(total / limit) || 1;
  const slice = filtered.slice((page - 1) * limit, page * limit);

  return {
    blogs: slice,
    pagination: { total, page, limit, totalPages },
  };
};

// Fetches a single blog article by slug
export const getBlogBySlug = async (slug) => {
  if (!slug) return null;

  try {
    const res = await fetch(`${getApiBaseUrl()}/api/v1/blogs/public/${encodeURIComponent(slug)}`, {
      next: { revalidate: 30 },
    });
    if (res.ok) {
      const json = await res.json();
      if (json.status === 'success' && json.data) {
        return json.data;
      }
    }
  } catch (err) {}

  const raw = String(slug).trim().toLowerCase();
  let decoded = raw;
  try {
    decoded = decodeURIComponent(raw).toLowerCase();
  } catch (e) {}

  const found = (fallbackPosts || []).find((p) => {
    if (!p.slug) return false;
    const s = p.slug.toLowerCase();
    let sDecoded = s;
    try {
      sDecoded = decodeURIComponent(s).toLowerCase();
    } catch (e) {}
    return s === raw || s === decoded || sDecoded === raw || sDecoded === decoded;
  });
  return found || null;
};

// Fetches list of all distinct blog categories
export const getBlogCategories = async () => {
  try {
    const res = await fetch(`${getApiBaseUrl()}/api/v1/blogs/public/categories`, {
      next: { revalidate: 60 },
    });
    if (res.ok) {
      const json = await res.json();
      if (json.status === 'success' && Array.isArray(json.data) && json.data.length > 0) {
        return ['All', ...json.data];
      }
    }
  } catch (err) {}

  const catSet = new Set(['All']);
  (fallbackPosts || []).forEach((p) => {
    if (Array.isArray(p.categories)) {
      p.categories.forEach((c) => {
        const name = typeof c === 'string' ? c : c.name || c.slug;
        if (name) catSet.add(name);
      });
    }
  });

  return Array.from(catSet);
};

// Fetches public Meta Pixel settings with local siteConfig fallback
export const getMetaPixelSettings = async () => {
  const defaultEvents = {
    pageView: true,
    viewContent: true,
    contact: true,
    schedule: true,
    lead: true,
    purchase: true,
  };

  const fallback = {
    pixelId: siteConfig.metaPixelId || '',
    isEnabled: true,
    enableBrowserPixel: true,
    events: defaultEvents,
  };

  try {
    const res = await fetch(`${getApiBaseUrl()}/api/v1/settings/public/meta-pixel`, {
      next: { revalidate: 60 },
    });
    if (!res.ok) return fallback;
    const json = await res.json();
    if (json.status !== 'success' || !json.data) return fallback;
    return {
      pixelId: json.data.pixelId || fallback.pixelId,
      isEnabled: json.data.isEnabled !== false,
      enableBrowserPixel: json.data.enableBrowserPixel !== false,
      events: { ...defaultEvents, ...(json.data.events || {}) },
    };
  } catch (err) {
    return fallback;
  }
};

// Submits tour or assessment booking inquiry to backend
export const submitInquiry = async (payload) => {
  try {
    const res = await fetch(`${getApiBaseUrl()}/api/v1/inquiries`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    if (!res.ok || json.status !== 'success') {
      throw new Error(json.message || 'Failed to submit inquiry');
    }
    return { success: true, data: json.data, message: json.message };
  } catch (err) {
    return { success: false, message: err.message || 'Submission failed' };
  }
};
