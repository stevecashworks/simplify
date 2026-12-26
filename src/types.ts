export type ThemeId = 'dark' | 'light' | 'slate';

export type ProjectStatus = 'published' | 'draft';

export interface ProjectFeature {
  id: string;
  title: string;
  description: string;
  icon?: string;
}

export interface ProjectGalleryItem {
  id: string;
  url: string;
  videoUrl?: string;
  caption: string;
  alt: string;
  order: number;
}

export interface Project {
  id: string;
  title: string;
  slug: string;
  category: string;
  shortDescription: string;
  overview: string;
  problem: string;
  solution: string;
  features: ProjectFeature[];
  technologies: string[];
  coverImage: string;
  coverVideo?: string;
  coverAlt: string;
  gallery: ProjectGalleryItem[];
  liveDemoUrl: string;
  sourceCodeUrl: string;
  attribution: string;
  disclaimer: string;
  outcome: string;
  engineeringHighlights: string[];
  featured: boolean;
  status: ProjectStatus;
  order: number;
  seoTitle: string;
  seoDescription: string;
  socialImage: string;
  createdAt: string;
  updatedAt: string;
}

export interface Service {
  id: string;
  title: string;
  description: string;
  details: string;
  icon: string;
  ctaLabel: string;
  ctaLink: string;
  published: boolean;
  order: number;
  createdAt: string;
  updatedAt: string;
}

export interface ProcessStep {
  id: string;
  stepNumber: number;
  title: string;
  description: string;
  order: number;
  createdAt: string;
  updatedAt: string;
}

export interface SocialLink {
  id: string;
  platform: string;
  label: string;
  url: string;
}

export interface HomepageContent {
  heroHeadline: string;
  heroSupportingText: string;
  primaryCtaLabel: string;
  primaryCtaLink: string;
  secondaryCtaLabel: string;
  secondaryCtaLink: string;
  heroVisualStyle: 'architecture' | 'grid' | 'minimal';
  workSectionHeading: string;
  workSectionDescription: string;
  servicesSectionHeading: string;
  servicesSectionDescription: string;
  aboutSectionHeading: string;
  processSectionHeading: string;
  processSectionDescription: string;
  contactCtaHeading: string;
  contactCtaDescription: string;
  contactCtaButtonLabel: string;
  updatedAt: string;
}

export interface AboutContent {
  founderName: string;
  roleTitle: string;
  introHeading: string;
  biography: string;
  focusAreas: string[];
  capabilities: string[];
  profileImage: string;
  profileImageAlt: string;
  updatedAt: string;
}

export interface WebsiteSettings {
  brandName: string;
  tagline: string;
  footerDescription: string;
  copyrightName: string;
  contactEmail: string;
  contactLocationNote: string;
  socialLinks: SocialLink[];
  defaultTheme: ThemeId;
  availableThemes: ThemeId[];
  navVisibility: {
    work: boolean;
    services: boolean;
    about: boolean;
    contact: boolean;
  };
  seo: {
    defaultTitle: string;
    defaultDescription: string;
    homepageTitle: string;
    homepageDescription: string;
    ogImage: string;
    twitterHandle: string;
    canonicalBaseUrl: string;
  };
  privacyPolicy: string;
  termsOfService: string;
  updatedAt: string;
}

export type EnquiryStatus = 'unread' | 'read' | 'archived';

export interface ContactEnquiry {
  id: string;
  name: string;
  email: string;
  company: string;
  projectType: string;
  budgetRange: string;
  message: string;
  status: EnquiryStatus;
  createdAt: string;
  updatedAt: string;
}

export interface MediaAsset {
  id: string;
  filename: string;
  originalName: string;
  url: string;
  mimeType: string;
  sizeBytes: number;
  width?: number;
  height?: number;
  alt: string;
  resourceType?: 'image' | 'video';
  publicId?: string;
  duration?: number;
  source: 'uploaded' | 'bundled';
  createdAt: string;
}

export interface AdminUser {
  id: string;
  email: string;
  name: string;
  tokenVersion: number;
  createdAt: string;
  updatedAt: string;
}

export interface AdminOverviewData {
  stats: {
    totalProjects: number;
    publishedProjects: number;
    draftProjects: number;
    totalServices: number;
    totalEnquiries: number;
    unreadEnquiries: number;
    totalMedia: number;
  };
  recentEnquiries: ContactEnquiry[];
  recentProjects: Project[];
}
