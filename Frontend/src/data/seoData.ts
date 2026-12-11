export interface PageSEO {
  noindex?: boolean
  nofollow?: boolean
  noarchive?: boolean
  nosnippet?: boolean
  noimageindex?: boolean
  notranslate?: boolean
  maxSnippet?: number
  maxImagePreview?: "none" | "standard" | "large"
  maxVideoPreview?: number
  title: string
  description: string
  keywords: string | string[]
  image?: string
  type?: string
  structuredData?: object
  url?: string
  twitterCard?: string
  twitterSite?: string
  twitterCreator?: string
}

// SEO for account pages. Public pages get theirs from hooks/useSEOData.ts.
export const seoData: Record<string, PageSEO> = {
  signup: {
    title: "Create Your Account | Trinity Waterproofing",
    description:
      "Create a Trinity Waterproofing account to order waterproofing products, track deliveries and save your addresses.",
    keywords: ["Trinity Waterproofing account", "create account", "waterproofing products Nepal"],
    type: "website",
    noindex: true,
  },
  dashboard: {
    title: "My Account | Trinity Waterproofing",
    description: "Manage your Trinity Waterproofing account, view your orders and track deliveries.",
    keywords: ["account dashboard", "order history", "Trinity Waterproofing"],
    type: "website",
    noindex: true,
  },
}
