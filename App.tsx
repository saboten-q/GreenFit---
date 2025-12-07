
import React, { useState, useEffect, useRef } from 'react';
import Layout from './components/Layout';
import Onboarding from './screens/Onboarding';
import { Plant, Tab, PlantLog, OnboardingAnswers, DiagnosisResult, Recommendation, UserSettings } from './types';
import * as Storage from './services/storageService';
import * as AI from './services/mockAiService';
import { diagnose, type DiagnosisResult as PlantDiagnosisResult } from './services/diagnosisEngine';
import type { PlantInfo } from './types';
import { searchProductsForPlants, type RakutenProduct } from './services/rakutenService';
import { suggestFrequency, type FrequencySuggestion } from './services/plantMatcher';
import { Camera, Calendar as CalendarIcon, Droplets, Plus, AlertCircle, CheckCircle, Clock, Trash2, ArrowLeft, Sun, ChevronRight, Stethoscope, Edit3, Image as ImageIcon, ChevronLeft, Sprout, Settings, Sparkles, X, Loader2, BookOpen, Flower2, Pill, Hand, Coffee, ShoppingCart, Package, ShoppingBag, Lightbulb, Leaf } from 'lucide-react';

const App = () => {
  const [activeTab, setActiveTab] = useState<Tab>('home');
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [plants, setPlants] = useState<Plant[]>([]);
  const [userPrefs, setUserPrefs] = useState<OnboardingAnswers | null>(null);
  const [selectedPlantFromHome, setSelectedPlantFromHome] = useState<Plant | null>(null);
  const [selectedPlant, setSelectedPlant] = useState<Plant | null>(null);

  useEffect(() => {
    // Initial Load
    setPlants(Storage.getPlants());
    const seenOnboarding = Storage.hasSeenOnboarding();
    if (!seenOnboarding) {
      setShowOnboarding(true);
    }
    // Load prefs if exist
    const savedPrefs = localStorage.getItem('lb_user_prefs');
    if (savedPrefs) {
        setUserPrefs(JSON.parse(savedPrefs));
    }
  }, []);

  const handleOnboardingComplete = (answers: OnboardingAnswers) => {
    Storage.saveUserPrefs(answers);
    Storage.completeOnboarding();
    setUserPrefs(answers);
    setShowOnboarding(false);
    setActiveTab('plants'); // Direct to plants tab to start registering
  };

  const refreshPlants = () => {
    setPlants(Storage.getPlants());
  };

  return (
    <>
      {showOnboarding ? (
        <Onboarding onComplete={handleOnboardingComplete} />
      ) : (
        <>
            <Layout activeTab={activeTab} onTabChange={setActiveTab}>
            {activeTab === 'home' && !selectedPlant && <HomeScreen plants={plants} onTabChange={setActiveTab} refreshPlants={refreshPlants} onOpenSettings={() => setShowSettings(true)} onSelectPlant={(plant) => setSelectedPlant(plant)} />}
            {activeTab === 'home' && selectedPlant && <PlantDetail plant={selectedPlant} onBack={() => { setSelectedPlant(null); refreshPlants(); }} onEdit={(plant) => { setSelectedPlant(null); setActiveTab('plants'); }} />}
            {activeTab === 'calendar' && <CalendarScreen plants={plants} />}
            {activeTab === 'plants' && <PlantListScreen plants={plants} refreshPlants={refreshPlants} />}
            {activeTab === 'check' && <CheckScreen />}
            {activeTab === 'recommend' && <RecommendScreen userPrefs={userPrefs} />}
            </Layout>
            
            {showSettings && <SettingsScreen onClose={() => setShowSettings(false)} />}
        </>
      )}
    </>
  );
};

// --- Sub-Screens (In same file for XML brevity, normally split) ---

