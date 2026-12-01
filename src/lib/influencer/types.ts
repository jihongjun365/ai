// Influencer types and data structures

export interface Influencer {
  id: string;
  name: string;
  avatar: string;
  platform: 'tiktok' | 'instagram' | 'youtube' | 'xiaohongshu';
  followers: number;
  avgViews: number;
  engagementRate: number; // percentage
  categories: string[];
  location: string;
  languages: string[];
  audienceAge: { range: string; percentage: number }[];
  audienceGender: { male: number; female: number };
  avgPrice: number; // USD per video/post
  rating: number; // 1-5
  verified: boolean;
  recentVideos: { title: string; views: number; likes: number; comments: number }[];
  tags: string[];
  contactInfo?: { email?: string; whatsapp?: string };
  status: 'active' | 'pending' | 'inactive';
  totalCampaigns: number;
  avgDelivery: number; // days
  responseRate: number; // percentage
}

export interface CampaignMatch {
  id: string;
  influencerId: string;
  influencer: Influencer;
  matchScore: number; // 0-100
  reasons: string[];
  estimatedROI: number;
  estimatedReach: number;
  riskLevel: 'low' | 'medium' | 'high';
}

export interface ProductForMatch {
  name: string;
  category: string;
  priceRange: string;
  targetAudience: string;
  description: string;
  images: string[];
}

export interface CampaignRequest {
  id: string;
  productId: string;
  product: ProductForMatch;
  budget: number;
  platform: string;
  targetFollowersMin: number;
  targetFollowersMax: number;
  deadline: string;
  requirements: string;
  status: 'draft' | 'active' | 'matching' | 'completed';
  matchedInfluencers: CampaignMatch[];
}

