import { z } from 'zod';

export function isSafeUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith('/')) {
    return !trimmed.startsWith('//');
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' || parsed.protocol === 'mailto:';
  } catch {
    return false;
  }
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

const safeUrlSchema = z
  .string()
  .trim()
  .max(1000)
  .refine(isSafeUrl, { message: 'URL must start with https://, http://, mailto:, or a relative path /' });

const themeSchema = z.enum(['dark', 'light', 'slate']);

export const featureSchema = z.object({
  id: z.string().min(1).max(80),
  title: z.string().trim().min(1).max(120),
  description: z.string().trim().max(400),
  icon: z.string().trim().max(60).optional(),
});

export const galleryItemSchema = z.object({
  id: z.string().min(1).max(80),
  url: safeUrlSchema.refine((v) => v.length > 0, { message: 'Image URL is required' }),
  videoUrl: safeUrlSchema.optional().default(''),
  caption: z.string().trim().max(300),
  alt: z.string().trim().max(200),
  order: z.number().int().min(0).max(500),
});

export const projectInputSchema = z.object({
  title: z.string().trim().min(2, 'Project title is required').max(180),
  slug: z
    .string()
    .trim()
    .max(100)
    .optional()
    .transform((v) => (v ? slugify(v) : '')),
  category: z.string().trim().min(2, 'Category is required').max(100),
  shortDescription: z.string().trim().min(4, 'Short description is required').max(350),
  overview: z.string().trim().max(4000).default(''),
  problem: z.string().trim().max(4000).default(''),
  solution: z.string().trim().max(4000).default(''),
  features: z.array(featureSchema).max(24).default([]),
  technologies: z.array(z.string().trim().min(1).max(60)).max(30).default([]),
  coverImage: safeUrlSchema.default(''),
  coverVideo: safeUrlSchema.optional().default(''),
  coverAlt: z.string().trim().max(200).default(''),
  gallery: z.array(galleryItemSchema).max(20).default([]),
  liveDemoUrl: safeUrlSchema.default(''),
  sourceCodeUrl: safeUrlSchema.default(''),
  attribution: z.string().trim().max(200).default(''),
  disclaimer: z.string().trim().max(600).default(''),
  outcome: z.string().trim().max(3000).default(''),
  engineeringHighlights: z.array(z.string().trim().min(1).max(400)).max(20).default([]),
  featured: z.boolean().default(false),
  status: z.enum(['published', 'draft']).default('draft'),
  order: z.number().int().min(0).max(1000).optional(),
  seoTitle: z.string().trim().max(160).default(''),
  seoDescription: z.string().trim().max(320).default(''),
  socialImage: safeUrlSchema.default(''),
});

export const projectUpdateSchema = projectInputSchema.partial();

export const reorderSchema = z.object({
  orderedIds: z.array(z.string().min(1).max(100)).min(1).max(500),
});

export const serviceInputSchema = z.object({
  title: z.string().trim().min(2, 'Service title is required').max(120),
  description: z.string().trim().min(4, 'Description is required').max(400),
  details: z.string().trim().max(2000).default(''),
  icon: z.string().trim().max(60).default('Code2'),
  ctaLabel: z.string().trim().max(60).default('Discuss project'),
  ctaLink: safeUrlSchema.default('/contact'),
  published: z.boolean().default(true),
  order: z.number().int().min(0).max(1000).optional(),
});

export const serviceUpdateSchema = serviceInputSchema.partial();

export const processInputSchema = z.object({
  title: z.string().trim().min(2, 'Step title is required').max(100),
  description: z.string().trim().min(4, 'Description is required').max(400),
  stepNumber: z.number().int().min(1).max(50).optional(),
  order: z.number().int().min(0).max(1000).optional(),
});

export const processUpdateSchema = processInputSchema.partial();

export const homepageUpdateSchema = z.object({
  heroHeadline: z.string().trim().min(4).max(200),
  heroSupportingText: z.string().trim().min(4).max(500),
  primaryCtaLabel: z.string().trim().min(1).max(60),
  primaryCtaLink: safeUrlSchema,
  secondaryCtaLabel: z.string().trim().min(1).max(60),
  secondaryCtaLink: safeUrlSchema,
  heroVisualStyle: z.enum(['architecture', 'grid', 'minimal']),
  workSectionHeading: z.string().trim().min(1).max(120),
  workSectionDescription: z.string().trim().max(400),
  servicesSectionHeading: z.string().trim().min(1).max(120),
  servicesSectionDescription: z.string().trim().max(400),
  aboutSectionHeading: z.string().trim().min(1).max(120),
  processSectionHeading: z.string().trim().min(1).max(120),
  processSectionDescription: z.string().trim().max(400),
  contactCtaHeading: z.string().trim().min(1).max(200),
  contactCtaDescription: z.string().trim().max(400),
  contactCtaButtonLabel: z.string().trim().min(1).max(60),
});

export const aboutUpdateSchema = z.object({
  founderName: z.string().trim().min(2).max(120),
  roleTitle: z.string().trim().max(120),
  introHeading: z.string().trim().min(2).max(200),
  biography: z.string().trim().min(4).max(5000),
  focusAreas: z.array(z.string().trim().min(1).max(160)).max(20),
  capabilities: z.array(z.string().trim().min(1).max(80)).max(30),
  profileImage: safeUrlSchema,
  profileImageAlt: z.string().trim().max(200),
});

