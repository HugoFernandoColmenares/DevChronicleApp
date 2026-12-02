import { readdirSync, readFileSync, writeFileSync } from 'node:fs';

import { listPublished } from './lib/firestore-public.mjs';
import { loadEnv } from './lib/load-env.mjs';
import { entryFromMarkdown } from './lib/markdown-entry.mjs';

loadEnv();

const siteUrl = (process.env.NG_APP_SITE_URL || 'https://devchronicle-hugo.web.app').replace(
  /\/+$/,
  '',
);

const robots = `User-agent: *
Allow: /
Disallow: /admin
Disallow: /admin/**
Disallow: /articulos
Disallow: /desafios

Sitemap: ${siteUrl}/sitemap.xml
`;

const contentDir = new URL('../public/content/', import.meta.url);
const repoEntries = readdirSync(contentDir)
  .filter((name) => name.endsWith('.md'))
  .map((name) =>
    entryFromMarkdown(name.slice(0, -3), readFileSync(new URL(name, contentDir), 'utf8')),
  )
  .filter(({ entry }) => entry.status === 'published');

let remoteEntries = [];
let remoteChallenges = [];
try {
  [remoteEntries, remoteChallenges] = await Promise.all([
    listPublished('entries', ['slug', 'updatedAt', 'publishedAt']),
    listPublished('challenges', ['slug', 'updatedAt', 'publishedAt']),
  ]);
} catch (error) {
  console.warn(`Sitemap: continuing with repository content only (${error.message}).`);
}

const articleSlugs = unique([
  ...repoEntries.map(({ entry }) => entry.slug),
  ...remoteEntries.map((item) => item.slug).filter(Boolean),
]).sort();
const challengeSlugs = unique(remoteChallenges.map((item) => item.slug).filter(Boolean)).sort();

const repoBySlug = new Map(repoEntries.map(({ entry }) => [entry.slug, entry]));
const remoteBySlug = new Map(remoteEntries.map((item) => [item.slug, item]));
const challengeBySlug = new Map(remoteChallenges.map((item) => [item.slug, item]));

function day(value) {
  if (!value) {
    return '';
  }
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '' : date.toISOString().slice(0, 10);
}

function articleLastmod(slug) {
  const remote = remoteBySlug.get(slug);
  const repo = repoBySlug.get(slug);
  return (
    day(remote?.updatedAt) ||
    day(remote?.publishedAt) ||
    day(repo?.updatedAt) ||
    day(repo?.publishedAt)
  );
}

function challengeLastmod(slug) {
  const remote = challengeBySlug.get(slug);
  return day(remote?.updatedAt) || day(remote?.publishedAt);
}

const latest = articleSlugs.map(articleLastmod).filter(Boolean).sort().at(-1) || day(new Date());

function urlEntry(loc, changefreq, priority, lastmod) {
  const stamp = lastmod ? `\n    <lastmod>${lastmod}</lastmod>` : '';
  return `  <url>
    <loc>${loc}</loc>${stamp}
    <changefreq>${changefreq}</changefreq>
    <priority>${priority}</priority>
  </url>`;
}

const detailUrls = [
  ...articleSlugs.map((slug) =>
    urlEntry(`${siteUrl}/post/${slug}`, 'monthly', '0.7', articleLastmod(slug)),
  ),
  ...challengeSlugs.map((slug) =>
    urlEntry(`${siteUrl}/challenges/${slug}`, 'monthly', '0.6', challengeLastmod(slug) || latest),
  ),
].join('\n');

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urlEntry(`${siteUrl}/`, 'weekly', '1.0', latest)}
${urlEntry(`${siteUrl}/articles`, 'weekly', '0.8', latest)}
${urlEntry(`${siteUrl}/challenges`, 'weekly', '0.7', latest)}
${detailUrls}
</urlset>
`;

writeFileSync(new URL('../public/robots.txt', import.meta.url), robots);
writeFileSync(new URL('../public/sitemap.xml', import.meta.url), sitemap);

console.log(
  `Wrote robots.txt and sitemap.xml for ${siteUrl} (${articleSlugs.length} articles, ${challengeSlugs.length} challenges).`,
);

function unique(values) {
  return [...new Set(values)];
}
