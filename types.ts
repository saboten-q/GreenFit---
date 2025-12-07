
export interface Plant {
  id: string;
  name: string;
  species: string;
  image: string; // URL or base64
  sunlightLevel: 'low' | 'medium' | 'high';
  waterFrequencyDays: number; // e.g., 7 for once a week
  lastWateredDate: string; // ISO string
  nextWateringDate: string; // ISO string
  description: string;
  location: string;
  
  // New fields for calendar
  fertilizerFrequencyWeeks: number; // e.g., 4
  lastFertilizedDate?: string;
  nextFertilizerDate?: string;
  nextRepotDate?: string; // target date for repotting
}

export interface PlantLog {
  id: string;
  plantId: string;
  type: 'water' | 'fertilize' | 'prune' | 'repot' | 'check';
  date: string; // ISO string
  note?: string;
}

export interface UserSettings {
  maxDailyNotifications: number;
  notificationStartTime: string; // "09:00"
  notificationEndTime: string; // "20:00"
}

export interface Recommendation {
  id: string;
  name: string;
  description: string;
  difficulty: string;
  image: string;
  matchReason: string;
}

export interface DiagnosisResult {
  status: 'healthy' | 'warning' | 'danger';
  title: string;
  advice: string;
}

export interface OnboardingAnswers {
  direction: 'north' | 'east' | 'south' | 'west';
  windowSize: 'small' | 'medium' | 'large';
  distanceFromWindow: 'near' | 'medium' | 'far';
  hasObstruction: boolean;
  sunlightScore?: number;
  sunlightLevel?: 'strong' | 'moderate' | 'weak' | 'almost-none';
}

export type Tab = 'home' | 'calendar' | 'plants' | 'check' | 'recommend';

// Leafitから統合した植物データベース型
export interface PlantInfo {
  category: string;
  name: string;
  description: string;
  flowerLanguage: string;
  examples: string[];
  careLevel: 'easy' | 'moderate';
  wateringFrequency: string;
  sunlightLevel: number; // 1-5の推奨日照レベル
  affiliateUrl: string;
  searchKeyword?: string;
}
