import type { DatabaseSchema } from './types.ts';

const NOW = '2026-12-21T08:00:00.000Z';

export const INITIAL_SEED_DATA: DatabaseSchema = {
  adminUsers: [],
  projects: [
    {
      id: 'proj-finora',
      title: 'FINORA — Digital Banking & Financial Management Platform',
      slug: 'finora',
      category: 'Fintech / Financial Technology',
      shortDescription:
        'A modern financial platform concept featuring intuitive banking interfaces, account management, transaction experiences and administrative financial oversight.',
      overview:
        'FINORA is a self-initiated portfolio showcase exploring how digital banking and financial management software can present complex account activity clearly. Built with structured navigation for both everyday account holders and administrative operators, the platform demonstrates organized summaries, transaction review workflows, and card management interfaces using simulated demonstration records.',
      problem:
        'Financial platforms require clear interfaces that make account information, transactions and financial activity easy to understand and manage. Poorly organized financial experiences can make important information difficult to access, creating hesitation when users need to review balances, inspect transactions, or oversee account controls.',
      solution:
        'FINORA demonstrates a modern financial management experience built around structured account dashboards, scannable transaction ledgers, focused card interfaces, and administrative management views. Visual hierarchy prioritizes readability and clear labeling so financial activity remains straightforward to navigate across desktop and mobile screens.',
      features: [
        {
          id: 'finora-f1',
          title: 'Financial Dashboard',
          description:
            'Central overview organizing account balances, recent transaction activity, and period summaries in a scannable layout.',
          icon: 'LayoutDashboard',
        },
        {
          id: 'finora-f2',
          title: 'Account Management',
          description:
            'Structured account views allowing users to inspect individual balances, status labels, and account details.',
          icon: 'Wallet',
        },
        {
          id: 'finora-f3',
          title: 'Transaction History',
          description:
            'Filterable ledger layout with clear date, category, status, and amount columns using aligned tabular numerals.',
          icon: 'ArrowLeftRight',
        },
        {
          id: 'finora-f4',
          title: 'Cards Interface',
          description:
            'Dedicated card management section presenting virtual card views and status controls in a clean visual frame.',
          icon: 'CreditCard',
        },
        {
          id: 'finora-f5',
          title: 'Financial Analytics',
          description:
            'Visual breakdowns illustrating cash flow trends and spending categories built on simulated demonstration data.',
          icon: 'BarChart3',
        },
        {
          id: 'finora-f6',
          title: 'Administrative Oversight',
          description:
            'Separate management console concepts for user review, account records, and role-based access controls.',
          icon: 'ShieldCheck',
        },
      ],
      technologies: ['React', 'JavaScript', 'Tailwind CSS', 'Node.js', 'Express', 'REST API'],
      coverImage: '/src/assets/images/finora_cover_1797869649159.jpg',
      coverAlt: 'FINORA digital banking interface concept showing account overview, virtual card, and transaction ledger',
      gallery: [
        {
          id: 'finora-g1',
          url: '/src/assets/images/finora_cover_1797869649159.jpg',
          caption: 'Account overview concept featuring balance summary, card presentation, and recent transaction rows (conceptual showcase).',
          alt: 'FINORA account overview interface mockup on dark studio surface',
          order: 0,
        },
        {
          id: 'finora-g2',
          url: '/src/assets/images/finora_overview_ui_1797869647486.jpg',
          caption: 'Financial analytics view illustrating spending breakdown and cash flow chart layout using simulated data (conceptual showcase).',
          alt: 'FINORA financial analytics dashboard concept displayed on wide screen',
          order: 1,
        },
      ],
      liveDemoUrl: '',
      sourceCodeUrl: '',
      attribution: 'Self-initiated portfolio showcase by Simplify.dev',
      disclaimer:
        'Portfolio Showcase Notice: FINORA is a software showcase and concept application. It is not a licensed bank or real financial institution, is not connected to live banking infrastructure, and uses simulated demonstration data solely to illustrate interface and workflow capabilities.',
      outcome:
        'Delivers a cohesive visual and functional reference for modern financial web interfaces, demonstrating clear information hierarchy, tabular financial data presentation, and separation between user-facing and administrative experiences.',
      engineeringHighlights: [
        'Structured financial tables with tabular numeral alignment for reliable scanning of monetary values.',
        'Clear separation between customer account workflows and administrative management views.',
        'Modular component architecture allowing dashboard panels and data views to adapt cleanly across screen sizes.',
        'Explicit handling of empty, loading, and simulated data states to keep the interface honest and predictable.',
      ],
      featured: true,
      status: 'published',
      order: 0,
      seoTitle: 'FINORA — Digital Banking Platform Showcase | Simplify.dev',
      seoDescription:
        'Case study for FINORA, a digital banking and financial management platform showcase engineered by Simplify.dev.',
      socialImage: '/src/assets/images/finora_cover_1797869649159.jpg',
      createdAt: NOW,
      updatedAt: NOW,
    },
    {
      id: 'proj-havencraft',
      title: 'HAVENCRAFT — Premium Home Renovation & Remodeling Website',
      slug: 'havencraft',
      category: 'Real Estate / Home Improvement',
      shortDescription:
        'A premium digital presence for a home renovation and remodeling business, designed to showcase services, highlight projects and encourage customer enquiries.',
      overview:
        'HAVENCRAFT is a self-initiated showcase website designed for residential renovation and remodeling firms. It balances architectural photography with clear service communication and accessible contact pathways so prospective homeowners can explore craftsmanship and submit project enquiries effortlessly.',
      problem:
        'Home improvement businesses need a professional online presence that communicates their services, demonstrates the quality of their work and helps potential customers confidently make enquiries. Cluttered or outdated websites undermine trust before a conversation ever begins.',
      solution:
        'HAVENCRAFT provides a polished business website experience with editorial pacing, clear service discovery, image-led project galleries, and streamlined enquiry pathways that work seamlessly on desktop and mobile devices.',
      features: [
        {
          id: 'hc-f1',
          title: 'Editorial Homepage',
          description:
            'Image-led opening presentation structured to communicate craftsmanship, focus areas, and clear next steps.',
          icon: 'Home',
        },
        {
          id: 'hc-f2',
          title: 'Service Discovery',
          description:
            'Clear breakdown of renovation and remodeling offerings written in straightforward, customer-focused language.',
          icon: 'Layers',
        },
        {
          id: 'hc-f3',
          title: 'Project Portfolio Gallery',
          description:
            'Large-format visual grid highlighting residential interiors with consistent aspect ratios and responsive behavior.',
          icon: 'Images',
        },
        {
          id: 'hc-f4',
          title: 'Project Detail Presentation',
          description:
            'Dedicated project views pairing photography with scope summaries and structured design context.',
          icon: 'FileText',
        },
        {
          id: 'hc-f5',
          title: 'Contact & Enquiry Forms',
          description:
            'Accessible enquiry layout with client-side validation designed to capture project scope without friction.',
          icon: 'Mail',
        },
        {
          id: 'hc-f6',
          title: 'Responsive Layouts',
          description:
            'Tailored grids and readable typography across wide desktop displays, tablets, and mobile phones.',
          icon: 'Smartphone',
        },
      ],
      technologies: ['React', 'Vite', 'CSS3', 'Responsive Design', 'Semantic HTML'],
      coverImage: '/src/assets/images/havencraft_cover_1797869647249.jpg',
      coverAlt: 'Modern renovated kitchen with limestone island and warm walnut cabinetry showcased in HAVENCRAFT',
      gallery: [
        {
          id: 'hc-g1',
          url: '/src/assets/images/havencraft_cover_1797869647249.jpg',
          caption: 'Kitchen remodeling showcase presentation highlighting material photography and calm visual balance.',
          alt: 'Bespoke kitchen renovation with limestone island and walnut cabinetry',
          order: 0,
        },
        {
          id: 'hc-g2',
          url: '/src/assets/images/havencraft_interior_detail_1797869649040.jpg',
          caption: 'Open-plan living and dining interior layout formatted for full-width editorial case study viewing.',
          alt: 'Open-plan modern living room and dining room after residential renovation',
          order: 1,
        },
      ],
      liveDemoUrl: '',
      sourceCodeUrl: '',
      attribution: 'Self-initiated portfolio showcase by Simplify.dev',
      disclaimer:
        'Portfolio Showcase Notice: HAVENCRAFT is a demonstration website concept created for Simplify.dev to illustrate business website design and engineering standards for home improvement brands.',
      outcome:
        'Demonstrates how a restraint-first, photography-led web architecture elevates service businesses and guides visitors smoothly from discovery to enquiry.',
      engineeringHighlights: [
        'Performance-minded image framing with explicit aspect ratios to prevent layout shifts during loading.',
        'Accessible semantic markup, descriptive alt text, and keyboard-friendly navigation across all views.',
        'Clean CSS variable theming enabling effortless typography and contrast adjustments.',
      ],
      featured: true,
      status: 'published',
      order: 1,
      seoTitle: 'HAVENCRAFT — Home Renovation Website Showcase | Simplify.dev',
      seoDescription:
        'Case study for HAVENCRAFT, a responsive home renovation and remodeling website showcase by Simplify.dev.',
      socialImage: '/src/assets/images/havencraft_cover_1797869647249.jpg',
      createdAt: NOW,
      updatedAt: NOW,
    },
    {
      id: 'proj-invman',
      title: 'INVMAN — Inventory & Business Operations Management Platform',
      slug: 'invman',
      category: 'Business Management / SaaS',
      shortDescription:
        'A business operations platform designed to help retailers and wholesalers manage inventory, sales, purchasing, customers and business reporting.',
      overview:
        'INVMAN is a self-initiated SaaS portfolio application crafted for retail and wholesale operations. It consolidates product records, stock tracking, purchasing, sales, customer and supplier directories, invoicing, and operational reporting into one cohesive, predictable workspace.',
      problem:
        'Retailers and wholesalers often need to manage disconnected operational activities, including stock records, purchases, sales, customer information and business expenses. Poor visibility across separate tools or spreadsheets makes everyday business management slower and more error-prone.',
      solution:
        'INVMAN brings essential operational workflows together in a single structured platform, organizing inventory levels, transaction records, supplier purchasing, and business summaries inside a clean SaaS interface designed for daily operational use.',
      features: [
        {
          id: 'inv-f1',
          title: 'Operations Dashboard',
          description:
            'Central overview highlighting key inventory counts, recent orders, and operational summaries at a glance.',
          icon: 'LayoutDashboard',
        },
        {
          id: 'inv-f2',
          title: 'Product & Inventory Tracking',
          description:
            'Organized product catalog with SKU identifiers, stock quantity tracking, and clear availability status labels.',
          icon: 'Package',
        },
        {
          id: 'inv-f3',
          title: 'Sales & Purchase Management',
          description:
            'Dedicated workflows for recording sales activity and tracking supplier purchase orders.',
          icon: 'ShoppingCart',
        },
        {
          id: 'inv-f4',
          title: 'Customer & Supplier Records',
          description:
            'Structured directories keeping contact details and transaction context accessible for everyday operations.',
          icon: 'Users',
        },
        {
          id: 'inv-f5',
          title: 'Expenses & Invoicing',
          description:
            'Organized views for monitoring operational costs and generating consistent invoice records.',
          icon: 'Receipt',
        },
        {
          id: 'inv-f6',
          title: 'Reporting & Permissions',
          description:
            'Summary reporting screens paired with staff role and permission management structures.',
          icon: 'Shield',
        },
      ],
      technologies: ['React', 'Node.js', 'Express', 'REST API', 'Tailwind CSS', 'JWT Auth'],
      coverImage: '/src/assets/images/invman_cover_1797869649300.jpg',
      coverAlt: 'INVMAN inventory and business operations SaaS dashboard displayed on tablet and laptop',
      gallery: [
        {
          id: 'inv-g1',
          url: '/src/assets/images/invman_cover_1797869649300.jpg',
          caption: 'Inventory overview concept showcasing SKU table alignment, stock status labels, and order pipeline panel (conceptual showcase).',
          alt: 'INVMAN inventory overview interface mockup on dark desk surface',
          order: 0,
        },
        {
          id: 'inv-g2',
          url: '/src/assets/images/invman_operations_ui_1797869651562.jpg',
          caption: 'Sales and purchasing workspace concept combining supplier directories, recent purchase orders, and monthly bar charts (conceptual showcase).',
          alt: 'INVMAN business operations and sales management view on studio monitor',
          order: 1,
        },
      ],
      liveDemoUrl: '',
      sourceCodeUrl: '',
      attribution: 'Self-initiated portfolio showcase by Simplify.dev',
      disclaimer:
        'Portfolio Showcase Notice: INVMAN is a showcase application illustrating business management and SaaS interface engineering. Displayed operational data is simulated for demonstration purposes.',
      outcome:
        'Demonstrates end-to-end SaaS dashboard craftsmanship—prioritizing compact data readability, structured multi-module navigation, and scalable operational workflows.',
      engineeringHighlights: [
        'Compact, scannable data tables with tabular numerals and clear text-based stock status labels.',
        'Consistent CRUD workflow patterns across products, customers, suppliers, and purchase orders.',
        'Role-oriented interface architecture separating daily operational views from administrative settings.',
      ],
      featured: true,
      status: 'published',
      order: 2,
      seoTitle: 'INVMAN — Inventory & Operations SaaS Showcase | Simplify.dev',
      seoDescription:
        'Case study for INVMAN, an inventory and business operations management platform showcase by Simplify.dev.',
      socialImage: '/src/assets/images/invman_cover_1797869649300.jpg',
      createdAt: NOW,
      updatedAt: NOW,
    },
  ],
  services: [
    {
      id: 'srv-websites',
      title: 'Business Website Development',
      description:
        'Professional websites designed to communicate value, build trust and generate enquiries.',
      details:
        'Responsive marketing sites, service showcases, and company platforms built with clean code, strong visual hierarchy, search-friendly semantic structure, and straightforward content management.',
      icon: 'Globe',
      ctaLabel: 'Discuss a website',
      ctaLink: '/contact?type=Business+Website',
      published: true,
      order: 0,
      createdAt: NOW,
      updatedAt: NOW,
    },
    {
      id: 'srv-webapps',
      title: 'Custom Web Application Development',
      description:
        'Functional, secure and scalable web applications tailored to business workflows.',
      details:
        'Internal tools, customer portals, booking platforms, and workflow-driven web systems engineered around your actual operational requirements with maintainable APIs and structured data models.',
      icon: 'Code2',
      ctaLabel: 'Discuss a web app',
      ctaLink: '/contact?type=Custom+Web+Application',
      published: true,
      order: 1,
      createdAt: NOW,
      updatedAt: NOW,
    },
    {
      id: 'srv-mobile',
      title: 'Mobile App Development',
      description:
        'Cross-platform and native-feeling iOS and Android apps built for everyday usability and reliability.',
      details:
        'From customer-facing consumer apps to companion business tools—designed and engineered with React Native or Flutter, offline-ready patterns, secure API integration, and store-ready release workflows.',
      icon: 'Smartphone',
      ctaLabel: 'Discuss a mobile app',
      ctaLink: '/contact?type=Mobile+App',
      published: true,
      order: 2,
      createdAt: NOW,
      updatedAt: NOW,
    },
    {
      id: 'srv-blockchain',
      title: 'Blockchain & Web3 Development',
      description:
        'Smart contracts, decentralized applications, and wallet integrations engineered with security and clarity.',
      details:
        'On-chain logic and Web3 frontends including Solidity smart contracts, EVM-compatible dApps, token and wallet connection flows, contract interaction interfaces, and hybrid Web2/Web3 backends.',
      icon: 'Blocks',
      ctaLabel: 'Discuss a Web3 project',
      ctaLink: '/contact?type=Blockchain+%2F+Web3',
      published: true,
      order: 3,
      createdAt: NOW,
      updatedAt: NOW,
    },
    {
      id: 'srv-saas',
      title: 'SaaS Product Development',
      description:
        'End-to-end development of software products, dashboards and subscription-based platforms.',
      details:
        'From product structure and interface design through backend APIs, authentication, admin consoles, and deployment—built to give founders and teams a dependable foundation they can grow.',
      icon: 'Layers',
      ctaLabel: 'Discuss a SaaS product',
      ctaLink: '/contact?type=SaaS+Platform',
      published: true,
      order: 4,
      createdAt: NOW,
      updatedAt: NOW,
    },
    {
      id: 'srv-automation',
      title: 'Business Workflow Automation',
      description:
        'Digital tools and automation that reduce repetitive work and improve operational efficiency.',
      details:
        'Practical integrations, structured enquiry pipelines, reporting dashboards, and tailored digital tools that replace fragmented manual steps with reliable, repeatable workflows.',
      icon: 'Workflow',
      ctaLabel: 'Explore automation',
      ctaLink: '/contact?type=Workflow+Automation',
      published: true,
      order: 5,
      createdAt: NOW,
      updatedAt: NOW,
    },
  ],
  processSteps: [
    {
      id: 'proc-1',
      stepNumber: 1,
      title: 'Discovery',
      description: 'Understand the business, its goals, audience and concrete requirements.',
      order: 0,
      createdAt: NOW,
      updatedAt: NOW,
    },
    {
      id: 'proc-2',
      stepNumber: 2,
      title: 'Planning',
      description: 'Define the solution scope, architecture, data structure and development direction.',
      order: 1,
      createdAt: NOW,
      updatedAt: NOW,
    },
    {
      id: 'proc-3',
      stepNumber: 3,
      title: 'Design',
      description: 'Develop an intuitive, accessible and visually refined interface experience.',
      order: 2,
      createdAt: NOW,
      updatedAt: NOW,
    },
    {
      id: 'proc-4',
      stepNumber: 4,
      title: 'Engineering',
      description: 'Build, integrate and test the product carefully across frontend and backend.',
      order: 3,
      createdAt: NOW,
      updatedAt: NOW,
    },
    {
      id: 'proc-5',
      stepNumber: 5,
      title: 'Delivery',
      description: 'Deploy the completed solution and hand over clear, maintainable documentation.',
      order: 4,
      createdAt: NOW,
      updatedAt: NOW,
    },
  ],
  homepage: {
    heroHeadline: 'We engineer digital products that move businesses forward.',
    heroSupportingText:
      'From business websites and custom web platforms to mobile apps, SaaS products, and blockchain solutions, we turn complex ideas into dependable software.',
    primaryCtaLabel: 'Explore Our Work',
    primaryCtaLink: '/work',
    secondaryCtaLabel: 'Start a Project',
    secondaryCtaLink: '/contact',
    heroVisualStyle: 'architecture',
    workSectionHeading: 'Selected work',
    workSectionDescription:
      'Self-initiated showcase applications demonstrating interface craft, structured engineering, and practical business workflows across web products.',
    servicesSectionHeading: 'Capabilities',
    servicesSectionDescription:
      'Full-spectrum software engineering across web, mobile apps, SaaS platforms, and blockchain systems designed to operate reliably.',
    aboutSectionHeading: 'About the studio',
    processSectionHeading: 'How we work',
    processSectionDescription:
      'A clear, structured workflow from initial discovery to tested deployment.',
    contactCtaHeading: "Have an idea worth building? Let's make it work.",
    contactCtaDescription:
      'Share a brief outline of your website, web platform, mobile app, or blockchain product and let us plan the right path forward.',
    contactCtaButtonLabel: 'Start a Project',
    updatedAt: NOW,
  },
  about: {
    founderName: 'Stephen Chigbu',
    roleTitle: 'Founder & Software Developer',
    introHeading: 'Independent software studio led by Stephen Chigbu.',
    biography:
      'Simplify.dev is an independent software development studio founded by Stephen Chigbu. The studio focuses on turning business requirements into clear, dependable digital products—spanning business websites, custom web applications, mobile apps for iOS and Android, SaaS platforms, and blockchain/Web3 solutions.\n\nEvery engagement starts with understanding how a business actually works. Rather than chasing unnecessary complexity, Simplify.dev emphasizes maintainable architecture, thoughtful user interfaces, honest communication, and continuous improvement across every build.',
    focusAreas: [
      'Full-stack web and SaaS engineering',
      'Mobile app development (iOS & Android)',
      'Blockchain, smart contracts & Web3 integrations',
      'Product-focused interface design',
      'Translating business workflows into software',
      'Maintainable API and database architecture',
    ],
    capabilities: [
      'React & TypeScript',
      'React Native & Flutter',
      'iOS & Android Apps',
      'Solidity & Smart Contracts',
      'Web3 & Wallet Integration',
      'Node.js & Express',
      'REST API Design',
      'Responsive CSS & Tailwind',
      'Database Modeling',
      'Admin Dashboards & CMS',
      'Workflow Automation',
    ],
    profileImage: '',
    profileImageAlt: '',
    updatedAt: NOW,
  },
  settings: {
    brandName: 'Simplify.dev',
    tagline: 'Software engineered to move businesses forward.',
    footerDescription:
      'Independent software development studio founded by Stephen Chigbu. Building web platforms, mobile apps, SaaS products, and blockchain solutions.',
    copyrightName: 'Simplify.dev',
    contactEmail: '',
    contactLocationNote: 'Working remotely with businesses worldwide.',
    socialLinks: [],
    defaultTheme: 'dark',
    availableThemes: ['dark', 'light', 'slate'],
    navVisibility: {
      work: true,
      services: true,
      about: true,
      contact: true,
    },
    seo: {
      defaultTitle: 'Simplify.dev — Software Engineered to Move Businesses Forward',
      defaultDescription:
        'Simplify.dev is an independent software studio founded by Stephen Chigbu, building web platforms, mobile apps, SaaS products, and blockchain solutions.',
      homepageTitle: 'Simplify.dev — Software Development Studio',
      homepageDescription:
        'We design and engineer business websites, custom web applications, mobile apps, SaaS platforms, and blockchain/Web3 solutions.',
      ogImage: '/src/assets/images/finora_cover_1797869649159.jpg',
      twitterHandle: '',
      canonicalBaseUrl: '',
    },
    privacyPolicy:
      'Information submitted through the Simplify.dev contact form is stored solely so Stephen Chigbu can review and respond to your project enquiry. No visitor information is sold, rented, or shared with third-party advertising networks.\n\nIf you would like to request removal of a previously submitted enquiry, please reach out through the studio contact details once configured by the site owner.',
    termsOfService:
      'All portfolio case studies published on Simplify.dev are provided for informational and demonstration purposes. Unless explicitly credited otherwise, featured software applications such as FINORA, HAVENCRAFT, and INVMAN are self-initiated showcase builds illustrating design and engineering standards and may display simulated data.\n\nProject engagements, deliverables, timelines, and intellectual property ownership are governed by individual written agreements executed between Simplify.dev and each client.',
    updatedAt: NOW,
  },
  enquiries: [],
  media: [
    {
      id: 'media-finora-cover',
      filename: 'finora_cover_1797869649159.jpg',
      originalName: 'finora-cover.jpg',
      url: '/src/assets/images/finora_cover_1797869649159.jpg',
      mimeType: 'image/jpeg',
      sizeBytes: 0,
      alt: 'FINORA digital banking interface concept cover',
      source: 'bundled',
      createdAt: NOW,
    },
    {
      id: 'media-finora-overview',
      filename: 'finora_overview_ui_1797869647486.jpg',
      originalName: 'finora-analytics-ui.jpg',
      url: '/src/assets/images/finora_overview_ui_1797869647486.jpg',
      mimeType: 'image/jpeg',
      sizeBytes: 0,
      alt: 'FINORA financial analytics dashboard showcase',
      source: 'bundled',
      createdAt: NOW,
    },
    {
      id: 'media-havencraft-cover',
      filename: 'havencraft_cover_1797869647249.jpg',
      originalName: 'havencraft-kitchen-cover.jpg',
      url: '/src/assets/images/havencraft_cover_1797869647249.jpg',
      mimeType: 'image/jpeg',
      sizeBytes: 0,
      alt: 'HAVENCRAFT renovated kitchen showcase',
      source: 'bundled',
      createdAt: NOW,
    },
    {
      id: 'media-havencraft-interior',
      filename: 'havencraft_interior_detail_1797869649040.jpg',
      originalName: 'havencraft-interior-detail.jpg',
      url: '/src/assets/images/havencraft_interior_detail_1797869649040.jpg',
      mimeType: 'image/jpeg',
      sizeBytes: 0,
      alt: 'HAVENCRAFT open-plan living and dining renovation',
      source: 'bundled',
      createdAt: NOW,
    },
    {
      id: 'media-invman-cover',
      filename: 'invman_cover_1797869649300.jpg',
      originalName: 'invman-operations-cover.jpg',
      url: '/src/assets/images/invman_cover_1797869649300.jpg',
      mimeType: 'image/jpeg',
      sizeBytes: 0,
      alt: 'INVMAN inventory overview SaaS dashboard cover',
      source: 'bundled',
      createdAt: NOW,
    },
    {
      id: 'media-invman-ops',
      filename: 'invman_operations_ui_1797869651562.jpg',
      originalName: 'invman-sales-purchasing-ui.jpg',
      url: '/src/assets/images/invman_operations_ui_1797869651562.jpg',
      mimeType: 'image/jpeg',
      sizeBytes: 0,
      alt: 'INVMAN sales and purchasing workspace showcase',
      source: 'bundled',
      createdAt: NOW,
    },
  ],
};
