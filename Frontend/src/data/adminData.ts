// Blog Posts
export interface BlogPost {
  id: string;
  title: string;
  slug: string;
  content: string;
  excerpt: string;
  featuredImage: string;
  author: string;
  category: string;
  tags: string[];
  status: 'published' | 'draft' | 'archived';
  publishedAt?: string;
  createdAt: string;
  updatedAt: string;
  seo: {
    title: string;
    description: string;
    keywords: string;
  };
}

// Categories
export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  image?: string;
  parentId?: string;
  sortOrder: number;
  isActive: boolean;
  createdAt: string;
}

// Sliders
export interface Slider {
  id: string;
  title: string;
  subtitle?: string;
  image: string;
  link?: string;
  buttonText?: string;
  sortOrder: number;
  isActive: boolean;
  createdAt: string;
}

// SEO Pages
export interface SEOPage {
  id: string;
  pageName: string;
  path: string;
  title: string;
  description: string;
  keywords: string;
  ogImage?: string;
  isActive: boolean;
  updatedAt: string;
}

// Navigation Items
export interface NavigationItem {
  id: string;
  label: string;
  path: string;
  parentId?: string;
  sortOrder: number;
  isActive: boolean;
  target: '_self' | '_blank';
  location: 'header' | 'footer';
}

// Mock data for admin pages that are not yet connected to the API.

export const mockCategories: Category[] = [
  { id: '1', name: "Water Proofing Coating", slug: 'water-proofing-coating', description: "Coatings that form a strong, moisture-resistant barrier on roofs, terraces, walls and wet areas.", sortOrder: 1, isActive: true, createdAt: '2025-01-17' },
  { id: '2', name: "Membrane Water Proofing", slug: 'membrane-water-proofing', description: "Flexible sheet and liquid membranes that give a seamless barrier against water penetration.", sortOrder: 2, isActive: true, createdAt: '2025-01-17' },
  { id: '3', name: "Repair Products", slug: 'repair-products', description: "Leak plugs, bonding agents and admixtures to fix cracks and leaks and strengthen concrete.", sortOrder: 3, isActive: true, createdAt: '2025-01-17' },
  { id: '4', name: "Epoxy Products", slug: 'epoxy-products', description: "Epoxy coatings, grouts and adhesives for strong, chemical-resistant bonding and finishes.", sortOrder: 4, isActive: true, createdAt: '2025-01-17' },
  { id: '5', name: "Structure Strengthening & Retrofitting", slug: 'structure-strengthening-retrofitting', description: "Products that reinforce and restore the stability of existing structures.", sortOrder: 5, isActive: true, createdAt: '2025-01-17' },
  { id: '6', name: "Cleaning Products", slug: 'cleaning-products', description: "Cleaners that remove dirt, stains and contaminants before or after treatment.", sortOrder: 6, isActive: true, createdAt: '2025-01-17' },
  { id: '7', name: "Furniture Fittings", slug: 'furniture-fittings', description: "Hardware that improves the function and finish of furniture.", sortOrder: 7, isActive: true, createdAt: '2025-01-17' },
];

export const mockSliders: Slider[] = [
  {
    id: '1',
    title: 'Complete Waterproofing Solutions',
    subtitle: 'Membranes, coatings and repair products for roofs, basements, bathrooms and more',
    image: 'https://res.cloudinary.com/dihev9qxc/image/upload/f_auto,q_auto,c_limit,w_1600/v1769768622/products/vtxc7hf3xaktqadaeydd.jpg',
    link: '/shop',
    buttonText: 'Shop Products',
    sortOrder: 1,
    isActive: true,
    createdAt: '2025-01-17'
  }
];

export const mockNavigationItems: NavigationItem[] = [
  { id: '1', label: 'Home', path: '/', sortOrder: 1, isActive: true, target: '_self', location: 'header' },
  { id: '2', label: 'Shop', path: '/shop', sortOrder: 2, isActive: true, target: '_self', location: 'header' },
  { id: '3', label: 'Services', path: '/services', sortOrder: 3, isActive: true, target: '_self', location: 'header' },
  { id: '4', label: 'About', path: '/about', sortOrder: 4, isActive: true, target: '_self', location: 'header' },
  { id: '5', label: 'Contact', path: '/contact', sortOrder: 5, isActive: true, target: '_self', location: 'header' },
];
