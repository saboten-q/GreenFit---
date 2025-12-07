
import { DiagnosisResult, Plant, Recommendation, OnboardingAnswers } from '../types';

// Utility to simulate network delay
const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

const MOCK_PLANTS_DB: Partial<Plant>[] = [
  {
    species: 'モンステラ',
    description: '大きな切れ込みのある葉が特徴。丈夫で育てやすい人気の観葉植物。',
    sunlightLevel: 'medium',
    waterFrequencyDays: 7,
    fertilizerFrequencyWeeks: 4,
  },
  {
    species: 'サンスベリア',
    description: '空気清浄効果が高いと言われる多肉植物。乾燥に極めて強い。',
    sunlightLevel: 'low',
    waterFrequencyDays: 14,
    fertilizerFrequencyWeeks: 8,
  },
  {
    species: 'ガジュマル',
    description: '「多幸の木」と呼ばれる、太い幹が特徴の植物。日光を好みます。',
    sunlightLevel: 'high',
    waterFrequencyDays: 5,
    fertilizerFrequencyWeeks: 4,
  },
  {
    species: 'ポトス',
    description: '初心者でも失敗しにくい定番の植物。ハンギングにもおすすめ。',
    sunlightLevel: 'low',
    waterFrequencyDays: 6,
    fertilizerFrequencyWeeks: 4,
  }
];

export const identifyPlantAI = async (imageFile: File): Promise<Partial<Plant>> => {
  await delay(2000); // Simulate API call
  // Return random plant from DB
  const random = MOCK_PLANTS_DB[Math.floor(Math.random() * MOCK_PLANTS_DB.length)];
  return { ...random };
};

export const diagnosePlantAI = async (imageFile: File, symptoms: string[]): Promise<DiagnosisResult> => {
    await delay(2500);
    
    // Simple logic based on symptoms
    if (symptoms.includes('withered') || symptoms.includes('bugs')) {
        return {
            status: 'danger',
            title: '早めの対処が必要です',
            advice: '害虫または深刻な水不足の可能性があります。まずは葉の裏や茎をよく観察し、虫がいれば取り除きましょう。土が乾ききっている場合はたっぷりと水を与えてください。'
        };
    } else if (symptoms.includes('leaves_yellow') || symptoms.includes('drooping')) {
        return {
            status: 'warning',
            title: '環境を見直しましょう',
            advice: '日照不足または根腐れの初期症状かもしれません。直射日光を避けた明るい場所に移動し、土の表面が乾くまで水やりを控えて様子を見てください。'
        };
    } else {
        return {
            status: 'healthy',
            title: '概ね元気です',
            advice: '写真からは深刻な症状は見られません。現在の管理を続けつつ、新しい芽が出てこないか観察してみてください。'
        };
    }
};

export const getRecommendationsAI = async (prefs: OnboardingAnswers): Promise<Recommendation[]> => {
    await delay(1500);

    // Mock logic based on sunlight level
    const allRecommendations: Recommendation[] = [
        {
            id: '1',
            name: 'サンスベリア',
            description: '乾燥に強く、忙しい人でも枯らしにくい最強の植物。',
            difficulty: '★☆☆☆☆',
            image: 'https://images.unsplash.com/photo-1620127366355-944d7159080c?auto=format&fit=crop&q=80&w=600',
            matchReason: '低光量でも育つため'
        },
        {
            id: '2',
            name: 'モンステラ',
            description: 'エキゾチックな見た目で、部屋の雰囲気を一気におしゃれに。',
            difficulty: '★★☆☆☆',
            image: 'https://images.unsplash.com/photo-1614594975525-e45190c55d0b?auto=format&fit=crop&q=80&w=600',
            matchReason: '明るい日陰を好むため'
        },
        {
            id: '3',
            name: 'エバーフレッシュ',
            description: '夜になると葉を閉じるユニークな植物。柔らかな印象が人気。',
            difficulty: '★★★☆☆',
            image: 'https://images.unsplash.com/photo-1600762141505-c9f28c2c10b4?auto=format&fit=crop&q=80&w=600',
            matchReason: '日当たりの良い場所を好むため'
        },
        {
            id: '4',
            name: 'ポトス',
            description: '暗めの場所でも育つ、丈夫で増やしやすいツル性植物。',
            difficulty: '★☆☆☆☆',
            image: 'https://images.unsplash.com/photo-1596723046702-c98cb72c4786?auto=format&fit=crop&q=80&w=600',
            matchReason: '日陰でも元気に育つため'
        },
        {
            id: '5',
            name: 'ガジュマル',
            description: '「多幸の木」と呼ばれる、太い幹が特徴の植物。日光を好みます。',
            difficulty: '★☆☆☆☆',
            image: 'https://images.unsplash.com/photo-1509937528035-ad76254b0356?auto=format&fit=crop&q=80&w=600',
            matchReason: '日光が大好きなため'
        },
        {
            id: '6',
            name: '多肉植物',
            description: 'ぷっくりした姿が可愛い。乾燥に強く手間いらず。',
            difficulty: '★☆☆☆☆',
            image: 'https://images.unsplash.com/photo-1459156212016-c812468e2115?auto=format&fit=crop&q=80&w=600',
            matchReason: '強い日光を好むため'
        }
    ];

    // Filter based on sunlight level
    const level = prefs.sunlightLevel;
    
    if (level === 'strong') {
        // 強い日光 → 日光を好む植物
        return [allRecommendations[5], allRecommendations[4], allRecommendations[2]];
    } else if (level === 'moderate') {
        // 普通 → 中程度の光を好む植物
        return [allRecommendations[1], allRecommendations[3], allRecommendations[0]];
    } else if (level === 'weak') {
        // 弱い → 耐陰性のある植物
        return [allRecommendations[3], allRecommendations[0], allRecommendations[1]];
    } else {
        // ほぼなし → 低光量に強い植物
        return [allRecommendations[0], allRecommendations[3]];
    }
};
