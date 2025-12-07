/**
 * 植物マッチングサービス
 * 入力された植物名から植物データベースを検索して推奨頻度を取得
 */

import { plantDatabase } from './plantDatabase';
import type { PlantInfo } from '../types';

/**
 * 植物名から植物データベースを検索
 * 部分一致で検索
 */
export function findPlantByName(plantName: string): PlantInfo | null {
  if (!plantName || plantName.trim() === '') {
    return null;
  }

  const searchName = plantName.trim().toLowerCase();

  // 完全一致を優先
  let found = plantDatabase.find(plant => 
    plant.name.toLowerCase() === searchName
  );

  if (found) return found;

  // 部分一致検索
  found = plantDatabase.find(plant => 
    plant.name.toLowerCase().includes(searchName) ||
    searchName.includes(plant.name.toLowerCase())
  );

  if (found) return found;

  // 品種例から検索
  found = plantDatabase.find(plant =>
    plant.examples.some(example =>
      example.toLowerCase().includes(searchName) ||
      searchName.includes(example.toLowerCase())
    )
  );

  return found || null;
}

/**
 * 植物情報から推奨頻度を取得
 */
export interface FrequencySuggestion {
  waterFrequencyDays: number;
  fertilizerFrequencyWeeks: number;
  repotFrequencyMonths: number;
  source: 'database' | 'default';
  plantInfo?: PlantInfo;
}

/**
 * 水やり頻度の文字列から日数を推定
 */
function parseWateringFrequency(frequency: string): number {
  // 「土の表面が乾いたら」など一般的な表現
  if (frequency.includes('土の表面が乾いたら') || frequency.includes('土が乾いたら')) {
    return 7; // 週1回程度
  }
  if (frequency.includes('月1') || frequency.includes('月に1回')) {
    return 30;
  }
  if (frequency.includes('月2') || frequency.includes('月に2回')) {
    return 15;
  }
  if (frequency.includes('毎日')) {
    return 1;
  }
  if (frequency.includes('週1') || frequency.includes('週に1回')) {
    return 7;
  }
  if (frequency.includes('週2') || frequency.includes('週に2回')) {
    return 3;
  }
  
  // デフォルト
  return 7;
}

/**
 * 植物名から頻度を提案
 */
export function suggestFrequency(plantName: string): FrequencySuggestion {
  const plantInfo = findPlantByName(plantName);

  if (plantInfo) {
    // データベースに見つかった場合
    return {
      waterFrequencyDays: parseWateringFrequency(plantInfo.wateringFrequency),
      fertilizerFrequencyWeeks: 4, // 植物DBには週単位の情報がないのでデフォルト
      repotFrequencyMonths: 12, // 1年に1回
      source: 'database',
      plantInfo,
    };
  }

  // 見つからない場合はデフォルト値
  return {
    waterFrequencyDays: 7,
    fertilizerFrequencyWeeks: 4,
    repotFrequencyMonths: 12,
    source: 'default',
  };
}

