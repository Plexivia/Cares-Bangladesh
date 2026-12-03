'use client';

import { useEffect, useRef } from 'react';
import { trackMetaViewContent } from '@/lib/metaPixel';

// Fires a deduplicated Meta ViewContent event once per mounted program, service or article page
const MetaViewContent = ({ contentName, contentCategory = 'service-page', contentType = 'product', contentIds = [] }) => {
  const firedRef = useRef(false);

  useEffect(() => {
    if (firedRef.current || !contentName) return;
    firedRef.current = true;

    const timer = setTimeout(() => {
      trackMetaViewContent({
        content_name: contentName,
        content_category: contentCategory,
        content_type: contentType,
        ...(contentIds.length ? { content_ids: contentIds } : {}),
      });
    }, 800);

    return () => clearTimeout(timer);
  }, [contentName, contentCategory, contentType, contentIds]);

  return null;
};

export default MetaViewContent;
