import { getSiteUrl, SITE_NAME } from "@/lib/seo/site";

const featureList = [
  "Private account-based notes",
  "Checklists and images",
  "Labels and search",
  "Label note counts and home-page visibility controls",
  "One rich journal entry per day with monthly views",
  "Pinning, archive, and trash",
  "Free Docker self-hosting",
  "PostgreSQL data storage"
];

export function getLandingStructuredData() {
  const siteUrl = getSiteUrl().toString();
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${siteUrl}#website`,
        name: SITE_NAME,
        url: siteUrl,
        description: "Private, calm, and self-hostable note-taking application",
        inLanguage: "en"
      },
      {
        "@type": "SoftwareApplication",
        "@id": `${siteUrl}#software`,
        name: SITE_NAME,
        url: siteUrl,
        applicationCategory: "ProductivityApplication",
        operatingSystem: "Web, Docker",
        description: "A Google Keep-inspired notes and journal app with rich entries, flexible labels, search, and free self-hosting.",
        featureList,
        offers: {
          "@type": "Offer",
          name: "Clipora Self-hosted",
          price: "0",
          priceCurrency: "EUR",
          availability: "https://schema.org/InStock",
          url: new URL("/docs", siteUrl).toString()
        },
        publisher: {
          "@type": "Organization",
          name: SITE_NAME,
          url: siteUrl
        }
      }
    ]
  };
}

export function getPricingStructuredData() {
  const siteUrl = getSiteUrl().toString();
  const pricingUrl = new URL("/pricing", siteUrl).toString();
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": `${pricingUrl}#webpage`,
        name: "Clipora Pricing",
        url: pricingUrl,
        description: "Compare free self-hosted Clipora with the low-cost managed hosting plan.",
        isPartOf: { "@id": `${siteUrl}#website` }
      },
      {
        "@type": "SoftwareApplication",
        name: SITE_NAME,
        url: siteUrl,
        applicationCategory: "ProductivityApplication",
        operatingSystem: "Web, Docker",
        offers: [
          {
            "@type": "Offer",
            name: "Clipora Self-hosted",
            price: "0",
            priceCurrency: "EUR",
            availability: "https://schema.org/InStock",
            url: new URL("/docs", siteUrl).toString()
          },
          {
            "@type": "Offer",
            name: "Clipora Managed",
            price: "2.99",
            priceCurrency: "EUR",
            availability: "https://schema.org/PreOrder",
            url: pricingUrl
          }
        ]
      }
    ]
  };
}

export function getDocsStructuredData() {
  const siteUrl = getSiteUrl().toString();
  const docsUrl = new URL("/docs", siteUrl).toString();
  return {
    "@context": "https://schema.org",
    "@type": "TechArticle",
    headline: "How to self-host Clipora with Docker",
    description: "Installation, configuration, storage, updates, backups, Google OAuth, and production security for Clipora.",
    url: docsUrl,
    mainEntityOfPage: docsUrl,
    dateModified: "2026-07-22",
    author: {
      "@type": "Organization",
      name: SITE_NAME,
      url: siteUrl
    },
    publisher: {
      "@type": "Organization",
      name: SITE_NAME,
      url: siteUrl
    },
    about: ["Docker", "Next.js", "PostgreSQL", "Self-hosting", "Note-taking software", "Journal software"],
    inLanguage: "en"
  };
}
