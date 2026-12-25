export interface SeoRoute {
  path: string;
  changefreq?:
    | "always"
    | "hourly"
    | "daily"
    | "weekly"
    | "monthly"
    | "yearly"
    | "never";
  priority?: number;
  lastmod?: string;
}

export const seoRoutes: SeoRoute[] = [
  { path: "/", changefreq: "daily", priority: 1.0 },
  { path: "/properties", changefreq: "daily", priority: 0.9 },
  { path: "/discover", changefreq: "daily", priority: 0.8 },
  { path: "/list-your-property", changefreq: "weekly", priority: 0.8 },
  { path: "/how-it-works", changefreq: "monthly", priority: 0.8 },
  { path: "/safety", changefreq: "monthly", priority: 0.8 },
  { path: "/faq", changefreq: "monthly", priority: 0.7 },
  { path: "/contact", changefreq: "monthly", priority: 0.6 },
  { path: "/about", changefreq: "monthly", priority: 0.7 },
  { path: "/refund-policy", changefreq: "monthly", priority: 0.5 },
  { path: "/host-rules", changefreq: "monthly", priority: 0.5 },
];
