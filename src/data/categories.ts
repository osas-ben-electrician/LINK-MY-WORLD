import type { Category } from '../types';

function slugify(label: string): string {
  return label
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

interface RawCategory {
  name: string;
  icon: string;
  color: string;
  bgTint: string;
  featured?: boolean;
  shortLabel?: string;
}

// Every single category is individually numbered, separate, and never merged with another category.
const RAW_CATEGORIES: RawCategory[] = [
  // 1–50: Exact core international categories
  { name: 'Websites', icon: 'globe', color: '#0b5fd6', bgTint: '#e8f2fd', featured: true, shortLabel: 'Websites' },
  { name: 'Mobile Applications', icon: 'smartphone', color: '#0d7ae5', bgTint: '#e7f2ff', featured: true, shortLabel: 'Apps' },
  { name: 'Business Services', icon: 'briefcase', color: '#ea9200', bgTint: '#fff5df', featured: true, shortLabel: 'Business' },
  { name: 'Cleaning Services', icon: 'sparkles', color: '#1665d8', bgTint: '#eaf2ff', featured: true, shortLabel: 'Cleaner' },
  { name: 'Electricians', icon: 'zap', color: '#eab308', bgTint: '#fef9e3', featured: true, shortLabel: 'Electrician' },
  { name: 'Plumbers', icon: 'wrench', color: '#0284c7', bgTint: '#e6f4fb' },
  { name: 'Hospitals', icon: 'hospital', color: '#dc2626', bgTint: '#feecec', featured: true, shortLabel: 'Hospital' },
  { name: 'Dentists', icon: 'smile-plus', color: '#0ea5e9', bgTint: '#e6f6fe', featured: true, shortLabel: 'Dentist' },
  { name: 'Doctors', icon: 'stethoscope', color: '#0f766e', bgTint: '#e6f6f4' },
  { name: 'Pharmacies', icon: 'pill', color: '#109446', bgTint: '#e7f7ed' },
  { name: 'Real Estate', icon: 'home', color: '#f59e0b', bgTint: '#fef5e4', featured: true, shortLabel: 'Real Estate' },
  { name: 'Restaurants', icon: 'utensils', color: '#d99a00', bgTint: '#fef7e1', featured: true, shortLabel: 'Restaurant' },
  { name: 'Hotels', icon: 'bed-double', color: '#1d4ed8', bgTint: '#eaf0ff' },
  { name: 'Education', icon: 'graduation-cap', color: '#0b3d91', bgTint: '#e8eef9', featured: true, shortLabel: 'Education' },
  { name: 'Schools', icon: 'book-open', color: '#2563eb', bgTint: '#eaf1ff' },
  { name: 'Universities', icon: 'landmark', color: '#1e3a8a', bgTint: '#e9ecf7' },
  { name: 'Transportation', icon: 'car', color: '#0b5fd6', bgTint: '#e8f1ff', featured: true, shortLabel: 'Transport' },
  { name: 'Logistics', icon: 'truck', color: '#0369a1', bgTint: '#e6f2f9' },
  { name: 'Shopping', icon: 'shopping-cart', color: '#0b5fd6', bgTint: '#e8f2ff', featured: true, shortLabel: 'Shopping' },
  { name: 'Fashion', icon: 'shirt', color: '#be185d', bgTint: '#fdebf3' },
  { name: 'Beauty Salons', icon: 'scissors', color: '#c026d3', bgTint: '#faeafe' },
  { name: 'Hairdressers', icon: 'sparkles', color: '#9333ea', bgTint: '#f4ebff' },
  { name: 'Construction', icon: 'hard-hat', color: '#d97706', bgTint: '#fef3e2' },
  { name: 'Engineering', icon: 'cpu', color: '#1e40af', bgTint: '#e9eefb' },
  { name: 'Technology', icon: 'laptop', color: '#0284c7', bgTint: '#e6f3fb' },
  { name: 'Software', icon: 'code-2', color: '#2563eb', bgTint: '#ebf1ff' },
  { name: 'Financial Services', icon: 'wallet', color: '#047857', bgTint: '#e6f6f0' },
  { name: 'Banking', icon: 'building-2', color: '#065f46', bgTint: '#e5f3ee' },
  { name: 'Insurance', icon: 'shield-check', color: '#0b5fd6', bgTint: '#e8f1fe' },
  { name: 'Legal Services', icon: 'scale', color: '#334155', bgTint: '#eef1f5' },
  { name: 'Government Services', icon: 'landmark', color: '#1d4ed8', bgTint: '#eaf0ff' },
  { name: 'Agriculture', icon: 'sprout', color: '#15803d', bgTint: '#e8f6ec' },
  { name: 'Automotive', icon: 'car-front', color: '#b91c1c', bgTint: '#fceaea' },
  { name: 'Car Repairs', icon: 'wrench', color: '#475569', bgTint: '#edf0f4' },
  { name: 'Travel Agencies', icon: 'plane', color: '#0b5fd6', bgTint: '#e7f1ff', featured: true, shortLabel: 'Travel' },
  { name: 'Tourism', icon: 'map-pin', color: '#0e7490', bgTint: '#e6f5f9' },
  { name: 'Entertainment', icon: 'clapperboard', color: '#7c3aed', bgTint: '#f2ecfe' },
  { name: 'Music', icon: 'music', color: '#6d28d9', bgTint: '#f0ebfe' },
  { name: 'Sports', icon: 'trophy', color: '#ca8a04', bgTint: '#fdf8e2' },
  { name: 'Fitness', icon: 'dumbbell', color: '#059669', bgTint: '#e6f7f1' },
  { name: 'Media', icon: 'tv', color: '#1e3a8a', bgTint: '#e9eef9' },
  { name: 'News', icon: 'newspaper', color: '#334155', bgTint: '#eef1f5' },
  { name: 'Photography', icon: 'camera', color: '#0f172a', bgTint: '#ebedf2' },
  { name: 'Design', icon: 'palette', color: '#db2777', bgTint: '#fdebf3' },
  { name: 'Marketing', icon: 'megaphone', color: '#ea580c', bgTint: '#fff0e6' },
  { name: 'Advertising', icon: 'presentation', color: '#c2410c', bgTint: '#feeee5' },
  { name: 'Security Services', icon: 'shield', color: '#042454', bgTint: '#e6ebf3' },
  { name: 'Manufacturing', icon: 'factory', color: '#475569', bgTint: '#eef1f5' },
  { name: 'Wholesale', icon: 'boxes', color: '#1d4ed8', bgTint: '#eaf0ff' },
  { name: 'Retail', icon: 'store', color: '#0d9488', bgTint: '#e6f6f4' },

  // 51–120: Additional individual global industries, professions, services & online activities
  { name: 'Accountants', icon: 'calculator', color: '#0f766e', bgTint: '#e6f6f4' },
  { name: 'Air Conditioning Services', icon: 'wind', color: '#0284c7', bgTint: '#e6f4fb' },
  { name: 'Airlines', icon: 'plane-takeoff', color: '#0b5fd6', bgTint: '#e8f1ff' },
  { name: 'Animal Clinics', icon: 'heart-pulse', color: '#15803d', bgTint: '#e8f6ec' },
  { name: 'Architecture', icon: 'ruler', color: '#334155', bgTint: '#eef1f5' },
  { name: 'Art Galleries', icon: 'frame', color: '#7c3aed', bgTint: '#f2ecfe' },
  { name: 'Bakeries', icon: 'croissant', color: '#b45309', bgTint: '#fef2e3' },
  { name: 'Barbers', icon: 'scissors', color: '#1e3a8a', bgTint: '#e9eef9' },
  { name: 'Bookstores', icon: 'book', color: '#92400e', bgTint: '#fcf1e6' },
  { name: 'Cafes', icon: 'coffee', color: '#78350f', bgTint: '#f7eee8' },
  { name: 'Car Rentals', icon: 'key-round', color: '#0369a1', bgTint: '#e6f2f9' },
  { name: 'Carpenters', icon: 'hammer', color: '#a16207', bgTint: '#faf3e1' },
  { name: 'Catering', icon: 'chef-hat', color: '#c2410c', bgTint: '#feefe6' },
  { name: 'Charities', icon: 'heart-handshake', color: '#dc2626', bgTint: '#feecec' },
  { name: 'Childcare', icon: 'baby', color: '#db2777', bgTint: '#fdebf3' },
  { name: 'Clinics', icon: 'stethoscope', color: '#0d9488', bgTint: '#e6f6f4' },
  { name: 'Cloud Services', icon: 'cloud', color: '#0b5fd6', bgTint: '#e8f2ff' },
  { name: 'Coaching', icon: 'compass', color: '#1d4ed8', bgTint: '#eaf0ff' },
  { name: 'Community Organisations', icon: 'users', color: '#059669', bgTint: '#e6f7f1' },
  { name: 'Consulting', icon: 'lightbulb', color: '#ca8a04', bgTint: '#fdf8e2' },
  { name: 'Courier Services', icon: 'package', color: '#ea580c', bgTint: '#fff0e6' },
  { name: 'Cybersecurity', icon: 'lock', color: '#042454', bgTint: '#e6ebf3' },
  { name: 'Data Analytics', icon: 'bar-chart-3', color: '#2563eb', bgTint: '#ebf1ff' },
  { name: 'Delivery Services', icon: 'bike', color: '#16a34a', bgTint: '#e7f7ec' },
  { name: 'Digital Agencies', icon: 'layers', color: '#4f46e5', bgTint: '#ecebff' },
  { name: 'Driving Schools', icon: 'gauge', color: '#0284c7', bgTint: '#e6f4fb' },
  { name: 'E-Commerce', icon: 'shopping-bag', color: '#0b5fd6', bgTint: '#e8f2ff' },
  { name: 'Elder Care', icon: 'heart', color: '#e11d48', bgTint: '#feecef' },
  { name: 'Electronics', icon: 'tv-minimal', color: '#1e40af', bgTint: '#e9eefb' },
  { name: 'Energy', icon: 'battery-charging', color: '#15803d', bgTint: '#e8f6ec' },
  { name: 'Event Planning', icon: 'calendar-check', color: '#9333ea', bgTint: '#f4ebff' },
  { name: 'Florists', icon: 'flower-2', color: '#db2777', bgTint: '#fdebf3' },
  { name: 'Food Stores', icon: 'apple', color: '#16a34a', bgTint: '#e7f7ec' },
  { name: 'Furniture', icon: 'armchair', color: '#b45309', bgTint: '#fef2e3' },
  { name: 'Gardening', icon: 'trees', color: '#15803d', bgTint: '#e8f6ec' },
  { name: 'Groceries', icon: 'shopping-basket', color: '#109446', bgTint: '#e7f7ed' },
  { name: 'Hardware Stores', icon: 'hammer', color: '#475569', bgTint: '#eef1f5' },
  { name: 'Health Clubs', icon: 'activity', color: '#059669', bgTint: '#e6f7f1' },
  { name: 'Home Repairs', icon: 'wrench', color: '#d97706', bgTint: '#fef3e2' },
  { name: 'Human Resources', icon: 'user-check', color: '#1d4ed8', bgTint: '#eaf0ff' },
  { name: 'Import and Export', icon: 'ship', color: '#0369a1', bgTint: '#e6f2f9' },
  { name: 'Interior Design', icon: 'sofa', color: '#9333ea', bgTint: '#f4ebff' },
  { name: 'Internet Providers', icon: 'wifi', color: '#0b5fd6', bgTint: '#e8f2ff' },
  { name: 'Jewellery', icon: 'gem', color: '#ca8a04', bgTint: '#fdf8e2' },
  { name: 'Job Boards', icon: 'file-search', color: '#0f766e', bgTint: '#e6f6f4' },
  { name: 'Laboratories', icon: 'flask-conical', color: '#0284c7', bgTint: '#e6f4fb' },
  { name: 'Language Schools', icon: 'languages', color: '#4f46e5', bgTint: '#ecebff' },
  { name: 'Laundry Services', icon: 'shirt', color: '#0ea5e9', bgTint: '#e6f6fe' },
  { name: 'Libraries', icon: 'library', color: '#1e3a8a', bgTint: '#e9eef9' },
  { name: 'Locksmiths', icon: 'key', color: '#334155', bgTint: '#eef1f5' },
  { name: 'Mechanics', icon: 'cog', color: '#475569', bgTint: '#eef1f5' },
  { name: 'Mental Health', icon: 'brain', color: '#0d9488', bgTint: '#e6f6f4' },
  { name: 'Moving Services', icon: 'truck', color: '#d97706', bgTint: '#fef3e2' },
  { name: 'Museums', icon: 'landmark', color: '#78350f', bgTint: '#f7eee8' },
  { name: 'Non-Profits', icon: 'globe-2', color: '#109446', bgTint: '#e7f7ed' },
  { name: 'Opticians', icon: 'eye', color: '#0284c7', bgTint: '#e6f4fb' },
  { name: 'Painters', icon: 'paintbrush', color: '#e11d48', bgTint: '#feecef' },
  { name: 'Pest Control', icon: 'bug', color: '#65a30d', bgTint: '#eff6e3' },
  { name: 'Pet Shops', icon: 'paw-print', color: '#ea580c', bgTint: '#fff0e6' },
  { name: 'Podcasts', icon: 'mic', color: '#7c3aed', bgTint: '#f2ecfe' },
  { name: 'Printing Services', icon: 'printer', color: '#334155', bgTint: '#eef1f5' },
  { name: 'Publishing', icon: 'book-marked', color: '#1e3a8a', bgTint: '#e9eef9' },
  { name: 'Radio Stations', icon: 'radio', color: '#b91c1c', bgTint: '#fceaea' },
  { name: 'Recruitment', icon: 'users-round', color: '#1d4ed8', bgTint: '#eaf0ff' },
  { name: 'Recycling', icon: 'recycle', color: '#15803d', bgTint: '#e8f6ec' },
  { name: 'Religious Organisations', icon: 'sun', color: '#a16207', bgTint: '#faf3e1' },
  { name: 'Roofing', icon: 'home', color: '#475569', bgTint: '#eef1f5' },
  { name: 'Solar Energy', icon: 'sun-medium', color: '#eab308', bgTint: '#fef9e3' },
  { name: 'Tailors', icon: 'scissors', color: '#be185d', bgTint: '#fdebf3' },
  { name: 'Telecommunications', icon: 'signal', color: '#0b5fd6', bgTint: '#e8f2ff' },
  { name: 'Translation Services', icon: 'languages', color: '#0d9488', bgTint: '#e6f6f4' },
  { name: 'Tutoring', icon: 'pencil', color: '#2563eb', bgTint: '#eaf1ff' },
  { name: 'Video Production', icon: 'video', color: '#dc2626', bgTint: '#feecec' },
  { name: 'Web Hosting', icon: 'server', color: '#042454', bgTint: '#e6ebf3' },
  { name: 'Wedding Services', icon: 'heart', color: '#db2777', bgTint: '#fdebf3' },
];

export const CATEGORIES: Category[] = RAW_CATEGORIES.map((cat, idx) => ({
  number: idx + 1,
  id: slugify(cat.name),
  name: cat.name,
  icon: cat.icon,
  color: cat.color,
  bgTint: cat.bgTint,
  featured: cat.featured,
  shortLabel: cat.shortLabel,
}));

// The exact 13 featured category tiles matching the reference screenshot (plus the "More" card)
const HOME_ORDER = [
  'websites',
  'mobile-applications',
  'business-services',
  'cleaning-services',
  'electricians',
  'hospitals',
  'dentists',
  'real-estate',
  'transportation',
  'shopping',
  'restaurants',
  'education',
  'travel-agencies',
];

export const CATEGORY_BY_ID: Map<string, Category> = new Map(
  CATEGORIES.map((c) => [c.id, c])
);

export const HOME_CATEGORIES: Category[] = HOME_ORDER.map((id) => CATEGORY_BY_ID.get(id)!).filter(Boolean);