// 1. Home Screen
const HomeScreen: React.FC<{ plants: Plant[], onTabChange: (t: Tab) => void, refreshPlants: () => void, onOpenSettings: () => void, onSelectPlant: (plant: Plant) => void }> = ({ plants, onTabChange, refreshPlants, onOpenSettings, onSelectPlant }) => {
  const today = new Date();
  
  // Calculate today's tasks
  const tasks = plants.filter(p => {
    const nextWater = new Date(p.nextWateringDate);
    return nextWater <= today;
  });

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-emerald-50 to-teal-50 p-6 space-y-6 animate-fade-in pb-24">
      <header className="flex justify-between items-center mt-2">
        <div>
          <h1 className="text-3xl font-bold text-green-900 flex items-center gap-2">
            こんにちは <Hand size={28} strokeWidth={1.5} className="text-green-700" />
          </h1>
          <p className="text-green-700/80 mt-1">今日の植物の様子はいかがですか？</p>
        </div>
        <button 
          onClick={onOpenSettings} 
          className="p-3 bg-white/60 backdrop-blur-sm rounded-full shadow-md border border-white/40 text-green-700 hover:bg-white/80 hover:text-emerald-600 transition-all"
        >
          <Settings size={22} strokeWidth={1.5} />
        </button>
      </header>

      {/* Today's Tasks Section */}
      <section>
        <div className="relative">
          <div className="absolute inset-0 bg-gradient-to-br from-green-100 to-emerald-100 rounded-3xl blur-xl opacity-50 -z-10" />
          <div className="relative bg-white/70 backdrop-blur-xl rounded-3xl p-6 border border-white/30 shadow-lg">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold text-green-900 flex items-center gap-2">
                <CalendarIcon className="text-emerald-500" size={24} strokeWidth={1.5} />
                今日やること
              </h2>
              {tasks.length > 0 && (
                <span className="bg-emerald-500/20 backdrop-blur-sm text-emerald-700 text-xs px-3 py-1.5 rounded-full font-bold border border-emerald-400/30">
                  {tasks.length}件
                </span>
              )}
            </div>
            
            {tasks.length === 0 ? (
              <div className="bg-white/50 backdrop-blur-sm rounded-2xl p-4 border border-white/40 text-center">
                <p className="text-green-600 text-sm">予定がありません</p>
              </div>
            ) : (
              <div className="space-y-3">
                {tasks.map(plant => (
                  <div 
                    key={plant.id} 
                    className="bg-white/50 backdrop-blur-sm rounded-2xl p-4 border border-white/40 hover:bg-white/70 transition-all"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3 flex-1">
                        {plant.image ? (
                          <div className="relative">
                            <img 
                              src={plant.image} 
                              alt={plant.name} 
                              className="w-14 h-14 rounded-full object-cover border-2 border-white/60 shadow-md" 
                            />
                            <div className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-gradient-to-br from-blue-400 to-cyan-400 flex items-center justify-center border-2 border-white shadow-md">
                              <Droplets className="text-white" size={12} strokeWidth={1.5} />
                            </div>
                          </div>
                        ) : (
                          <div className="w-14 h-14 rounded-full bg-gradient-to-br from-blue-400 to-cyan-400 flex items-center justify-center shadow-md border border-blue-200/50">
                            <Droplets className="text-white" size={24} strokeWidth={1.5} />
                          </div>
                        )}
                        <div className="flex-1">
                          <h3 className="font-semibold text-green-900 mb-1">{plant.name}</h3>
                          <p className="text-xs text-green-600">水やりの予定日です</p>
                        </div>
                      </div>
                      <button 
                        onClick={() => {
                          const nextDate = new Date();
                          nextDate.setDate(nextDate.getDate() + plant.waterFrequencyDays);
                          const updatedPlant = { 
                            ...plant, 
                            lastWateredDate: new Date().toISOString(),
                            nextWateringDate: nextDate.toISOString()
                          };
                          Storage.savePlant(updatedPlant);
                          Storage.addLog({
                            id: Date.now().toString(),
                            plantId: plant.id,
                            type: 'water',
                            date: new Date().toISOString()
                          });
                          refreshPlants();
                        }}
                        className="ml-3 bg-gradient-to-br from-emerald-500 to-teal-500 text-white p-3 rounded-full hover:from-emerald-600 hover:to-teal-600 transition-all shadow-md hover:shadow-lg"
                      >
                        <Droplets size={20} strokeWidth={1.5} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Next Schedule Preview */}
      <section>
        <div className="relative">
          {/* 背景のグラデーション（ぼかし効果用） */}
          <div className="absolute inset-0 bg-gradient-to-br from-teal-100 to-cyan-100 rounded-3xl blur-xl opacity-50 -z-10" />
          
          {/* グラスカード本体 */}
          <div className="relative bg-white/70 backdrop-blur-xl rounded-3xl p-6 border border-white/30 shadow-lg">
            <h2 className="text-xl font-semibold text-green-900 mb-4 flex items-center gap-2">
              <Clock className="text-teal-500" size={24} />
            次の予定
          </h2>
            <div className="space-y-3">
            {(() => {
              // すべての予定を集めてソート
              const allSchedules: Array<{ plant: Plant, date: Date, type: 'water' | 'fertilize' | 'repot', label: string, icon: React.ReactNode }> = [];
              
              plants.forEach(p => {
                // 水やり予定
                allSchedules.push({
                  plant: p,
                  date: new Date(p.nextWateringDate),
                  type: 'water',
                  label: '水やり',
                  icon: <Droplets size={22} strokeWidth={1.5} className="text-blue-500" />
                });
                
                // 肥料予定
                if (p.nextFertilizerDate) {
                  allSchedules.push({
                    plant: p,
                    date: new Date(p.nextFertilizerDate),
                    type: 'fertilize',
                    label: '肥料',
                    icon: <Sprout size={22} strokeWidth={1.5} className="text-orange-500" />
                  });
                }
                
                // 植え替え予定
                if (p.nextRepotDate) {
                  allSchedules.push({
                    plant: p,
                    date: new Date(p.nextRepotDate),
                    type: 'repot',
                    label: '植え替え',
                    icon: <Flower2 size={22} strokeWidth={1.5} className="text-green-500" />
                  });
                }
              });
              
              // 日付順にソート
              allSchedules.sort((a, b) => a.date.getTime() - b.date.getTime());
              
              // 最初の3件を表示
              const upcoming = allSchedules.slice(0, 3);
              
              if (upcoming.length === 0) {
                return (
                  <div className="bg-white/50 backdrop-blur-sm rounded-2xl p-4 border border-white/40 text-center">
                    <p className="text-green-600 text-sm">予定がありません</p>
                  </div>
                );
              }
              
              return upcoming.map((schedule, idx) => {
                const daysUntil = Math.ceil((schedule.date.getTime() - Date.now()) / (1000 * 3600 * 24));
                const daysText = daysUntil === 0 ? '今日' : daysUntil === 1 ? '明日' : `あと${daysUntil}日`;
                
                const iconBgColors = {
                  water: 'bg-blue-50/80 border-blue-200/50',
                  fertilize: 'bg-orange-50/80 border-orange-200/50',
                  repot: 'bg-green-50/80 border-green-200/50',
                };
                
                return (
                  <div 
                    key={`${schedule.plant.id}-${schedule.type}-${idx}`} 
                    onClick={() => onSelectPlant(schedule.plant)}
                    className="bg-white/50 backdrop-blur-sm rounded-2xl p-4 border border-white/40 hover:bg-white/70 transition-all cursor-pointer"
                  >
                        <div className="flex items-center gap-3">
                      <div className={`w-12 h-12 rounded-full ${iconBgColors[schedule.type]} flex items-center justify-center border flex-shrink-0`}>
                        {schedule.icon}
                        </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-green-900 font-semibold truncate">{schedule.plant.name}</span>
                          <span className="text-xs bg-green-100/80 backdrop-blur-sm text-green-700 px-2 py-1 rounded-full whitespace-nowrap border border-green-200/50">
                            {schedule.label}
                          </span>
                    </div>
                        <p className="text-sm text-green-600">{daysText}</p>
                      </div>
                      <ChevronRight className="text-green-400 flex-shrink-0" size={20} />
                    </div>
                  </div>
                );
              });
            })()}
             {plants.length === 0 && (
              <div className="bg-white/50 backdrop-blur-sm rounded-2xl p-4 border border-white/40 text-center">
                <p className="text-green-600 text-sm mb-2">植物が登録されていません</p>
                <button 
                  onClick={() => onTabChange('plants')} 
                  className="bg-gradient-to-br from-emerald-500 to-teal-500 text-white px-6 py-2 rounded-full text-sm font-semibold hover:from-emerald-600 hover:to-teal-600 transition-all shadow-md mt-2"
                >
                  登録する
                </button>
              </div>
            )}
            </div>
          </div>
          </div>
      </section>
    </div>
  );
};

// 2. Calendar Screen (Renamed Title: 今後の予定)
const CalendarScreen: React.FC<{ plants: Plant[] }> = ({ plants }) => {
    const [currentDate, setCurrentDate] = useState(new Date());
    const [selectedDate, setSelectedDate] = useState<Date>(new Date());

    // Calendar Utility
    const getDaysInMonth = (year: number, month: number) => new Date(year, month + 1, 0).getDate();
    const getFirstDayOfMonth = (year: number, month: number) => new Date(year, month, 1).getDay();

    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const daysInMonth = getDaysInMonth(year, month);
    const firstDay = getFirstDayOfMonth(year, month);

    const prevMonth = () => setCurrentDate(new Date(year, month - 1, 1));
    const nextMonth = () => setCurrentDate(new Date(year, month + 1, 1));
    
    // 今月の予定を集計
    const getUpcomingEvents = () => {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const events: Array<{ date: Date, type: 'water' | 'fertilize' | 'repot', plant: Plant, label: string, icon: React.ReactNode }> = [];
        
        plants.forEach(plant => {
            // 水やり予定
            const nextWater = new Date(plant.nextWateringDate);
            if (nextWater >= today) {
                events.push({
                    date: nextWater,
                    type: 'water',
                    plant,
                    label: '水やり',
                    icon: <Droplets size={20} strokeWidth={1.5} className="text-blue-500" />
                });
            }
            
            // 肥料予定
            if (plant.nextFertilizerDate) {
                const nextFert = new Date(plant.nextFertilizerDate);
                if (nextFert >= today) {
                    events.push({
                        date: nextFert,
                        type: 'fertilize',
                        plant,
                        label: '肥料',
                        icon: <Sprout size={20} strokeWidth={1.5} className="text-orange-500" />
                    });
                }
            }
            
            // 植え替え予定
            if (plant.nextRepotDate) {
                const nextRepot = new Date(plant.nextRepotDate);
                if (nextRepot >= today) {
                    events.push({
                        date: nextRepot,
                        type: 'repot',
                        plant,
                        label: '植え替え',
                        icon: <Flower2 size={20} strokeWidth={1.5} className="text-green-500" />
                    });
                }
            }
        });
        
        return events.sort((a, b) => a.date.getTime() - b.date.getTime());
    };
    
    const upcomingEvents = getUpcomingEvents();

    // Event Calculation Logic
    const getEventsForDay = (day: number) => {
        const targetDate = new Date(year, month, day);
        targetDate.setHours(0,0,0,0);
        
        const events: { type: 'water' | 'fertilize' | 'repot', plant: Plant }[] = [];

        plants.forEach(plant => {
            // Water logic (Simplified: check if date matches cycle from last watered)
            const lastWater = new Date(plant.lastWateredDate);
            lastWater.setHours(0,0,0,0);
            
            // To properly show future recurrences, we check if (target - last) % frequency == 0
            // But this is mock, so let's just show the stored 'nextWateringDate' and simple recurrences for this month
            // Better Mock Logic: Calculate days diff.
            const diffTime = targetDate.getTime() - lastWater.getTime();
            const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24));
            
            if (diffDays > 0 && diffDays % plant.waterFrequencyDays === 0) {
                events.push({ type: 'water', plant });
            }

            // Fertilizer logic
            if (plant.lastFertilizedDate && plant.fertilizerFrequencyWeeks) {
                const lastFert = new Date(plant.lastFertilizedDate);
                lastFert.setHours(0,0,0,0);
                const diffTimeF = targetDate.getTime() - lastFert.getTime();
                const diffDaysF = Math.round(diffTimeF / (1000 * 60 * 60 * 24));
                const freqDays = plant.fertilizerFrequencyWeeks * 7;
                 if (diffDaysF > 0 && diffDaysF % freqDays === 0) {
                    events.push({ type: 'fertilize', plant });
                }
            }

            // Repot logic
            if (plant.nextRepotDate) {
                const repot = new Date(plant.nextRepotDate);
                if (repot.getDate() === day && repot.getMonth() === month && repot.getFullYear() === year) {
                     events.push({ type: 'repot', plant });
                }
            }
        });
        return events;
    };

    const selectedEvents = getEventsForDay(selectedDate.getDate());
    // Only show events if selected date is in current viewing month
    const showEvents = selectedDate.getMonth() === month && selectedDate.getFullYear() === year;

    return (
        <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 p-6 h-full flex flex-col overflow-y-auto pb-20">
            <header className="mb-6">
                 <h1 className="text-3xl font-bold text-slate-800 mb-2">予定カレンダー</h1>
                 <p className="text-slate-500 text-sm">植物のお世話スケジュールを確認できます</p>
            </header>
            
            {/* 今後の予定一覧 */}
            <section className="mb-6">
                <div className="relative">
                    <div className="absolute inset-0 bg-gradient-to-br from-blue-100 to-indigo-100 rounded-3xl blur-xl opacity-50 -z-10" />
                    <div className="relative bg-white/70 backdrop-blur-xl rounded-3xl p-6 border border-white/30 shadow-lg">
                        <h2 className="text-lg font-semibold text-slate-800 mb-4 flex items-center gap-2">
                            <Clock className="text-blue-500" size={20} strokeWidth={1.5} />
                            今後の予定
                        </h2>
                        {upcomingEvents.length > 0 ? (
                            <div className="space-y-3">
                        {(() => {
                            const iconBgColors = {
                                water: 'bg-blue-50/80 border-blue-200/50',
                                fertilize: 'bg-orange-50/80 border-orange-200/50',
                                repot: 'bg-green-50/80 border-green-200/50',
                            };
                            
                            return upcomingEvents.slice(0, 5).map((event, idx) => {
                                const daysUntil = Math.ceil((event.date.getTime() - Date.now()) / (1000 * 3600 * 24));
                                const daysText = daysUntil === 0 ? '今日' : daysUntil === 1 ? '明日' : `あと${daysUntil}日`;
                                const dateStr = `${event.date.getMonth()+1}/${event.date.getDate()}`;
                                
                                return (
                                    <div key={idx} className="bg-white/50 backdrop-blur-sm rounded-2xl p-4 border border-white/40">
                                        <div className="flex items-center gap-3">
                                            <div className={`w-10 h-10 rounded-full ${iconBgColors[event.type]} flex items-center justify-center border flex-shrink-0`}>
                                                {event.icon}
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <div className="flex items-center gap-2">
                                                    <span className="text-slate-700 font-semibold text-base">{event.plant.name}</span>
                                                    <span className="text-sm text-slate-500 bg-slate-100 px-2.5 py-1 rounded-full">
                                                        {event.label}
                                                    </span>
                                                </div>
                                                <p className="text-sm text-slate-400">{daysText} ({dateStr})</p>
                                            </div>
                                        </div>
                                    </div>
                                );
                            });
                        })()}
                            </div>
                        ) : (
                            <div className="bg-white/50 backdrop-blur-sm rounded-2xl p-4 border border-white/40 text-center">
                                <p className="text-slate-500 text-sm">予定がありません</p>
                            </div>
                        )}
                    </div>
                </div>
            </section>
            
            {/* カレンダー */}
            <section>
                <div className="relative">
                    <div className="absolute inset-0 bg-gradient-to-br from-purple-100 to-pink-100 rounded-3xl blur-xl opacity-50 -z-10" />
                    <div className="relative bg-white/70 backdrop-blur-xl rounded-3xl p-6 border border-white/30 shadow-lg">
                <div className="flex justify-between items-center mb-4">
                    <h2 className="text-lg font-bold text-slate-700">カレンダー</h2>
                    <div className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-full shadow-sm">
                        <button onClick={prevMonth}><ChevronLeft size={18} className="text-slate-400" /></button>
                        <span className="font-bold text-slate-700 text-sm">{year}年 {month + 1}月</span>
                        <button onClick={nextMonth}><ChevronRight size={18} className="text-slate-400" /></button>
                    </div>
                </div>

            <div className="bg-white/50 backdrop-blur-sm rounded-3xl p-4 border border-white/40 mb-6">
                {/* Weekday Header */}
                <div className="grid grid-cols-7 mb-2">
                    {['日', '月', '火', '水', '木', '金', '土'].map((d, i) => (
                        <div key={i} className={`text-center text-xs font-bold ${i === 0 ? 'text-red-400' : i === 6 ? 'text-blue-400' : 'text-slate-400'}`}>{d}</div>
                    ))}
                </div>
                
                {/* Days Grid */}
                <div className="grid grid-cols-7 gap-y-2">
                    {Array.from({ length: firstDay }).map((_, i) => <div key={`empty-${i}`} />)}
                    {Array.from({ length: daysInMonth }).map((_, i) => {
                        const day = i + 1;
                        const events = getEventsForDay(day);
                        const isToday = new Date().getDate() === day && new Date().getMonth() === month && new Date().getFullYear() === year;
                        const isSelected = selectedDate.getDate() === day && selectedDate.getMonth() === month;

                        const hasWater = events.some(e => e.type === 'water');
                        const hasFertilize = events.some(e => e.type === 'fertilize');
                        const hasRepot = events.some(e => e.type === 'repot');
                        const eventCount = events.length;
                        
                        // 最初のイベントの植物を取得（表示用）
                        const firstEvent = events.length > 0 ? events[0] : null;

                        return (
                            <div 
                                key={day} 
                                onClick={() => setSelectedDate(new Date(year, month, day))}
                                className={`aspect-square flex flex-col items-center justify-start pt-1 px-0.5 rounded-xl cursor-pointer transition-all relative ${isSelected ? 'bg-slate-800 text-white' : isToday ? 'bg-emerald-100 text-emerald-800' : 'hover:bg-slate-50 text-slate-700'}`}
                            >
                                <span className="text-sm font-bold leading-none mb-0.5">{day}</span>
                                {eventCount > 0 && firstEvent && (
                                    <div className="flex flex-col items-center gap-0.5 mt-0.5 w-full">
                                        {/* 植物名（短縮） */}
                                        <div className={`text-[7px] font-bold truncate w-full text-center px-0.5 ${isSelected ? 'text-slate-200' : 'text-slate-600'}`}>
                                            {firstEvent.plant.name.length > 4 ? firstEvent.plant.name.substring(0, 4) + '...' : firstEvent.plant.name}
                                </div>
                                        {/* イベントアイコン */}
                                        <div className="flex items-center gap-0.5 flex-wrap justify-center">
                                            {hasWater && (
                                                <div className={`flex items-center ${isSelected ? 'text-blue-300' : 'text-blue-500'}`} title="水やり">
                                                    <Droplets size={9} strokeWidth={1.5} className="text-blue-500" />
                                                </div>
                                            )}
                                            {hasFertilize && (
                                                <div className={`flex items-center ${isSelected ? 'text-orange-300' : 'text-orange-500'}`} title="肥料">
                                                    <Sprout size={9} strokeWidth={1.5} className="text-orange-500" />
                                                </div>
                                            )}
                                            {hasRepot && (
                                                <div className={`flex items-center ${isSelected ? 'text-green-300' : 'text-green-500'}`} title="植え替え">
                                                    <Flower2 size={9} strokeWidth={1.5} className="text-green-500" />
                                                </div>
                                            )}
                                        </div>
                                        {/* 複数イベントがある場合の表示 */}
                                        {eventCount > 1 && (
                                            <div className={`text-[7px] font-bold ${isSelected ? 'text-slate-300' : 'text-slate-400'}`}>
                                                +{eventCount - 1}
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        )
                    })}
                </div>
            </div>

                        {/* Selected Date Details */}
                        <div className="mt-4">
                            <h3 className="font-bold text-slate-700 mb-3 flex items-center gap-2 text-sm">
                                {selectedDate.getMonth() + 1}月{selectedDate.getDate()}日の予定
                                {selectedDate.toDateString() === new Date().toDateString() && <span className="bg-emerald-100 text-emerald-700 text-xs px-2 py-0.5 rounded-full">今日</span>}
                            </h3>
                            
                            {showEvents && selectedEvents.length > 0 ? (
                                <div className="space-y-2">
                                    {selectedEvents.map((e, idx) => (
                                        <div key={idx} className="bg-white/50 backdrop-blur-sm rounded-2xl p-4 border border-white/40 flex items-center gap-3">
                                            <div className={`p-2 rounded-full border ${e.type === 'water' ? 'bg-blue-50/80 border-blue-200/50' : e.type === 'fertilize' ? 'bg-orange-50/80 border-orange-200/50' : 'bg-green-50/80 border-green-200/50'}`}>
                                                {e.type === 'water' && <Droplets size={18} strokeWidth={1.5} className="text-blue-500" />}
                                                {e.type === 'fertilize' && <Sprout size={18} strokeWidth={1.5} className="text-orange-500" />}
                                                {e.type === 'repot' && <Flower2 size={18} strokeWidth={1.5} className="text-green-500" />}
                                            </div>
                                            <div>
                                                <h4 className="font-bold text-slate-800 text-base">{e.plant.name}</h4>
                                                <p className="text-sm text-slate-500">
                                                    {e.type === 'water' && '水やり'}
                                                    {e.type === 'fertilize' && '追肥の目安'}
                                                    {e.type === 'repot' && '植え替えの目安'}
                                                </p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : null}
                        </div>
                    </div>
                </div>
            </section>
        </div>
    );
};

// 3. Plant List Screen (Book)
const PlantListScreen: React.FC<{ plants: Plant[], refreshPlants: () => void }> = ({ plants, refreshPlants }) => {
  const [addMode, setAddMode] = useState<'camera' | 'manual' | null>(null);
  const [selectedPlant, setSelectedPlant] = useState<Plant | null>(null);
  const [editPlant, setEditPlant] = useState<Plant | null>(null);

  if (addMode) return <AddPlantFlow initialMode={addMode} onCancel={() => setAddMode(null)} onSave={() => { setAddMode(null); refreshPlants(); }} />;
  if (editPlant) return <AddPlantFlow initialMode="manual" existingPlant={editPlant} onCancel={() => setEditPlant(null)} onSave={() => { setEditPlant(null); refreshPlants(); }} />;
  if (selectedPlant) return <PlantDetail plant={selectedPlant} onBack={() => { setSelectedPlant(null); refreshPlants(); }} onEdit={(plant) => { setSelectedPlant(null); setEditPlant(plant); }} />;

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-green-50 to-teal-50 p-6 h-full flex flex-col overflow-y-auto pb-20">
       <header className="flex justify-between items-center mt-2 mb-6">
          <h1 className="text-3xl font-bold text-slate-800">my植物</h1>
      </header>
      
      {/* 植物を登録セクション */}
      <section className="mb-8">
        <div className="relative">
          <div className="absolute inset-0 bg-gradient-to-br from-emerald-100 to-green-100 rounded-3xl blur-xl opacity-50 -z-10" />
          <div className="relative bg-white/70 backdrop-blur-xl rounded-3xl p-6 border border-white/30 shadow-lg">
            <h2 className="text-lg font-semibold text-slate-800 mb-4 flex items-center gap-2">
              <Plus className="text-emerald-500" size={20} strokeWidth={1.5} />
              植物を登録
            </h2>
            <div className="grid grid-cols-2 gap-4">
                    <button 
                        onClick={() => setAddMode('camera')}
                  className="bg-white/60 backdrop-blur-sm text-slate-600 font-bold py-6 px-4 rounded-2xl border border-white/40 hover:bg-white/80 hover:scale-105 transition-all flex flex-col items-center justify-center gap-2 shadow-md"
                    >
                  <Camera size={32} strokeWidth={1.5} />
                  <span className="text-sm">写真で登録</span>
                    </button>
                    <button 
                        onClick={() => setAddMode('manual')}
                  className="bg-white/60 backdrop-blur-sm text-slate-600 font-bold py-6 px-4 rounded-2xl border border-white/40 hover:bg-white/80 hover:scale-105 transition-all flex flex-col items-center justify-center gap-2 shadow-md"
                    >
                  <Edit3 size={32} strokeWidth={1.5} />
                  <span className="text-sm">植物名で登録</span>
                    </button>
                </div>
          </div>
        </div>
      </section>

      {/* コレクションセクション */}
      <section>
        <div className="relative">
          <div className="absolute inset-0 bg-gradient-to-br from-teal-100 to-cyan-100 rounded-3xl blur-xl opacity-50 -z-10" />
          <div className="relative bg-white/70 backdrop-blur-xl rounded-3xl p-6 border border-white/30 shadow-lg">
            <h2 className="text-lg font-semibold text-slate-800 mb-4 flex items-center gap-2">
              <BookOpen className="text-emerald-500" size={20} strokeWidth={1.5} />
              コレクション
              <span className="text-sm font-normal text-slate-400 ml-1">({plants.length})</span>
            </h2>
            
            {plants.length === 0 ? (
              <div className="bg-white/50 backdrop-blur-sm rounded-2xl p-8 text-center border border-white/40">
                <div className="bg-slate-100/80 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                  <BookOpen className="text-slate-400" size={32} strokeWidth={1.5} />
                </div>
                <p className="text-slate-500 font-medium">まだ植物が登録されていません</p>
                <p className="text-slate-400 text-sm mt-1 flex items-center gap-1.5 justify-center">
                  上のボタンから登録してみましょう <Sprout size={16} strokeWidth={1.5} className="text-slate-400" />
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-4">
                {plants.map(plant => (
                  <div 
                    key={plant.id} 
                    onClick={() => setSelectedPlant(plant)}
                    className="bg-white/50 backdrop-blur-sm rounded-2xl p-4 border border-white/40 flex flex-col gap-3 active:scale-95 transition-transform cursor-pointer relative overflow-hidden group hover:bg-white/70"
                  >
                    <div className="absolute top-0 right-0 bg-emerald-100 text-emerald-700 text-[10px] font-bold px-2 py-1 rounded-bl-lg">
                      あと{Math.ceil((new Date(plant.nextWateringDate).getTime() - Date.now()) / (1000 * 3600 * 24))}日
                    </div>
                    {plant.image ? (
                      <img src={plant.image} alt={plant.name} className="w-full h-32 object-cover rounded-xl bg-slate-100" />
                    ) : (
                      <div className="w-full h-32 bg-slate-100 rounded-xl flex flex-col items-center justify-center border-2 border-dashed border-slate-300">
                        <Leaf size={32} strokeWidth={1.5} className="text-slate-400 mb-1" />
                        <span className="text-xs text-slate-400 font-medium">画像なし</span>
                      </div>
                    )}
                    <div>
                      <h3 className="font-bold text-slate-800 truncate">{plant.name}</h3>
                      <p className="text-xs text-slate-500 truncate">{plant.species}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};

// 4. Add Plant Logic (2-Step Flow)
const AddPlantFlow: React.FC<{ initialMode: 'camera' | 'manual', existingPlant?: Plant, onCancel: () => void, onSave: () => void }> = ({ initialMode, existingPlant, onCancel, onSave }) => {
  const isEditMode = !!existingPlant;
  const [step, setStep] = useState(0); // 編集モードでもステップ0から開始
  const [plantName, setPlantName] = useState(existingPlant?.species || '');
  const [nickname, setNickname] = useState(existingPlant ? (existingPlant.name !== existingPlant.species ? existingPlant.name : '') : '');
  const [previewUrl, setPreviewUrl] = useState<string | null>(existingPlant?.image || null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  
  // ステップ2用の状態
  const [suggestion, setSuggestion] = useState<FrequencySuggestion | null>(null);
  const [waterFrequencyDays, setWaterFrequencyDays] = useState(existingPlant?.waterFrequencyDays || 7);
  const [fertilizerFrequencyWeeks, setFertilizerFrequencyWeeks] = useState(existingPlant?.fertilizerFrequencyWeeks || 4);
  const [repotFrequencyMonths, setRepotFrequencyMonths] = useState(12);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const plantNameInputRef = useRef<HTMLInputElement>(null);
  const nicknameInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    // 編集モードでステップ1に進んだ時に初期提案を設定
    if (isEditMode && existingPlant && step === 1) {
      const freq = suggestFrequency(plantName || existingPlant.species);
      setSuggestion(freq);
    }
  }, [step, isEditMode, existingPlant, plantName]);
  
  useEffect(() => {
    // 新規登録時のみAuto trigger
    if (!isEditMode) {
    if (initialMode === 'camera') {
        setTimeout(() => {
            fileInputRef.current?.click();
        }, 300);
    } else {
        setTimeout(() => {
              plantNameInputRef.current?.focus();
        }, 300);
    }
    }
  }, [initialMode, isEditMode]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const url = URL.createObjectURL(file);
      setPreviewUrl(url);
      setIsAnalyzing(true);
      
      // Mock AI Call
      try {
        const aiResult = await AI.identifyPlantAI(file);
        setPlantName(aiResult.species || '');
      } catch (err) {
          console.error(err);
      } finally {
          setIsAnalyzing(false);
      }
    }
  };

  const handleNextStep = () => {
    if (step === 0) {
      // ステップ1へ進む前に頻度を提案
      const freq = suggestFrequency(plantName);
      setSuggestion(freq);
      setWaterFrequencyDays(freq.waterFrequencyDays);
      setFertilizerFrequencyWeeks(freq.fertilizerFrequencyWeeks);
      setRepotFrequencyMonths(freq.repotFrequencyMonths);
      setStep(1);
    }
  };

  const handleSave = () => {
    if (!plantName) return;

    if (isEditMode && existingPlant) {
      // 編集モード：既存の植物を更新
      const updatedPlant: Plant = {
        ...existingPlant,
        name: nickname || plantName,
        species: plantName,
        image: previewUrl || existingPlant.image,
        waterFrequencyDays: waterFrequencyDays,
        fertilizerFrequencyWeeks: fertilizerFrequencyWeeks,
        description: suggestion?.plantInfo?.description || existingPlant.description,
      };
      Storage.savePlant(updatedPlant);
    } else {
      // 新規登録モード
    const nextWater = new Date();
      nextWater.setDate(nextWater.getDate() + waterFrequencyDays);
      
      const nextFertilizer = new Date();
      nextFertilizer.setDate(nextFertilizer.getDate() + (fertilizerFrequencyWeeks * 7));
    
    const nextRepot = new Date();
      nextRepot.setMonth(nextRepot.getMonth() + repotFrequencyMonths);

    const newPlant: Plant = {
        id: Date.now().toString(),
          name: nickname || plantName,
          species: plantName,
          image: previewUrl || '',
          sunlightLevel: 'medium',
          waterFrequencyDays: waterFrequencyDays,
        lastWateredDate: new Date().toISOString(),
        nextWateringDate: nextWater.toISOString(),
          description: suggestion?.plantInfo?.description || '登録された植物です。',
        location: 'リビング',
          fertilizerFrequencyWeeks: fertilizerFrequencyWeeks,
        lastFertilizedDate: new Date().toISOString(),
          nextFertilizerDate: nextFertilizer.toISOString(),
        nextRepotDate: nextRepot.toISOString(),
    };
    Storage.savePlant(newPlant);
    }
    
    onSave();
  };

  const canProceedStep1 = plantName.trim() !== ''; // ニックネームは任意

  return (
    <div className="fixed inset-0 bg-white z-50 flex flex-col animate-slide-up">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-slate-100 bg-white/80 backdrop-blur-md sticky top-0 z-10">
        <button onClick={step === 0 ? onCancel : () => setStep(0)} className="p-2 -ml-2 text-slate-500 hover:text-slate-800">
            {step === 0 ? <X /> : <ChevronLeft />}
        </button>
        <h2 className="text-lg font-bold text-slate-800">
          {isEditMode 
            ? (step === 0 ? '植物の編集' : '頻度の設定') 
            : (step === 0 ? '植物の登録' : '頻度の設定')
          }
        </h2>
        {step === 0 ? (
        <button 
              onClick={handleNextStep} 
              disabled={!canProceedStep1}
            className={`font-bold px-4 py-2 rounded-full text-sm transition-colors ${
                  canProceedStep1
                ? 'bg-emerald-500 text-white shadow-md shadow-emerald-200' 
                : 'bg-slate-100 text-slate-400'
            }`}
          >
              次へ
          </button>
        ) : (
          <button 
              onClick={handleSave} 
              className="font-bold px-4 py-2 rounded-full text-sm transition-colors bg-emerald-500 text-white shadow-md shadow-emerald-200"
        >
            保存
        </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto p-6 space-y-8 pb-20">
        
        {/* ステップ0: 植物名とニックネーム入力 */}
        {step === 0 && (
          <>
            {/* Image Section (任意) */}
        <div className="flex flex-col items-center">
            <label className="relative w-40 h-40 group cursor-pointer">
                {previewUrl ? (
                    <img src={previewUrl} className="w-full h-full object-cover rounded-3xl shadow-md" />
                ) : (
                    <div className="w-full h-full bg-slate-50 border-2 border-dashed border-slate-300 rounded-3xl flex flex-col items-center justify-center text-slate-400 group-hover:bg-slate-100 transition-colors">
                        <Camera size={32} className="mb-2" />
                            <span className="text-xs font-bold">{isEditMode ? '写真を変更（任意）' : '写真を追加（任意）'}</span>
                    </div>
                )}
                
                {isAnalyzing && (
                    <div className="absolute inset-0 bg-black/40 rounded-3xl flex flex-col items-center justify-center text-white backdrop-blur-sm">
                        <Loader2 className="animate-spin mb-2" />
                        <span className="text-xs font-bold">解析中...</span>
                    </div>
                )}

                {previewUrl && !isAnalyzing && (
                    <div className="absolute bottom-2 right-2 bg-white p-2 rounded-full shadow-sm text-slate-600">
                        <Camera size={16} />
                    </div>
                )}
                
                <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleFileChange} />
            </label>
            <p className="text-xs text-slate-400 mt-3">
                    {isEditMode 
                      ? '写真を変更するとAIが植物名を自動入力します' 
                      : '写真を撮るとAIが植物名を自動入力します'
                    }
                </p>
                {isEditMode && previewUrl && (
                  <button
                    onClick={(e) => {
                      e.preventDefault();
                      setPreviewUrl(null);
                    }}
                    className="mt-2 text-xs text-red-500 hover:text-red-600 font-medium"
                  >
                    画像を削除
                  </button>
                )}
        </div>

        {/* Form Fields */}
        <div className="space-y-6">
            <div>
                    <label className="block text-sm font-bold text-slate-500 mb-2">
                        植物名 <span className="text-red-400">*</span>
                    </label>
                <input 
                        ref={plantNameInputRef}
                    type="text" 
                        value={plantName}
                        onChange={e => setPlantName(e.target.value)}
                        placeholder="例: パキラ、モンステラ"
                    className="w-full text-xl font-bold p-4 bg-slate-50 rounded-2xl border-transparent focus:bg-white focus:border-emerald-500 border-2 outline-none transition-all placeholder:font-normal"
                />
                    <p className="text-xs text-slate-400 mt-2">植物の種類を入力してください</p>
            </div>

            <div>
                    <label className="block text-sm font-bold text-slate-500 mb-2">
                        ニックネーム <span className="text-slate-400 text-xs ml-1">(任意)</span>
                    </label>
                    <input 
                        ref={nicknameInputRef}
                        type="text" 
                        value={nickname}
                        onChange={e => setNickname(e.target.value)}
                        placeholder="例: サンちゃん、グリーン"
                        className="w-full text-xl font-bold p-4 bg-slate-50 rounded-2xl border-transparent focus:bg-white focus:border-emerald-500 border-2 outline-none transition-all placeholder:font-normal"
                    />
                    <p className="text-xs text-slate-400 mt-2">あなただけの呼び名をつけましょう（省略可）</p>
                </div>
            </div>
          </>
        )}

        {/* ステップ1: 頻度提案と調整 */}
        {step === 1 && suggestion && (
          <>
            {/* 提案メッセージ */}
            <div className={`p-5 rounded-2xl border-2 ${
              suggestion.source === 'database' 
                ? 'bg-emerald-50 border-emerald-200' 
                : 'bg-blue-50 border-blue-200'
            }`}>
              <div className="flex items-start gap-3">
                <Sparkles className={suggestion.source === 'database' ? 'text-emerald-500' : 'text-blue-500'} size={24} strokeWidth={1.5} />
                <div className="flex-1">
                  <h3 className="font-bold text-slate-800 mb-2">
                    <span className="flex items-center gap-1.5">
                      {suggestion.source === 'database' ? (
                        <>
                          <Sparkles size={16} strokeWidth={1.5} className="text-emerald-500" />
                          最適な頻度を提案しました
                        </>
                      ) : (
                        <>
                          <Lightbulb size={16} strokeWidth={1.5} className="text-blue-500" />
                          標準的な頻度を設定しました
                        </>
                      )}
                    </span>
                  </h3>
                  <p className="text-sm text-slate-600">
                    {suggestion.source === 'database' 
                      ? `「${plantName}」のデータから最適な頻度を提案しました。ご自身で調整もできます。`
                      : '一般的な観葉植物の頻度を設定しました。植物に合わせて調整してください。'
                    }
                  </p>
                </div>
              </div>
            </div>

            {/* 頻度調整 */}
            <div className="space-y-6">
              <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-sm">
                    <div className="flex justify-between items-center mb-4">
                        <label className="text-sm font-bold text-slate-600 flex items-center gap-2">
                    <Droplets size={16} strokeWidth={1.5} className="text-blue-500" /> 水やり頻度
                        </label>
                        <span className="text-emerald-600 font-bold bg-emerald-50 px-3 py-1 rounded-lg">
                    {waterFrequencyDays}日に1回
                        </span>
                    </div>
                    <input 
                        type="range" 
                        min="1" 
                        max="30" 
                  value={waterFrequencyDays} 
                  onChange={e => setWaterFrequencyDays(parseInt(e.target.value))}
                        className="w-full accent-emerald-500 h-2 bg-slate-100 rounded-lg appearance-none cursor-pointer"
                    />
                    <div className="flex justify-between text-xs text-slate-400 mt-2 font-medium">
                        <span>毎日</span>
                        <span>1週間</span>
                        <span>1ヶ月</span>
                    </div>
                 </div>

              <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-sm">
                    <div className="flex justify-between items-center mb-4">
                        <label className="text-sm font-bold text-slate-600 flex items-center gap-2">
                    <Sprout size={16} strokeWidth={1.5} className="text-orange-500" /> 肥料頻度
                        </label>
                        <span className="text-orange-600 font-bold bg-orange-50 px-3 py-1 rounded-lg">
                    {fertilizerFrequencyWeeks}週に1回
                        </span>
                    </div>
                    <input 
                        type="range" 
                        min="1" 
                        max="12" 
                  value={fertilizerFrequencyWeeks} 
                  onChange={e => setFertilizerFrequencyWeeks(parseInt(e.target.value))}
                        className="w-full accent-orange-400 h-2 bg-slate-100 rounded-lg appearance-none cursor-pointer"
                    />
                    <div className="flex justify-between text-xs text-slate-400 mt-2 font-medium">
                        <span>毎週</span>
                        <span>1ヶ月</span>
                        <span>3ヶ月</span>
                 </div>
            </div>

              <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-sm">
                <div className="flex justify-between items-center mb-4">
                  <label className="text-sm font-bold text-slate-600 flex items-center gap-2">
                    <Flower2 size={16} strokeWidth={1.5} className="text-green-500" /> 植え替え頻度
                  </label>
                  <span className="text-purple-600 font-bold bg-purple-50 px-3 py-1 rounded-lg">
                    {repotFrequencyMonths}ヶ月に1回
                  </span>
                    </div>
                <input 
                  type="range" 
                  min="6" 
                  max="24" 
                  value={repotFrequencyMonths} 
                  onChange={e => setRepotFrequencyMonths(parseInt(e.target.value))}
                  className="w-full accent-purple-400 h-2 bg-slate-100 rounded-lg appearance-none cursor-pointer"
                />
                <div className="flex justify-between text-xs text-slate-400 mt-2 font-medium">
                  <span>半年</span>
                  <span>1年</span>
                  <span>2年</span>
                </div>
              </div>
            </div>

            {suggestion.plantInfo && (
              <div className="bg-emerald-50 p-4 rounded-2xl border border-emerald-100">
                <h4 className="font-bold text-emerald-800 text-sm mb-2 flex items-center gap-1.5">
                  <BookOpen size={16} strokeWidth={1.5} className="text-emerald-700" />
                  植物情報
                </h4>
                <p className="text-sm text-emerald-700 leading-relaxed mb-2">{suggestion.plantInfo.description}</p>
                {suggestion.plantInfo.flowerLanguage && (
                  <p className="text-xs text-emerald-600 italic">花言葉: {suggestion.plantInfo.flowerLanguage}</p>
            )}
        </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

// 5. Plant Detail & Logs
const PlantDetail: React.FC<{ plant: Plant, onBack: () => void, onEdit: (plant: Plant) => void }> = ({ plant, onBack, onEdit }) => {
    const [logs, setLogs] = useState<PlantLog[]>([]);

    useEffect(() => {
        setLogs(Storage.getLogs(plant.id));
    }, [plant.id]);

    const handleAction = (type: PlantLog['type']) => {
        const newLog: PlantLog = {
            id: Date.now().toString(),
            plantId: plant.id,
            type: type,
            date: new Date().toISOString()
        };
        Storage.addLog(newLog);
        
        let updatedPlant = { ...plant };
        
        // Update Plant Dates based on action
        if (type === 'water') {
             const nextDate = new Date();
             nextDate.setDate(nextDate.getDate() + plant.waterFrequencyDays);
             updatedPlant.lastWateredDate = new Date().toISOString();
             updatedPlant.nextWateringDate = nextDate.toISOString();
        } else if (type === 'fertilize') {
             updatedPlant.lastFertilizedDate = new Date().toISOString();
        } else if (type === 'repot') {
             // Set next repot to 1 year later
             const next = new Date();
             next.setFullYear(next.getFullYear() + 1);
             updatedPlant.nextRepotDate = next.toISOString();
        }
        
        Storage.savePlant(updatedPlant);
        setLogs(Storage.getLogs(plant.id));
    };

    const handleDelete = () => {
        if(confirm('本当に削除しますか？')) {
            Storage.deletePlant(plant.id);
            onBack();
        }
    }

    return (
        <div className="fixed inset-0 bg-white z-40 flex flex-col animate-slide-in-right overflow-y-auto">
             <div className="relative h-72">
                 {plant.image ? (
                 <img src={plant.image} className="w-full h-full object-cover" />
                 ) : (
                   <div className="w-full h-full bg-gradient-to-br from-emerald-100 to-green-50 flex items-center justify-center">
                     <Leaf size={96} strokeWidth={1.5} className="text-slate-300" />
                   </div>
                 )}
                 <button onClick={onBack} className="absolute top-6 left-6 bg-white/50 backdrop-blur p-2 rounded-full"><ArrowLeft /></button>
                 <button onClick={() => onEdit(plant)} className="absolute top-6 right-6 bg-white/50 backdrop-blur p-2 rounded-full"><Edit3 /></button>
                 <div className="absolute bottom-0 left-0 right-0 h-24 bg-gradient-to-t from-white to-transparent"></div>
                 <div className="absolute bottom-4 left-6">
                     <h2 className="text-3xl font-bold text-slate-800">{plant.name}</h2>
                     <p className="text-slate-600 font-medium">{plant.species}</p>
                 </div>
             </div>

             <div className="p-6 space-y-8 pb-24">
                 {/* Status Cards */}
                 <div className="grid grid-cols-2 gap-4">
                     <div className="bg-blue-50 p-4 rounded-2xl flex flex-col items-center justify-center text-center">
                         <Droplets className="text-blue-500 mb-2" />
                         <span className="text-xs text-blue-400 font-bold uppercase">Next Water</span>
                         <span className="text-lg font-bold text-blue-700">
                             {new Date(plant.nextWateringDate).getMonth()+1}/{new Date(plant.nextWateringDate).getDate()}
                         </span>
                     </div>
                      <div className="bg-orange-50 p-4 rounded-2xl flex flex-col items-center justify-center text-center">
                         <Sun className="text-orange-500 mb-2" />
                         <span className="text-xs text-orange-400 font-bold uppercase">Sunlight</span>
                         <span className="text-lg font-bold text-orange-700">
                             {plant.sunlightLevel === 'high' ? '日向' : plant.sunlightLevel === 'medium' ? '半日陰' : '日陰'}
                         </span>
                     </div>
                 </div>

                 {/* Actions */}
                 <div>
                     <h3 className="font-bold text-slate-800 mb-4">お世話を記録</h3>
                     <div className="flex gap-3 overflow-x-auto pb-2 no-scrollbar">
                         <ActionButton label="水やり" icon={<Droplets size={24} strokeWidth={1.5} className="text-blue-500" />} onClick={() => handleAction('water')} />
                         <ActionButton label="肥料" icon={<Sprout size={24} strokeWidth={1.5} className="text-orange-500" />} onClick={() => handleAction('fertilize')} />
                         <ActionButton label="葉水" icon={<Droplets size={24} strokeWidth={1.5} className="text-cyan-500" />} onClick={() => handleAction('check')} />
                         <ActionButton label="植替え" icon={<Flower2 size={24} strokeWidth={1.5} className="text-green-500" />} onClick={() => handleAction('repot')} />
                     </div>
                 </div>

                 {/* Timeline */}
                 <div>
                     <h3 className="font-bold text-slate-800 mb-4">育成ログ</h3>
                     <div className="space-y-4 border-l-2 border-slate-100 ml-2 pl-6 relative">
                         {logs.map(log => (
                             <div key={log.id} className="relative">
                                 <div className={`absolute -left-[31px] top-1 w-4 h-4 rounded-full border-2 border-white ${
                                     log.type === 'water' ? 'bg-blue-300' : log.type === 'fertilize' ? 'bg-orange-300' : 'bg-emerald-300'
                                 }`}></div>
                                 <p className="text-xs text-slate-400 mb-1">
                                     {new Date(log.date).toLocaleString('ja-JP', { month: 'short', day: 'numeric', hour: '2-digit', minute:'2-digit' })}
                                 </p>
                                 <p className="text-slate-700 font-medium">
                                     {log.type === 'water' && 'たっぷりと水をあげました'}
                                     {log.type === 'fertilize' && '追肥を行いました'}
                                     {log.type === 'check' && '葉の状態をチェックしました'}
                                     {log.type === 'repot' && '植え替えを行いました'}
                                 </p>
                             </div>
                         ))}
                         {logs.length === 0 && <p className="text-slate-400 text-sm">まだ記録がありません</p>}
                     </div>
                 </div>

                 <button onClick={handleDelete} className="w-full mt-8 border border-red-200 text-red-500 py-3 rounded-xl flex items-center justify-center gap-2">
                     <Trash2 size={18} /> この植物を削除
                 </button>
             </div>
        </div>
    )
}

const ActionButton: React.FC<{ label: string, icon: React.ReactNode, onClick: () => void }> = ({ label, icon, onClick }) => (
    <button onClick={onClick} className="flex-shrink-0 bg-white/60 backdrop-blur-sm hover:bg-white/80 border border-slate-200/60 hover:border-emerald-300/60 rounded-2xl px-6 py-4 flex flex-col items-center gap-2 transition-all min-w-[80px]">
        <div className="text-emerald-600">
            {icon}
        </div>
        <span className="text-xs font-semibold text-green-900">{label}</span>
    </button>
)

// 6. Health Check Screen
const CheckScreen = () => {
    const [analyzing, setAnalyzing] = useState(false);
    const [result, setResult] = useState<DiagnosisResult | null>(null);
    const [image, setImage] = useState<string | null>(null);
    const [symptoms, setSymptoms] = useState<string[]>([]);
    const [fertilizerProducts, setFertilizerProducts] = useState<RakutenProduct[]>([]);
    const [soilProducts, setSoilProducts] = useState<RakutenProduct[]>([]);
    const [medicineProducts, setMedicineProducts] = useState<RakutenProduct[]>([]);
    const [loadingProducts, setLoadingProducts] = useState(false);

    // アマゾンアフィリエイトリンク生成関数
    const getAmazonAffiliateLink = (keyword: string): string => {
        const encodedKeyword = encodeURIComponent(keyword);
        return `https://www.amazon.co.jp/s?k=${encodedKeyword}&__mk_ja_JP=%E3%82%AB%E3%82%BF%E3%82%AB%E3%83%8A&crid=NBZW6UD3L6D1&sprefix=${encodedKeyword}%2Caps%2C172&linkCode=ll2&tag=saboten0ce-22&linkId=455e4c312ce0c0977d8bb661b1c14947&language=ja_JP&ref_=as_li_ss_tl`;
    };

    // 楽天検索リンク生成関数
    const getRakutenSearchLink = (keyword: string): string => {
        const encodedKeyword = encodeURIComponent(keyword);
        return `https://search.rakuten.co.jp/search/mall/${encodedKeyword}/`;
    };

    const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        if(e.target.files?.[0]) {
            setImage(URL.createObjectURL(e.target.files[0]));
            setResult(null);
        }
    }

    const toggleSymptom = (s: string) => {
        setSymptoms(prev => prev.includes(s) ? prev.filter(x => x !== s) : [...prev, s]);
    }

    const analyze = async () => {
        if (!image) return;
        setAnalyzing(true);
        const res = await AI.diagnosePlantAI({} as File, symptoms);
        setResult(res);
        setAnalyzing(false);
        
        // 診断結果に応じて必要な商品を取得
        await fetchRecommendedProducts(res.status, symptoms);
    }

    const fetchRecommendedProducts = async (status: 'healthy' | 'warning' | 'danger', symptoms: string[]) => {
        setLoadingProducts(true);
        try {
            const { searchRakutenProducts } = await import('./services/rakutenService');
            
            // 肥料は常に取得
            const fertilizers = await searchRakutenProducts('観葉植物 肥料', 3);
            setFertilizerProducts(fertilizers);
            
            await new Promise(resolve => setTimeout(resolve, 1000));
            
            // 土も常に取得
            const soils = await searchRakutenProducts('観葉植物 土 培養土', 3);
            setSoilProducts(soils);
            
            // 警告や危険な状態の場合は薬剤も取得
            if (status === 'warning' || status === 'danger' || symptoms.length > 0) {
                await new Promise(resolve => setTimeout(resolve, 1000));
                
                // 症状に応じた薬剤を検索
                let medicineKeyword = '観葉植物 薬剤';
                if (symptoms.includes('bugs')) {
                    medicineKeyword = '観葉植物 殺虫剤';
                } else if (symptoms.includes('spots') || symptoms.includes('leaves_yellow')) {
                    medicineKeyword = '観葉植物 殺菌剤';
                } else if (symptoms.includes('withered') || symptoms.includes('drooping')) {
                    medicineKeyword = '観葉植物 活力剤';
                }
                
                const medicines = await searchRakutenProducts(medicineKeyword, 3);
                setMedicineProducts(medicines);
            } else {
                setMedicineProducts([]);
            }
        } catch (error) {
            console.error('おすすめ商品取得エラー:', error);
        } finally {
            setLoadingProducts(false);
        }
    }

    return (
        <div className="min-h-screen bg-gradient-to-br from-amber-50 via-orange-50 to-red-50 p-6 h-full flex flex-col overflow-y-auto pb-20">
            <h1 className="text-3xl font-bold text-slate-800 mb-6 mt-2">植物の状態チェック</h1>
            
            {!result ? (
                <div className="flex-1 overflow-y-auto space-y-6">
                    <div className="relative">
                        <div className="absolute inset-0 bg-gradient-to-br from-amber-100 to-orange-100 rounded-3xl blur-xl opacity-50 -z-10" />
                        <div className="relative bg-white/70 backdrop-blur-xl rounded-3xl p-6 border border-white/30 shadow-lg text-center">
                        {image ? (
                            <img src={image} className="w-full h-48 object-cover rounded-xl mb-4" />
                        ) : (
                            <label className="block w-full h-48 bg-slate-50 border-2 border-dashed border-slate-200 rounded-xl flex items-center justify-center cursor-pointer">
                                <span className="text-slate-400 font-bold flex flex-col items-center">
                                    <Camera size={32} className="mb-2"/> 写真をアップロード
                                </span>
                                <input type="file" onChange={handleUpload} className="hidden" />
                            </label>
                        )}
                        
                        <div className="mt-6 text-left">
                            <h3 className="font-bold text-slate-700 mb-3">気になる症状は？</h3>
                            <div className="flex flex-wrap gap-2">
                                {['leaves_yellow', 'withered', 'spots', 'bugs', 'drooping'].map(s => {
                                    const labels: Record<string,string> = {leaves_yellow: '葉が黄色い', withered: '枯れている', spots: '斑点がある', bugs: '虫がいる', drooping: '元気がない'};
                                    return (
                                        <button 
                                            key={s}
                                            onClick={() => toggleSymptom(s)}
                                            className={`px-3 py-2 rounded-lg text-sm font-bold border ${symptoms.includes(s) ? 'bg-emerald-500 text-white border-emerald-500' : 'bg-white text-slate-500 border-slate-200'}`}
                                        >
                                            {labels[s]}
                                        </button>
                                    )
                                })}
                            </div>
                        </div>
                        </div>
                    </div>

                    <button 
                        onClick={analyze} 
                        disabled={!image || analyzing}
                        className="w-full bg-slate-800 text-white font-bold py-4 rounded-xl disabled:opacity-50 flex justify-center items-center gap-2"
                    >
                        {analyzing ? 'AIが診断中...' : '診断する'}
                        {!analyzing && <Stethoscope size={18} strokeWidth={1.5} />}
                    </button>
                </div>
            ) : (
                <div className="animate-slide-up flex-1 flex flex-col space-y-6">
                    {/* 診断結果セクション */}
                    <div className="relative">
                        <div className={`absolute inset-0 rounded-3xl blur-xl opacity-50 -z-10 ${
                            result.status === 'healthy' ? 'bg-gradient-to-br from-emerald-100 to-green-100' : 
                            result.status === 'warning' ? 'bg-gradient-to-br from-yellow-100 to-amber-100' : 
                            'bg-gradient-to-br from-red-100 to-rose-100'
                        }`} />
                        <div className={`relative rounded-3xl p-6 border-l-8 backdrop-blur-xl ${
                            result.status === 'healthy' ? 'bg-white/70 border-emerald-500 border border-white/30 shadow-lg' : 
                            result.status === 'warning' ? 'bg-white/70 border-yellow-500 border border-white/30 shadow-lg' : 
                            'bg-white/70 border-red-500 border border-white/30 shadow-lg'
                        }`}>
                            <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
                                {result.status === 'healthy' && <CheckCircle className="text-emerald-500" size={24} strokeWidth={1.5} />}
                                {result.status === 'warning' && <AlertCircle className="text-yellow-500" size={24} strokeWidth={1.5} />}
                                {result.status === 'danger' && <AlertCircle className="text-red-500" size={24} strokeWidth={1.5} />}
                                診断結果
                            </h2>
                            <div className="bg-white/80 backdrop-blur-sm rounded-2xl p-4 border border-white/40">
                                <h3 className="text-lg font-bold mb-2">{result.title}</h3>
                                <p className="text-slate-600 leading-relaxed text-sm">
                                    {result.advice}
                                </p>
                            </div>
                        </div>
                    </div>
                    
                    {/* おすすめ商品セクション */}
                    {(fertilizerProducts.length > 0 || soilProducts.length > 0 || medicineProducts.length > 0) && (
                        <div className="relative">
                            <div className="absolute inset-0 bg-gradient-to-br from-emerald-100 to-teal-100 rounded-3xl blur-xl opacity-50 -z-10" />
                            <div className="relative bg-white/70 backdrop-blur-xl rounded-3xl p-6 border border-white/30 shadow-lg">
                                <h3 className="text-xl font-bold mb-4 text-slate-800 flex items-center gap-2">
                                    <Sparkles className="text-emerald-500" size={24} strokeWidth={1.5} />
                                    おすすめのアイテム
                                </h3>
                                <div className="space-y-4">
                                    {/* 肥料 */}
                                    {fertilizerProducts.length > 0 && (
                                        <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-sm border border-slate-200/50 overflow-hidden">
                                            <div className="p-4">
                                                <h4 className="text-sm font-bold text-slate-700 mb-2 flex items-center gap-2">
                                                    <Sprout className="text-orange-500" size={16} strokeWidth={1.5} />
                                                    肥料
                                                </h4>
                                                <p className="text-xs text-slate-600 mb-3 bg-orange-50 p-2 rounded-lg border border-orange-100">
                                                    {result.status === 'healthy' 
                                                        ? '健康な状態を維持するために、定期的な肥料の使用がおすすめです。'
                                                        : result.status === 'warning' || symptoms.includes('leaves_yellow')
                                                        ? '葉が黄色い場合は、栄養不足の可能性があります。肥料を使用するのがおすすめです。'
                                                        : '植物の成長をサポートするために、肥料を使用するのがおすすめです。'
                                                    }
                                                </p>
                                                <div className="grid grid-cols-3 gap-2">
                                                    {fertilizerProducts.map((product, i) => (
                                                        <a
                                                            key={i}
                                                            href={product.affiliateUrl}
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                            className="bg-white rounded-lg overflow-hidden border border-slate-200 hover:shadow-lg transition-shadow"
                                                        >
                                                            {product.imageUrl && (
                                                                <div className="relative w-full pb-[100%] bg-slate-100">
                                                                    <img
                                                                        src={product.imageUrl}
                                                                        alt={product.itemName}
                                                                        className="absolute inset-0 w-full h-full object-cover"
                                                                        onError={(e) => {
                                                                            e.currentTarget.style.display = 'none';
                                                                        }}
                                                                    />
                                                                </div>
                                                            )}
                                                            <div className="p-2">
                                                                <p className="text-xs text-slate-700 line-clamp-2 mb-1 h-8">
                                                                    {product.itemName}
                                                                </p>
                                                                <p className="text-sm font-bold text-rose-600">
                                                                    ¥{product.itemPrice.toLocaleString()}
                                                                </p>
                                                            </div>
                                                        </a>
                                                    ))}
                                                </div>
                                                {/* 購入バナー */}
                                                <div className="flex gap-2 mt-3">
                                                    <a
                                                        href={getRakutenSearchLink('観葉植物 肥料')}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="flex-1 bg-gradient-to-r from-rose-500 to-pink-500 hover:from-rose-600 hover:to-pink-600 text-white text-center font-bold py-2.5 px-4 rounded-lg transition duration-200 shadow-md text-sm flex items-center justify-center gap-2"
                                                    >
                                                        <ShoppingCart size={16} strokeWidth={1.5} className="inline mr-1" />
                                                        楽天で購入
                                                    </a>
                                                    <a
                                                        href={getAmazonAffiliateLink('観葉植物 肥料')}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="flex-1 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white text-center font-bold py-2.5 px-4 rounded-lg transition duration-200 shadow-md text-sm flex items-center justify-center gap-2"
                                                    >
                                                        <Package size={16} strokeWidth={1.5} className="inline mr-1" />
                                                        アマゾンで購入
                                                    </a>
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                    
                                    {/* 土 */}
                                    {soilProducts.length > 0 && (
                                        <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-sm border border-slate-200/50 overflow-hidden">
                                            <div className="p-4">
                                                <h4 className="text-sm font-bold text-slate-700 mb-2 flex items-center gap-2">
                                                    <Flower2 className="text-green-500" size={16} strokeWidth={1.5} />
                                                    土・培養土
                                                </h4>
                                                <p className="text-xs text-slate-600 mb-3 bg-green-50 p-2 rounded-lg border border-green-100">
                                                    {result.status === 'healthy'
                                                        ? '現在の土が良好な状態でも、定期的な土の交換がおすすめです。'
                                                        : result.status === 'warning' || result.status === 'danger'
                                                        ? '植物の状態が良くない場合は、土を交換するのがおすすめです。新しい土で根の状態を改善できます。'
                                                        : '観葉植物用の培養土に変更するのがおすすめです。'
                                                    }
                                                </p>
                                                <div className="grid grid-cols-3 gap-2">
                                                    {soilProducts.map((product, i) => (
                                                        <a
                                                            key={i}
                                                            href={product.affiliateUrl}
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                            className="bg-white rounded-lg overflow-hidden border border-slate-200 hover:shadow-lg transition-shadow"
                                                        >
                                                            {product.imageUrl && (
                                                                <div className="relative w-full pb-[100%] bg-slate-100">
                                                                    <img
                                                                        src={product.imageUrl}
                                                                        alt={product.itemName}
                                                                        className="absolute inset-0 w-full h-full object-cover"
                                                                        onError={(e) => {
                                                                            e.currentTarget.style.display = 'none';
                                                                        }}
                                                                    />
                                                                </div>
                                                            )}
                                                            <div className="p-2">
                                                                <p className="text-xs text-slate-700 line-clamp-2 mb-1 h-8">
                                                                    {product.itemName}
                                                                </p>
                                                                <p className="text-sm font-bold text-rose-600">
                                                                    ¥{product.itemPrice.toLocaleString()}
                                                                </p>
                                                            </div>
                                                        </a>
                                                    ))}
                                                </div>
                                                {/* 購入バナー */}
                                                <div className="flex gap-2 mt-3">
                                                    <a
                                                        href={getRakutenSearchLink('観葉植物 土 培養土')}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="flex-1 bg-gradient-to-r from-rose-500 to-pink-500 hover:from-rose-600 hover:to-pink-600 text-white text-center font-bold py-2.5 px-4 rounded-lg transition duration-200 shadow-md text-sm flex items-center justify-center gap-2"
                                                    >
                                                        <ShoppingCart size={16} strokeWidth={1.5} className="inline mr-1" />
                                                        楽天で購入
                                                    </a>
                                                    <a
                                                        href={getAmazonAffiliateLink('観葉植物 土 培養土')}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="flex-1 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white text-center font-bold py-2.5 px-4 rounded-lg transition duration-200 shadow-md text-sm flex items-center justify-center gap-2"
                                                    >
                                                        <Package size={16} strokeWidth={1.5} className="inline mr-1" />
                                                        アマゾンで購入
                                                    </a>
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                    
                                    {/* 薬剤・活力剤 */}
                                    {medicineProducts.length > 0 && (
                                        <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-sm border border-slate-200/50 overflow-hidden">
                                            <div className="p-4">
                                                <h4 className="text-sm font-bold text-slate-700 mb-2 flex items-center gap-2">
                                                    <AlertCircle className="text-red-500" size={16} strokeWidth={1.5} />
                                                    {symptoms.includes('bugs') ? '殺虫剤' : symptoms.includes('spots') || symptoms.includes('leaves_yellow') ? '殺菌剤' : '活力剤'}
                                                </h4>
                                                <p className="text-xs text-slate-600 mb-3 bg-red-50 p-2 rounded-lg border border-red-100">
                                                    {symptoms.includes('bugs')
                                                        ? '虫がいる場合は、殺虫剤を使用するのがおすすめです。早期の対処が重要です。'
                                                        : symptoms.includes('spots')
                                                        ? '斑点がある場合は、病気の可能性があります。殺菌剤を使用するのがおすすめです。'
                                                        : symptoms.includes('leaves_yellow')
                                                        ? '葉が黄色い場合は、病気の可能性があります。殺菌剤を使用するのがおすすめです。'
                                                        : symptoms.includes('withered') || symptoms.includes('drooping')
                                                        ? '植物が弱っている場合は、活力剤を使用するのがおすすめです。植物の回復をサポートします。'
                                                        : result.status === 'warning' || result.status === 'danger'
                                                        ? '植物の状態が良くない場合は、活力剤を使用するのがおすすめです。'
                                                        : '植物の健康をサポートするために、活力剤を使用するのがおすすめです。'
                                                    }
                                                </p>
                                                <div className="grid grid-cols-3 gap-2">
                                                    {medicineProducts.map((product, i) => (
                                                        <a
                                                            key={i}
                                                            href={product.affiliateUrl}
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                            className="bg-white rounded-lg overflow-hidden border border-slate-200 hover:shadow-lg transition-shadow"
                                                        >
                                                            {product.imageUrl && (
                                                                <div className="relative w-full pb-[100%] bg-slate-100">
                                                                    <img
                                                                        src={product.imageUrl}
                                                                        alt={product.itemName}
                                                                        className="absolute inset-0 w-full h-full object-cover"
                                                                        onError={(e) => {
                                                                            e.currentTarget.style.display = 'none';
                                                                        }}
                                                                    />
                                                                </div>
                                                            )}
                                                            <div className="p-2">
                                                                <p className="text-xs text-slate-700 line-clamp-2 mb-1 h-8">
                                                                    {product.itemName}
                                                                </p>
                                                                <p className="text-sm font-bold text-rose-600">
                                                                    ¥{product.itemPrice.toLocaleString()}
                                                                </p>
                                                            </div>
                                                        </a>
                                                    ))}
                                                </div>
                                                {/* 購入バナー */}
                                                <div className="flex gap-2 mt-3">
                                                    <a
                                                        href={getRakutenSearchLink(
                                                            symptoms.includes('bugs') ? '観葉植物 殺虫剤' : 
                                                            symptoms.includes('spots') || symptoms.includes('leaves_yellow') ? '観葉植物 殺菌剤' : 
                                                            '観葉植物 活力剤'
                                                        )}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="flex-1 bg-gradient-to-r from-rose-500 to-pink-500 hover:from-rose-600 hover:to-pink-600 text-white text-center font-bold py-2.5 px-4 rounded-lg transition duration-200 shadow-md text-sm flex items-center justify-center gap-2"
                                                    >
                                                        <ShoppingCart size={16} strokeWidth={1.5} className="inline mr-1" />
                                                        楽天で購入
                                                    </a>
                                                    <a
                                                        href={getAmazonAffiliateLink(
                                                            symptoms.includes('bugs') ? '観葉植物 殺虫剤' : 
                                                            symptoms.includes('spots') || symptoms.includes('leaves_yellow') ? '観葉植物 殺菌剤' : 
                                                            '観葉植物 活力剤'
                                                        )}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="flex-1 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white text-center font-bold py-2.5 px-4 rounded-lg transition duration-200 shadow-md text-sm flex items-center justify-center gap-2"
                                                    >
                                                        <Package size={16} strokeWidth={1.5} className="inline mr-1" />
                                                        アマゾンで購入
                                                    </a>
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                    
                                    {loadingProducts && (
                                        <div className="text-center py-4 text-slate-400 text-sm">
                                            おすすめ商品を読み込み中...
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                        )}

                    <button 
                        onClick={() => {
                            setResult(null); 
                            setImage(null); 
                            setSymptoms([]);
                            setFertilizerProducts([]);
                            setSoilProducts([]);
                            setMedicineProducts([]);
                        }} 
                        className="mt-auto w-full border border-slate-300 py-4 rounded-xl font-bold text-slate-600"
                    >
                        別の写真を診断
                    </button>
                </div>
            )}
        </div>
    );
};

// 7. Recommend Screen
const RecommendScreen: React.FC<{ userPrefs: OnboardingAnswers | null }> = ({ userPrefs }) => {
    const [diagnosisResult, setDiagnosisResult] = useState<PlantDiagnosisResult | null>(null);
    const [plants, setPlants] = useState<PlantInfo[]>([]);
    const [loading, setLoading] = useState(false);
    const [rakutenProducts, setRakutenProducts] = useState<Record<string, RakutenProduct[]>>({});
    const [fertilizerProducts, setFertilizerProducts] = useState<RakutenProduct[]>([]);
    const [soilProducts, setSoilProducts] = useState<RakutenProduct[]>([]);
    const [otherProducts, setOtherProducts] = useState<RakutenProduct[]>([]);

    // アマゾンアフィリエイトリンク生成関数
    const getAmazonAffiliateLink = (keyword: string): string => {
        const encodedKeyword = encodeURIComponent(keyword);
        return `https://www.amazon.co.jp/s?k=${encodedKeyword}&__mk_ja_JP=%E3%82%AB%E3%82%BF%E3%82%AB%E3%83%8A&crid=NBZW6UD3L6D1&sprefix=${encodedKeyword}%2Caps%2C172&linkCode=ll2&tag=saboten0ce-22&linkId=455e4c312ce0c0977d8bb661b1c14947&language=ja_JP&ref_=as_li_ss_tl`;
    };

    // 楽天検索リンク生成関数
    const getRakutenSearchLink = (keyword: string): string => {
        const encodedKeyword = encodeURIComponent(keyword);
        return `https://search.rakuten.co.jp/search/mall/${encodedKeyword}/`;
    };

    // 日照レベルの説明とカラー定義
    const SunlightLevelDescriptions: Record<string, string> = {
        strong: "日光をたっぷり浴びられる環境です。日当たりが大好きな植物を育てるのに最適！",
        moderate: "適度な明るさがある環境です。多くの観葉植物が元気に育ちます。",
        weak: "やや暗めの環境です。耐陰性のある植物を選びましょう。",
        "almost-none": "日光がほとんど届かない環境です。低光量に強い植物か、育成ライトの使用を検討してください。",
    };

    const SunlightLevelColors: Record<string, { bg: string; text: string; border: string }> = {
        strong: { bg: "bg-gradient-to-br from-amber-100 to-orange-100", text: "text-orange-800", border: "border-orange-300" },
        moderate: { bg: "bg-gradient-to-br from-emerald-100 to-teal-100", text: "text-emerald-800", border: "border-emerald-300" },
        weak: { bg: "bg-gradient-to-br from-teal-100 to-cyan-100", text: "text-teal-800", border: "border-teal-300" },
        "almost-none": { bg: "bg-gradient-to-br from-stone-100 to-neutral-100", text: "text-stone-800", border: "border-stone-300" },
    };

    useEffect(() => {
        const loadPlants = () => {
            if (!userPrefs || !userPrefs.sunlightScore) return;
            setLoading(true);
            
            // 診断エンジンから推奨植物を取得
            const result = diagnose({
                direction: userPrefs.direction,
                windowSize: userPrefs.windowSize,
                distanceFromWindow: userPrefs.distanceFromWindow,
                hasObstruction: userPrefs.hasObstruction,
            });
            
            setDiagnosisResult(result);
            setPlants(result.recommendedPlants);
            setLoading(false);
        };
        loadPlants();
    }, [userPrefs]);

    // 植物が読み込まれたら楽天商品を順次取得
    useEffect(() => {
        if (plants.length === 0) return;

        const fetchProductsSequentially = async () => {
            // 最初に3件だけ表示（レート制限対策）
            const initialCount = Math.min(3, plants.length);
            
            // 最初の3件を取得
            for (let i = 0; i < initialCount; i++) {
                const plant = plants[i];
                const keyword = plant.searchKeyword || `観葉植物 ${plant.name}`;
                
                try {
                    const { searchRakutenProducts } = await import('./services/rakutenService');
                    const products = await searchRakutenProducts(keyword);
                    
                    // 取得するたびに即座に表示
                    setRakutenProducts(prev => ({
                        ...prev,
                        [plant.name]: products
                    }));
                } catch (error) {
                    console.error(`商品取得エラー (${plant.name}):`, error);
                    setRakutenProducts(prev => ({
                        ...prev,
                        [plant.name]: []
                    }));
                }
                
                // レート制限対策：1秒待機（最後以外）
                if (i < initialCount - 1) {
                    await new Promise(resolve => setTimeout(resolve, 1000));
                }
            }
            
            // 残りの植物を順次取得
            for (let i = initialCount; i < plants.length; i++) {
                const plant = plants[i];
                const keyword = plant.searchKeyword || `観葉植物 ${plant.name}`;
                
                // 追加の待機時間
                await new Promise(resolve => setTimeout(resolve, 1000));
                
                try {
                    const { searchRakutenProducts } = await import('./services/rakutenService');
                    const products = await searchRakutenProducts(keyword);
                    
                    setRakutenProducts(prev => ({
                        ...prev,
                        [plant.name]: products
                    }));
                } catch (error) {
                    console.error(`商品取得エラー (${plant.name}):`, error);
                    setRakutenProducts(prev => ({
                        ...prev,
                        [plant.name]: []
                    }));
                }
            }
        };

        // 初期化：診断結果が変わったら商品データをクリア
        setRakutenProducts({});
        fetchProductsSequentially();
    }, [plants]);

    // 肥料・土・その他の商品を取得
    useEffect(() => {
        if (!userPrefs) return;

        const fetchCareProducts = async () => {
            try {
                const { searchRakutenProducts } = await import('./services/rakutenService');
                
                // 肥料を検索
                const fertilizers = await searchRakutenProducts('観葉植物 肥料', 3);
                setFertilizerProducts(fertilizers);
                
                // 1秒待機
                await new Promise(resolve => setTimeout(resolve, 1000));
                
                // 土を検索
                const soils = await searchRakutenProducts('観葉植物 土 培養土', 3);
                setSoilProducts(soils);
                
                // 1秒待機
                await new Promise(resolve => setTimeout(resolve, 1000));
                
                // その他（鉢・ジョウロなど）を検索
                const others = await searchRakutenProducts('観葉植物 鉢 プランター', 3);
                setOtherProducts(others);
            } catch (error) {
                console.error('おすすめ商品取得エラー:', error);
            }
        };

        fetchCareProducts();
    }, [userPrefs]);

    if (!userPrefs) {
        return (
             <div className="p-6 h-full flex flex-col items-center justify-center text-center">
                 <div className="bg-emerald-50 p-6 rounded-full mb-4">
                     <Sparkles className="text-emerald-500 w-12 h-12" strokeWidth={1.5} />
                 </div>
                 <h2 className="text-xl font-bold text-slate-800 mb-2">おすすめ診断</h2>
                 <p className="text-slate-500 mb-6">環境やライフスタイルに合わせた<br/>おすすめの植物を提案します。</p>
                 <button 
                    onClick={() => {
                        // In a real app, open onboarding again or a settings modal
                        alert('設定画面から環境設定を行ってください（モック）')
                    }} 
                    className="bg-emerald-500 text-white font-bold py-3 px-8 rounded-xl"
                 >
                     診断を始める
                 </button>
             </div>
        )
    }

    // 日照レベルのラベル取得
    const getSunlightLabel = (level?: string) => {
        if (!level) return '不明';
        const labels: Record<string, string> = {
            'strong': '強い',
            'moderate': '普通',
            'weak': '弱い',
            'almost-none': 'ほぼなし',
        };
        return labels[level] || '不明';
    };

    // 方角のラベル取得
    const getDirectionLabel = (dir?: string) => {
        if (!dir) return '';
        const labels: Record<string, string> = {
            'north': '北',
            'east': '東',
            'south': '南',
            'west': '西',
        };
        return labels[dir] || '';
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-purple-50 via-pink-50 to-rose-50 p-6 h-full flex flex-col overflow-y-auto pb-20">
            <h1 className="text-3xl font-bold text-slate-800 mb-2 mt-2">あなたのお部屋にぴったりな植物</h1>
            <p className="text-sm text-slate-600 mb-6">あなたの環境に最適な植物を提案します！</p>
            
            {loading ? (
                 <div className="flex-1 flex flex-col items-center justify-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-500 mb-4"></div>
                    <p className="font-bold text-slate-600">AIが選定中...</p>
                </div>
            ) : !diagnosisResult ? (
                <div className="flex-1 flex flex-col items-center justify-center text-center">
                    <p className="text-slate-400">診断結果を読み込み中...</p>
                </div>
            ) : (
                <div className="flex-1 overflow-y-auto pb-20 space-y-4">
                    {/* 1. 日照レベルとその説明 */}
                    <div className={`relative p-6 rounded-3xl border-2 ${SunlightLevelColors[diagnosisResult.sunlightLevel]?.bg || 'bg-gradient-to-br from-emerald-100 to-teal-100'} ${SunlightLevelColors[diagnosisResult.sunlightLevel]?.border || 'border-emerald-300'}`}>
                        <div className="flex items-center justify-between mb-2">
                            <h3 className="text-lg font-semibold text-slate-700">
                                日照レベル
                            </h3>
                            <div className="text-3xl font-bold">
                                {diagnosisResult.sunlightScore}
                                <span className="text-lg font-normal text-slate-600">
                                    /100
                                </span>
                            </div>
                        </div>
                        <div className={`text-3xl font-bold mb-2 ${SunlightLevelColors[diagnosisResult.sunlightLevel]?.text || 'text-emerald-800'}`}>
                            {getSunlightLabel(diagnosisResult.sunlightLevel)}
                        </div>
                        <p className="text-slate-700">
                            {SunlightLevelDescriptions[diagnosisResult.sunlightLevel] || ''}
                        </p>
                    </div>

                    {/* 2. アドバイス */}
                    <div className={`relative p-5 rounded-2xl border-2 ${SunlightLevelColors[diagnosisResult.sunlightLevel]?.bg || 'bg-gradient-to-br from-emerald-100 to-teal-100'} ${SunlightLevelColors[diagnosisResult.sunlightLevel]?.border || 'border-emerald-300'}`}>
                        <h3 className={`text-lg font-bold mb-3 flex items-center ${SunlightLevelColors[diagnosisResult.sunlightLevel]?.text || 'text-emerald-800'}`}>
                            <Lightbulb size={20} strokeWidth={1.5} className="mr-2" />
                            アドバイス
                        </h3>
                        <div className="text-sm text-slate-700 whitespace-pre-line leading-relaxed">
                            {diagnosisResult.advice}
                        </div>
                    </div>

                    {/* 3. おすすめの植物 */}
                    <div className="relative">
                        <div className="absolute inset-0 bg-gradient-to-br from-emerald-100 to-teal-100 rounded-3xl blur-xl opacity-50 -z-10" />
                        <div className="relative bg-white/70 backdrop-blur-xl rounded-3xl p-5 border border-white/30 shadow-lg">
                            <h3 className="text-xl font-bold mb-4 text-slate-800">
                                <Leaf size={24} strokeWidth={1.5} className="inline mr-2" />
                                おすすめの植物
                            </h3>

                            {plants.length === 0 ? (
                                <div className="bg-white/80 backdrop-blur-sm rounded-2xl p-4 border border-slate-200/50 text-center">
                                    <p className="text-slate-400">おすすめの植物が見つかりませんでした</p>
                                </div>
                            ) : (
                                <div className="space-y-4">
                                    {plants.map((plant, index) => (
                                        <div key={index} className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-sm border border-slate-200/50 overflow-hidden">
                            <div className="p-4">
                                <div className="flex justify-between items-start mb-2">
                                        <h3 className="text-lg font-bold text-slate-800">{plant.name}</h3>
                                        <span className={`text-xs font-bold px-2 py-1 rounded ${
                                            plant.careLevel === 'easy' 
                                            ? 'bg-emerald-100 text-emerald-700' 
                                            : 'bg-amber-100 text-amber-700'
                                        }`}>
                                            {plant.careLevel === 'easy' ? '初心者向け' : '中級者向け'}
                                        </span>
                                </div>
                                    
                                    {/* 説明文 */}
                                    <p className="text-slate-600 text-sm mb-3">{plant.description}</p>
                                    
                                    {/* 花言葉 */}
                                    {plant.flowerLanguage && (
                                        <p className="text-xs text-slate-500 italic mb-2">
                                            花言葉：{plant.flowerLanguage}
                                        </p>
                                    )}
                                    
                                    {/* 品種例 */}
                                    {plant.examples && plant.examples.length > 0 && (
                                        <div className="flex flex-wrap gap-2 mb-3">
                                            {plant.examples.map((example, i) => (
                                                <span
                                                    key={i}
                                                    className="px-2 py-1 bg-slate-50 text-slate-700 rounded text-xs border border-slate-200"
                                                >
                                                    {example}
                                                </span>
                                            ))}
                                </div>
                                    )}
                                    
                                    {/* 水やり頻度 */}
                                    <div className="flex items-center gap-2 text-xs mb-3">
                                        <Droplets size={14} strokeWidth={1.5} className="text-blue-500" />
                                        <span className="text-slate-600">水やり: {plant.wateringFrequency}</span>
                            </div>
                                    
                                    {/* 楽天商品表示 */}
                                    {rakutenProducts[plant.name] && rakutenProducts[plant.name].length > 0 && (
                                        <div className="mb-3">
                                            <p className="text-xs font-semibold text-slate-600 mb-2">
                                                <ShoppingBag size={16} strokeWidth={1.5} className="inline mr-1" />
                                                おすすめ商品
                                            </p>
                                            <div className="grid grid-cols-3 gap-2">
                                                {rakutenProducts[plant.name].slice(0, 3).map((product, i) => (
                                                    <a
                                                        key={i}
                                                        href={product.affiliateUrl}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="bg-white rounded-lg overflow-hidden border border-slate-200 hover:shadow-lg transition-shadow"
                                                    >
                                                        {product.imageUrl && (
                                                            <div className="relative w-full pb-[100%] bg-slate-100">
                                                                <img
                                                                    src={product.imageUrl}
                                                                    alt={product.itemName}
                                                                    className="absolute inset-0 w-full h-full object-cover"
                                                                    onError={(e) => {
                                                                        e.currentTarget.style.display = 'none';
                                                                    }}
                                                                />
                        </div>
                                                        )}
                                                        <div className="p-2">
                                                            <p className="text-xs text-slate-700 line-clamp-2 mb-1 h-8">
                                                                {product.itemName}
                                                            </p>
                                                            <p className="text-sm font-bold text-rose-600">
                                                                ¥{product.itemPrice.toLocaleString()}
                                                            </p>
                                                            {product.reviewCount && product.reviewCount > 0 && (
                                                                <div className="flex items-center mt-1">
                                                                    <span className="text-xs text-amber-500">⭐</span>
                                                                    <span className="text-xs text-slate-600 ml-1">
                                                                        {product.reviewAverage?.toFixed(1)} ({product.reviewCount})
                                                                    </span>
                                                                </div>
                                                            )}
                                                            <p className="text-xs text-slate-500 truncate mt-1">
                                                                {product.shopName}
                                                            </p>
                                                        </div>
                                                    </a>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                    
                                    {/* アクションボタン */}
                                    <div className="flex gap-2">
                                        <button
                                            onClick={() => window.open(`https://www.google.com/search?q=${encodeURIComponent(plant.name + ' 育て方')}`, '_blank')}
                                            className="flex-1 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white text-center font-semibold py-2 px-4 rounded-lg transition duration-200 shadow-md text-sm"
                                        >
                                            <BookOpen size={16} strokeWidth={1.5} className="inline mr-1" />
                                            詳しい育て方を見る
                                        </button>
                                        {plant.affiliateUrl && (
                                            <a
                                                href={plant.affiliateUrl}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="flex-1 bg-gradient-to-r from-rose-500 to-pink-500 hover:from-rose-600 hover:to-pink-600 text-white text-center font-semibold py-2 px-4 rounded-lg transition duration-200 shadow-md text-sm"
                                            >
                                                <ShoppingCart size={16} strokeWidth={1.5} className="inline mr-1" />
                                                楽天で購入
                                            </a>
                                        )}
                                    </div>
                                </div>
                            </div>
                                ))}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* 4. それ以外のおすすめ */}
                    <div className="relative mt-6">
                        <div className="absolute inset-0 bg-gradient-to-br from-purple-100 to-pink-100 rounded-3xl blur-xl opacity-50 -z-10" />
                        <div className="relative bg-white/70 backdrop-blur-xl rounded-3xl p-5 border border-white/30 shadow-lg">
                            <h3 className="text-xl font-bold mb-4 text-slate-800">
                                <ShoppingBag size={24} strokeWidth={1.5} className="inline mr-2" />
                                その他のおすすめ
                            </h3>
                            <div className="space-y-4">
                                {/* 肥料のおすすめ */}
                                {fertilizerProducts.length > 0 && (
                                    <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-sm border border-slate-200/50 overflow-hidden">
                                <div className="p-4">
                                    <h3 className="text-lg font-bold text-slate-800 mb-3 flex items-center gap-2">
                                        <Sprout className="text-orange-500" size={20} strokeWidth={1.5} />
                                        おすすめの肥料
                                    </h3>
                                    <div className="grid grid-cols-3 gap-2">
                                        {fertilizerProducts.map((product, i) => (
                                            <a
                                                key={i}
                                                href={product.affiliateUrl}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="bg-white rounded-lg overflow-hidden border border-slate-200 hover:shadow-lg transition-shadow"
                                            >
                                                {product.imageUrl && (
                                                    <div className="relative w-full pb-[100%] bg-slate-100">
                                                        <img
                                                            src={product.imageUrl}
                                                            alt={product.itemName}
                                                            className="absolute inset-0 w-full h-full object-cover"
                                                            onError={(e) => {
                                                                e.currentTarget.style.display = 'none';
                                                            }}
                                                        />
                                                    </div>
                                                )}
                                                <div className="p-2">
                                                    <p className="text-xs text-slate-700 line-clamp-2 mb-1 h-8">
                                                        {product.itemName}
                                                    </p>
                                                    <p className="text-sm font-bold text-rose-600">
                                                        ¥{product.itemPrice.toLocaleString()}
                                                    </p>
                                                    {product.reviewCount && product.reviewCount > 0 && (
                                                        <div className="flex items-center mt-1">
                                                            <span className="text-xs text-amber-500">⭐</span>
                                                            <span className="text-xs text-slate-600 ml-1">
                                                                {product.reviewAverage?.toFixed(1)} ({product.reviewCount})
                                                            </span>
                                                        </div>
                                                    )}
                                                </div>
                                            </a>
                                        ))}
                                    </div>
                                    {/* 購入バナー */}
                                    <div className="flex gap-2 mt-3">
                                        <a
                                            href={getRakutenSearchLink('観葉植物 肥料')}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="flex-1 bg-gradient-to-r from-rose-500 to-pink-500 hover:from-rose-600 hover:to-pink-600 text-white text-center font-bold py-2.5 px-4 rounded-lg transition duration-200 shadow-md text-sm flex items-center justify-center gap-2"
                                        >
                                            <ShoppingCart size={16} strokeWidth={1.5} />
                                            楽天で購入
                                        </a>
                                        <a
                                            href={getAmazonAffiliateLink('観葉植物 肥料')}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="flex-1 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white text-center font-bold py-2.5 px-4 rounded-lg transition duration-200 shadow-md text-sm flex items-center justify-center gap-2"
                                        >
                                            <Package size={16} strokeWidth={1.5} />
                                            アマゾンで購入
                                        </a>
                                    </div>
                                </div>
                            </div>
                        )}

                                {/* 土のおすすめ */}
                                {soilProducts.length > 0 && (
                                    <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-sm border border-slate-200/50 overflow-hidden">
                                <div className="p-4">
                                    <h3 className="text-lg font-bold text-slate-800 mb-3 flex items-center gap-2">
                                        <Flower2 className="text-green-500" size={20} strokeWidth={1.5} />
                                        おすすめの土・培養土
                                    </h3>
                                    <div className="grid grid-cols-3 gap-2">
                                        {soilProducts.map((product, i) => (
                                            <a
                                                key={i}
                                                href={product.affiliateUrl}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="bg-white rounded-lg overflow-hidden border border-slate-200 hover:shadow-lg transition-shadow"
                                            >
                                                {product.imageUrl && (
                                                    <div className="relative w-full pb-[100%] bg-slate-100">
                                                        <img
                                                            src={product.imageUrl}
                                                            alt={product.itemName}
                                                            className="absolute inset-0 w-full h-full object-cover"
                                                            onError={(e) => {
                                                                e.currentTarget.style.display = 'none';
                                                            }}
                                                        />
                                                    </div>
                                                )}
                                                <div className="p-2">
                                                    <p className="text-xs text-slate-700 line-clamp-2 mb-1 h-8">
                                                        {product.itemName}
                                                    </p>
                                                    <p className="text-sm font-bold text-rose-600">
                                                        ¥{product.itemPrice.toLocaleString()}
                                                    </p>
                                                    {product.reviewCount && product.reviewCount > 0 && (
                                                        <div className="flex items-center mt-1">
                                                            <span className="text-xs text-amber-500">⭐</span>
                                                            <span className="text-xs text-slate-600 ml-1">
                                                                {product.reviewAverage?.toFixed(1)} ({product.reviewCount})
                                                            </span>
                                                        </div>
                                                    )}
                                                </div>
                                            </a>
                                        ))}
                                    </div>
                                    {/* 購入バナー */}
                                    <div className="flex gap-2 mt-3">
                                        <a
                                            href={getRakutenSearchLink('観葉植物 土 培養土')}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="flex-1 bg-gradient-to-r from-rose-500 to-pink-500 hover:from-rose-600 hover:to-pink-600 text-white text-center font-bold py-2.5 px-4 rounded-lg transition duration-200 shadow-md text-sm flex items-center justify-center gap-2"
                                        >
                                            <ShoppingCart size={16} strokeWidth={1.5} />
                                            楽天で購入
                                        </a>
                                        <a
                                            href={getAmazonAffiliateLink('観葉植物 土 培養土')}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="flex-1 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white text-center font-bold py-2.5 px-4 rounded-lg transition duration-200 shadow-md text-sm flex items-center justify-center gap-2"
                                        >
                                            <Package size={16} strokeWidth={1.5} />
                                            アマゾンで購入
                                        </a>
                                    </div>
                                </div>
                            </div>
                        )}

                                {/* その他のおすすめ（鉢・ジョウロなど） */}
                                {otherProducts.length > 0 && (
                                    <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-sm border border-slate-200/50 overflow-hidden">
                                        <div className="p-4">
                                            <h3 className="text-lg font-bold text-slate-800 mb-3 flex items-center gap-2">
                                                <Sparkles className="text-purple-500" size={20} strokeWidth={1.5} />
                                                その他のおすすめアイテム
                                            </h3>
                                    <div className="grid grid-cols-3 gap-2">
                                        {otherProducts.map((product, i) => (
                                            <a
                                                key={i}
                                                href={product.affiliateUrl}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="bg-white rounded-lg overflow-hidden border border-slate-200 hover:shadow-lg transition-shadow"
                                            >
                                                {product.imageUrl && (
                                                    <div className="relative w-full pb-[100%] bg-slate-100">
                                                        <img
                                                            src={product.imageUrl}
                                                            alt={product.itemName}
                                                            className="absolute inset-0 w-full h-full object-cover"
                                                            onError={(e) => {
                                                                e.currentTarget.style.display = 'none';
                                                            }}
                                                        />
                                                    </div>
                                                )}
                                                <div className="p-2">
                                                    <p className="text-xs text-slate-700 line-clamp-2 mb-1 h-8">
                                                        {product.itemName}
                                                    </p>
                                                    <p className="text-sm font-bold text-rose-600">
                                                        ¥{product.itemPrice.toLocaleString()}
                                                    </p>
                                                    {product.reviewCount && product.reviewCount > 0 && (
                                                        <div className="flex items-center mt-1">
                                                            <span className="text-xs text-amber-500">⭐</span>
                                                            <span className="text-xs text-slate-600 ml-1">
                                                                {product.reviewAverage?.toFixed(1)} ({product.reviewCount})
                                                            </span>
                                                        </div>
                                                    )}
                                                </div>
                                            </a>
                                        ))}
                                    </div>
                                    {/* 購入バナー */}
                                    <div className="flex gap-2 mt-3">
                                        <a
                                            href={getRakutenSearchLink('観葉植物 鉢 プランター')}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="flex-1 bg-gradient-to-r from-rose-500 to-pink-500 hover:from-rose-600 hover:to-pink-600 text-white text-center font-bold py-2.5 px-4 rounded-lg transition duration-200 shadow-md text-sm flex items-center justify-center gap-2"
                                        >
                                            <ShoppingCart size={16} strokeWidth={1.5} />
                                            楽天で購入
                                        </a>
                                            <a
                                                href={getAmazonAffiliateLink('観葉植物 鉢 プランター')}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="flex-1 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white text-center font-bold py-2.5 px-4 rounded-lg transition duration-200 shadow-md text-sm flex items-center justify-center gap-2"
                                            >
                                                <Package size={16} strokeWidth={1.5} />
                                                アマゾンで購入
                                            </a>
                                    </div>
                                </div>
                            </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

// 8. Settings Modal (Renamed from Screen, now modal style)
const SettingsScreen: React.FC<{ onClose: () => void }> = ({ onClose }) => {
    const [settings, setSettings] = useState(Storage.getSettings());

    const update = (key: keyof UserSettings, val: any) => {
        const next = { ...settings, [key]: val };
        setSettings(next);
        Storage.saveSettings(next);
    }

    return (
        <div className="fixed inset-0 z-[60] bg-slate-900/50 backdrop-blur-sm flex justify-center items-end sm:items-center p-0 sm:p-4 animate-fade-in">
             <div className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-3xl h-[85vh] flex flex-col animate-slide-up">
                <div className="flex justify-between items-center p-6 border-b border-slate-100">
                    <h2 className="text-xl font-bold text-slate-800">アプリ設定</h2>
                    <button onClick={onClose} className="p-2 bg-slate-100 rounded-full hover:bg-slate-200"><X size={20} /></button>
                </div>
                
                <div className="p-6 overflow-y-auto flex-1">
                    <section className="bg-slate-50 rounded-2xl p-4 mb-6">
                        <h3 className="font-bold text-slate-700 mb-4 border-b border-slate-200 pb-2">通知設定</h3>
                        <div className="space-y-6">
                            <div className="flex justify-between items-center">
                                <label className="text-sm font-bold text-slate-600">1日の最大通知数</label>
                                <select 
                                    value={settings.maxDailyNotifications} 
                                    onChange={e => update('maxDailyNotifications', Number(e.target.value))}
                                    className="bg-white border border-slate-200 rounded-lg p-2 text-sm"
                                >
                                    <option value={0}>OFF</option>
                                    <option value={1}>1回</option>
                                    <option value={3}>3回</option>
                                    <option value={5}>5回</option>
                                </select>
                            </div>

                            <div className="flex justify-between items-center">
                                <label className="text-sm font-bold text-slate-600">開始時間</label>
                                <input 
                                    type="time" 
                                    value={settings.notificationStartTime}
                                    onChange={e => update('notificationStartTime', e.target.value)}
                                    className="bg-white border border-slate-200 rounded-lg p-2 text-sm"
                                />
                            </div>

                            <div className="flex justify-between items-center">
                                <label className="text-sm font-bold text-slate-600">終了時間</label>
                                <input 
                                    type="time" 
                                    value={settings.notificationEndTime}
                                    onChange={e => update('notificationEndTime', e.target.value)}
                                    className="bg-white border border-slate-200 rounded-lg p-2 text-sm"
                                />
                            </div>
                        </div>
                    </section>

                    <section className="bg-slate-50 rounded-2xl p-4">
                        <h3 className="font-bold text-slate-700 mb-4 border-b border-slate-200 pb-2">データ管理</h3>
                        <button 
                            onClick={() => {
                                if(confirm('すべてのデータを削除しますか？この操作は取り消せません。')) {
                                    localStorage.clear();
                                    window.location.reload();
                                }
                            }}
                            className="text-red-500 font-bold text-sm flex items-center gap-2"
                        >
                            <Trash2 size={16} /> すべてのデータをリセット
                        </button>
                    </section>
                </div>
            </div>
        </div>
    );
};

export default App;
