import { MetadataRoute } from 'next';
import { BRAND_CONFIG } from '@/lib/pedro-figueira-config';

export default function robots(): MetadataRoute.Robots {
  const baseUrl = BRAND_CONFIG.siteUrl;
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/dashboard/', '/painel-cliente/', '/api/', '/login', '/recuperar-senha'],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