// Mock influencer database
export const MOCK_INFLUENCERS: Influencer[] = [
  {
    id: 'inf-001',
    name: 'Lily Chen',
    avatar: '/avatars/lily.jpg',
    platform: 'tiktok',
    followers: 45200,
    avgViews: 120000,
    engagementRate: 8.5,
    categories: ['beauty', 'skincare', 'lifestyle'],
    location: 'Los Angeles',
    languages: ['English', 'Chinese'],
    audienceAge: [
      { range: '18-24', percentage: 45 },
      { range: '25-34', percentage: 35 },
      { range: '35+', percentage: 20 },
    ],
    audienceGender: { male: 15, female: 85 },
    avgPrice: 800,
    rating: 4.8,
    verified: true,
    recentVideos: [
      { title: 'My Morning Skincare Routine', views: 250000, likes: 18000, comments: 1200 },
      { title: 'Budget Beauty Finds Under $20', views: 180000, likes: 12000, comments: 800 },
      { title: 'K-Beauty vs J-Beauty Comparison', views: 150000, likes: 10000, comments: 600 },
    ],
    tags: ['skincare', 'beauty', 'budget-friendly', 'asian-beauty'],
    status: 'active',
    totalCampaigns: 23,
    avgDelivery: 3,
    responseRate: 95,
  },
  {
    id: 'inf-002',
    name: 'TechMike',
    avatar: '/avatars/mike.jpg',
    platform: 'youtube',
    followers: 38500,
    avgViews: 85000,
    engagementRate: 6.2,
    categories: ['electronics', 'gadgets', 'tech'],
    location: 'San Francisco',
    languages: ['English'],
    audienceAge: [
      { range: '18-24', percentage: 30 },
      { range: '25-34', percentage: 45 },
      { range: '35+', percentage: 25 },
    ],
    audienceGender: { male: 70, female: 30 },
    avgPrice: 1200,
    rating: 4.6,
    verified: true,
    recentVideos: [
      { title: 'Best Budget Earbuds 2024', views: 120000, likes: 8000, comments: 500 },
      { title: 'Smart Home Gadgets Under $50', views: 95000, likes: 6000, comments: 400 },
      { title: 'Amazon vs AliExpress Tech', views: 110000, likes: 7000, comments: 600 },
    ],
    tags: ['tech', 'gadgets', 'review', 'budget', 'amazon-finds'],
    status: 'active',
    totalCampaigns: 18,
    avgDelivery: 5,
    responseRate: 88,
  },
  {
    id: 'inf-003',
    name: '居家好物分享',
    avatar: '/avatars/juju.jpg',
    platform: 'xiaohongshu',
    followers: 28000,
    avgViews: 45000,
    engagementRate: 12.3,
    categories: ['home', 'kitchen', 'organization'],
    location: 'Shanghai',
    languages: ['Chinese', 'English'],
    audienceAge: [
      { range: '18-24', percentage: 25 },
      { range: '25-34', percentage: 50 },
      { range: '35+', percentage: 25 },
    ],
    audienceGender: { male: 20, female: 80 },
    avgPrice: 500,
    rating: 4.9,
    verified: true,
    recentVideos: [
      { title: '小户型收纳神器推荐', views: 80000, likes: 12000, comments: 2000 },
      { title: '厨房好物合集｜提升幸福感', views: 65000, likes: 9000, comments: 1500 },
      { title: '租房改造｜500元大变身', views: 95000, likes: 15000, comments: 3000 },
    ],
    tags: ['home', 'organization', 'kitchen', 'rental', 'aesthetic'],
    status: 'active',
    totalCampaigns: 35,
    avgDelivery: 2,
    responseRate: 98,
  },
  {
    id: 'inf-004',
    name: 'FitnessWithSarah',
    avatar: '/avatars/sarah.jpg',
    platform: 'instagram',
    followers: 52000,
    avgViews: 30000,
    engagementRate: 7.8,
    categories: ['fitness', 'health', 'sportswear'],
    location: 'Miami',
    languages: ['English', 'Spanish'],
    audienceAge: [
      { range: '18-24', percentage: 35 },
      { range: '25-34', percentage: 40 },
      { range: '35+', percentage: 25 },
    ],
    audienceGender: { male: 25, female: 75 },
    avgPrice: 1000,
    rating: 4.7,
    verified: true,
    recentVideos: [
      { title: 'Home Workout No Equipment', views: 45000, likes: 5000, comments: 300 },
      { title: 'Best Yoga Mats 2024', views: 38000, likes: 4200, comments: 250 },
      { title: 'My Fitness Supplements', views: 52000, likes: 6000, comments: 400 },
    ],
    tags: ['fitness', 'yoga', 'health', 'workout', 'supplements'],
    status: 'active',
    totalCampaigns: 28,
    avgDelivery: 4,
    responseRate: 92,
  },
  {
    id: 'inf-005',
    name: 'PetLifeDaily',
    avatar: '/avatars/petlife.jpg',
    platform: 'tiktok',
    followers: 67000,
    avgViews: 200000,
    engagementRate: 9.1,
    categories: ['pets', 'animals', 'pet-products'],
    location: 'Austin',
    languages: ['English'],
    audienceAge: [
      { range: '18-24', percentage: 40 },
      { range: '25-34', percentage: 35 },
      { range: '35+', percentage: 25 },
    ],
    audienceGender: { male: 30, female: 70 },
    avgPrice: 1500,
    rating: 4.9,
    verified: true,
    recentVideos: [
      { title: 'My Dog\'s Favorite Toys', views: 350000, likes: 28000, comments: 2000 },
      { title: 'Cat Products You Need', views: 280000, likes: 22000, comments: 1800 },
      { title: 'Pet Grooming Hacks', views: 220000, likes: 18000, comments: 1500 },
    ],
    tags: ['pets', 'dogs', 'cats', 'pet-care', 'viral'],
    status: 'active',
    totalCampaigns: 15,
    avgDelivery: 3,
    responseRate: 90,
  },
  {
    id: 'inf-006',
    name: 'FashionByMia',
    avatar: '/avatars/mia.jpg',
    platform: 'instagram',
    followers: 41000,
    avgViews: 25000,
    engagementRate: 6.8,
    categories: ['fashion', 'accessories', 'lifestyle'],
    location: 'New York',
    languages: ['English', 'French'],
    audienceAge: [
      { range: '18-24', percentage: 50 },
      { range: '25-34', percentage: 35 },
      { range: '35+', percentage: 15 },
    ],
    audienceGender: { male: 10, female: 90 },
    avgPrice: 900,
    rating: 4.5,
    verified: false,
    recentVideos: [
      { title: 'Summer Outfit Ideas', views: 35000, likes: 4000, comments: 200 },
      { title: 'Affordable Jewelry Finds', views: 28000, likes: 3200, comments: 180 },
      { title: 'Capsule Wardrobe Guide', views: 32000, likes: 3800, comments: 250 },
    ],
    tags: ['fashion', 'accessories', 'affordable', 'style', 'ootd'],
    status: 'active',
    totalCampaigns: 12,
    avgDelivery: 4,
    responseRate: 85,
  },
];