export const socialLinkSchema = z.object({
  id: z.string().min(1).max(80),
  platform: z.string().trim().min(1).max(60),
  label: z.string().trim().min(1).max(80),
  url: safeUrlSchema.refine((v) => v.length > 0, { message: 'Social link URL is required' }),
});

export const settingsUpdateSchema = z.object({
  brandName: z.string().trim().min(1).max(80),
  tagline: z.string().trim().max(200),
  footerDescription: z.string().trim().max(500),
  copyrightName: z.string().trim().min(1).max(100),
  contactEmail: z
    .string()
    .trim()
    .max(160)
    .refine((v) => v === '' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), {
      message: 'Please enter a valid email address or leave empty',
    }),
  contactLocationNote: z.string().trim().max(200),
  socialLinks: z.array(socialLinkSchema).max(12),
  defaultTheme: themeSchema,
  availableThemes: z.array(themeSchema).min(1).max(3),
  navVisibility: z.object({
    work: z.boolean(),
    services: z.boolean(),
    about: z.boolean(),
    contact: z.boolean(),
  }),
  seo: z.object({
    defaultTitle: z.string().trim().min(1).max(160),
    defaultDescription: z.string().trim().max(320),
    homepageTitle: z.string().trim().max(160),
    homepageDescription: z.string().trim().max(320),
    ogImage: safeUrlSchema,
    twitterHandle: z.string().trim().max(60),
    canonicalBaseUrl: safeUrlSchema,
  }),
  privacyPolicy: z.string().trim().max(10000),
  termsOfService: z.string().trim().max(10000),
});

export const enquiryInputSchema = z.object({
  name: z.string().trim().min(2, 'Please enter your name').max(120),
  email: z.string().trim().email('Please enter a valid email address').max(160),
  company: z.string().trim().max(140).optional().default(''),
  projectType: z.string().trim().min(2, 'Please choose a project type').max(100),
  budgetRange: z.string().trim().max(100).optional().default(''),
  message: z.string().trim().min(10, 'Please share a brief description of your project (at least 10 characters)').max(4000),
  website: z.string().max(200).optional().default(''), // honeypot field
});

export const enquiryUpdateSchema = z.object({
  status: z.enum(['unread', 'read', 'archived']),
});

export const setupAdminSchema = z.object({
  name: z.string().trim().min(2, 'Name is required').max(100),
  email: z.string().trim().email('Valid email is required').max(160),
  password: z.string().min(8, 'Password must be at least 8 characters').max(128),
});

export const loginSchema = z.object({
  email: z.string().trim().email('Valid email is required').max(160),
  password: z.string().min(1, 'Password is required').max(128),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required').max(128),
  newPassword: z.string().min(8, 'New password must be at least 8 characters').max(128),
});

const ALLOWED_IMAGE_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const ALLOWED_VIDEO_MIMES = new Set(['video/mp4', 'video/webm', 'video/quicktime']);
const MAX_IMAGE_BYTES = 10 * 1024 * 1024; // 10 MB
const MAX_VIDEO_BYTES = 50 * 1024 * 1024; // 50 MB
const SAFE_CLOUDINARY_PUBLIC_ID_RE = /^[a-zA-Z0-9/_-]{1,200}$/;

function isAllowedCloudinaryUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    return host === 'res.cloudinary.com' || host.endsWith('.cloudinary.com');
  } catch {
    return false;
  }
}

export const mediaSignSchema = z.object({
  resourceType: z.enum(['image', 'video']),
});

export const mediaRegisterSchema = z
  .object({
    url: z
      .string()
      .trim()
      .min(1, 'Media URL is required')
      .max(1000)
      .refine(isAllowedCloudinaryUrl, {
        message: 'Media URL must be a valid HTTPS Cloudinary link.',
      }),
    publicId: z
      .string()
      .trim()
      .min(1, 'Cloudinary publicId is required')
      .max(200)
      .regex(SAFE_CLOUDINARY_PUBLIC_ID_RE, 'Invalid Cloudinary publicId.'),
    resourceType: z.enum(['image', 'video']),
    filename: z.string().trim().min(1).max(160),
    originalName: z.string().trim().min(1).max(120),
    mimeType: z.string().trim().min(3).max(80),
    sizeBytes: z.number().int().min(1).max(MAX_VIDEO_BYTES),
    width: z.number().int().min(0).max(20000).optional(),
    height: z.number().int().min(0).max(20000).optional(),
    duration: z.number().min(0).max(3600).optional(),
    alt: z.string().trim().max(200).default(''),
  })
  .superRefine((data, ctx) => {
    if (data.resourceType === 'image') {
      if (!ALLOWED_IMAGE_MIMES.has(data.mimeType)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Only JPEG, PNG, and WebP images are supported.',
          path: ['mimeType'],
        });
      }
      if (data.sizeBytes > MAX_IMAGE_BYTES) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Image size must be 10 MB or less.',
          path: ['sizeBytes'],
        });
      }
    } else {
      if (!ALLOWED_VIDEO_MIMES.has(data.mimeType)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Only MP4, WebM, and MOV videos are supported.',
          path: ['mimeType'],
        });
      }
      if (data.sizeBytes > MAX_VIDEO_BYTES) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Video size must be 50 MB or less.',
          path: ['sizeBytes'],
        });
      }
    }
  });

