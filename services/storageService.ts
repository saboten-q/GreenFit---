import { Plant, PlantLog, UserSettings, OnboardingAnswers } from '../types';

const KEYS = {
  PLANTS: 'lb_plants',
  LOGS: 'lb_logs',
  SETTINGS: 'lb_settings',
  ONBOARDING_DONE: 'lb_onboarding_done',
  USER_PREFS: 'lb_user_prefs'
};

export const getPlants = (): Plant[] => {
  const data = localStorage.getItem(KEYS.PLANTS);
  return data ? JSON.parse(data) : [];
};

export const savePlant = (plant: Plant): void => {
  const plants = getPlants();
  const existingIndex = plants.findIndex(p => p.id === plant.id);
  if (existingIndex >= 0) {
    plants[existingIndex] = plant;
  } else {
    plants.unshift(plant); // Newest first
  }
  localStorage.setItem(KEYS.PLANTS, JSON.stringify(plants));
};

export const deletePlant = (id: string): void => {
  const plants = getPlants().filter(p => p.id !== id);
  localStorage.setItem(KEYS.PLANTS, JSON.stringify(plants));
};

export const getLogs = (plantId?: string): PlantLog[] => {
  const data = localStorage.getItem(KEYS.LOGS);
  const logs: PlantLog[] = data ? JSON.parse(data) : [];
  if (plantId) {
    return logs.filter(l => l.plantId === plantId).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }
  return logs;
};

export const addLog = (log: PlantLog): void => {
  const logs = getLogs();
  logs.unshift(log);
  localStorage.setItem(KEYS.LOGS, JSON.stringify(logs));
};

export const getSettings = (): UserSettings => {
  const data = localStorage.getItem(KEYS.SETTINGS);
  return data ? JSON.parse(data) : {
    maxDailyNotifications: 3,
    notificationStartTime: '09:00',
    notificationEndTime: '20:00'
  };
};

export const saveSettings = (settings: UserSettings): void => {
  localStorage.setItem(KEYS.SETTINGS, JSON.stringify(settings));
};

export const hasSeenOnboarding = (): boolean => {
  return localStorage.getItem(KEYS.ONBOARDING_DONE) === 'true';
};

export const completeOnboarding = (): void => {
  localStorage.setItem(KEYS.ONBOARDING_DONE, 'true');
};

export const saveUserPrefs = (prefs: OnboardingAnswers): void => {
  localStorage.setItem(KEYS.USER_PREFS, JSON.stringify(prefs));
};

export const getUserPrefs = (): OnboardingAnswers | null => {
  const data = localStorage.getItem(KEYS.USER_PREFS);
  return data ? JSON.parse(data) : null;
};
