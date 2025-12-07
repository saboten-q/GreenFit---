import React, { useState } from 'react';
import { OnboardingAnswers } from '../types';
import { ChevronRight, ChevronLeft, Sun, Droplets, Camera, Compass, Maximize2, Move, Building2 } from 'lucide-react';
import { diagnose, getSunlightLevelLabel } from '../services/diagnosisEngine';

interface OnboardingProps {
  onComplete: (answers: OnboardingAnswers) => void;
}

const Onboarding: React.FC<OnboardingProps> = ({ onComplete }) => {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<OnboardingAnswers>({
    direction: 'south',
    windowSize: 'medium',
    distanceFromWindow: 'near',
    hasObstruction: false,
  });

  const nextStep = () => {
    if (step < 5) {
      setStep(step + 1);
    } else {
      // 最終ステップで診断を実行
      const result = diagnose({
        direction: answers.direction,
        windowSize: answers.windowSize,
        distanceFromWindow: answers.distanceFromWindow,
        hasObstruction: answers.hasObstruction,
      });
      onComplete({
        ...answers,
        sunlightScore: result.sunlightScore,
        sunlightLevel: result.sunlightLevel,
      });
    }
  };

  const prevStep = () => {
    if (step > 0) {
      setStep(step - 1);
    }
  };

  const updateAnswer = (key: keyof OnboardingAnswers, value: any) => {
    setAnswers(prev => ({ ...prev, [key]: value }));
  };

  // 診断結果を計算（ステップ5で表示用）
  const diagnosisResult = step === 5 ? diagnose({
    direction: answers.direction,
    windowSize: answers.windowSize,
    distanceFromWindow: answers.distanceFromWindow,
    hasObstruction: answers.hasObstruction,
  }) : null;

  return (
    <div className="fixed inset-0 bg-emerald-50 z-[100] flex flex-col justify-center items-center p-6 text-center animate-fade-in">
      <div className="w-full max-w-md bg-white rounded-3xl shadow-xl p-8 flex flex-col min-h-[500px]">
        
        {/* Progress Dots */}
        <div className="flex justify-center gap-2 mb-8">
          {[0, 1, 2, 3, 4, 5].map(i => (
            <div key={i} className={`h-2 rounded-full transition-all duration-300 ${i === step ? 'w-8 bg-emerald-500' : 'w-2 bg-slate-200'}`} />
          ))}
        </div>

        <div className="flex-1 flex flex-col justify-center items-center">
          {/* 戻るボタン（ステップ1以降で表示） */}
          {step > 0 && (
            <button
              onClick={prevStep}
              className="absolute top-4 left-4 p-2 text-slate-500 hover:text-slate-800 transition-colors"
            >
              <ChevronLeft size={24} />
            </button>
          )}

          {/* ステップ0: アプリ紹介 */}
          {step === 0 && (
            <div className="animate-slide-up">
              <div className="bg-blue-100 w-24 h-24 rounded-full flex items-center justify-center mx-auto mb-6">
                <Droplets className="text-blue-500 w-12 h-12" />
              </div>
              <h1 className="text-2xl font-bold text-slate-800 mb-4">水やり管理を<br/>もっと簡単に</h1>
              <p className="text-slate-600 leading-relaxed">
                「いつ水をやったっけ？」を解消。<br/>
                最適なタイミングを通知して、<br/>
                大切な植物を枯らすリスクをゼロへ。
              </p>
            </div>
          )}

          {/* ステップ1: 部屋の方角 */}
          {step === 1 && (
            <div className="w-full animate-slide-up">
              <div className="bg-blue-100 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6">
                <Compass className="text-blue-500 w-10 h-10" />
              </div>
              <h2 className="text-xl font-bold mb-3">お部屋の窓はどの方角？</h2>
              <p className="text-sm text-slate-500 mb-6">植物を置く予定の窓がある方角を選んでください</p>
              <div className="grid grid-cols-2 gap-3">
                <DirectionButton 
                  selected={answers.direction === 'north'} 
                  onClick={() => updateAnswer('direction', 'north')}
                  label="北"
                  icon="🧭"
                />
                <DirectionButton 
                  selected={answers.direction === 'east'} 
                  onClick={() => updateAnswer('direction', 'east')}
                  label="東"
                  icon="🌅"
                />
                <DirectionButton 
                  selected={answers.direction === 'south'} 
                  onClick={() => updateAnswer('direction', 'south')}
                  label="南"
                  icon="☀️"
                />
                <DirectionButton 
                  selected={answers.direction === 'west'} 
                  onClick={() => updateAnswer('direction', 'west')}
                  label="西"
                  icon="🌇"
                />
              </div>
            </div>
          )}

          {/* ステップ2: 窓のサイズ */}
          {step === 2 && (
            <div className="w-full animate-slide-up">
              <div className="bg-yellow-100 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6">
                <Maximize2 className="text-yellow-500 w-10 h-10" />
              </div>
              <h2 className="text-xl font-bold mb-6">窓のサイズは？</h2>
              <div className="space-y-3">
                <OptionButton 
                  selected={answers.windowSize === 'small'} 
                  onClick={() => updateAnswer('windowSize', 'small')}
                  label="小さい"
                  desc="幅90cm未満の窓"
                />
                <OptionButton 
                  selected={answers.windowSize === 'medium'} 
                  onClick={() => updateAnswer('windowSize', 'medium')}
                  label="中くらい"
                  desc="幅90-180cmの一般的な窓"
                />
                <OptionButton 
                  selected={answers.windowSize === 'large'} 
                  onClick={() => updateAnswer('windowSize', 'large')}
                  label="大きい"
                  desc="幅180cm以上の掃き出し窓など"
                />
              </div>
            </div>
          )}

          {/* ステップ3: 窓からの距離 */}
          {step === 3 && (
            <div className="w-full animate-slide-up">
              <div className="bg-orange-100 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6">
                <Move className="text-orange-500 w-10 h-10" />
              </div>
              <h2 className="text-xl font-bold mb-6">窓からどのくらい離れていますか？</h2>
              <div className="space-y-3">
                <OptionButton 
                  selected={answers.distanceFromWindow === 'near'} 
                  onClick={() => updateAnswer('distanceFromWindow', 'near')}
                  label="近い（窓辺）"
                  desc="0〜0.5m"
                />
                <OptionButton 
                  selected={answers.distanceFromWindow === 'medium'} 
                  onClick={() => updateAnswer('distanceFromWindow', 'medium')}
                  label="中間"
                  desc="0.5〜1.5m"
                />
                <OptionButton 
                  selected={answers.distanceFromWindow === 'far'} 
                  onClick={() => updateAnswer('distanceFromWindow', 'far')}
                  label="遠い（部屋の奥）"
                  desc="1.5m以上"
                />
              </div>
            </div>
          )}

          {/* ステップ4: 向かいに建物 */}
          {step === 4 && (
            <div className="w-full animate-slide-up">
              <div className="bg-purple-100 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6">
                <Building2 className="text-purple-500 w-10 h-10" />
              </div>
              <h2 className="text-xl font-bold mb-3">向かいに建物がありますか？</h2>
              <p className="text-sm text-slate-500 mb-6">窓の向かいに同じ高さ以上の建物がありますか？</p>
              <div className="space-y-3">
                <OptionButton 
                  selected={answers.hasObstruction === false} 
                  onClick={() => updateAnswer('hasObstruction', false)}
                  label="いいえ"
                  desc="遮るものがない"
                />
                <OptionButton 
                  selected={answers.hasObstruction === true} 
                  onClick={() => updateAnswer('hasObstruction', true)}
                  label="はい"
                  desc="同じ高さ以上の建物がある"
                />
              </div>
            </div>
          )}

          {/* ステップ5: 診断結果プレビュー */}
          {step === 5 && diagnosisResult && (
            <div className="w-full animate-slide-up">
              <div className="bg-emerald-100 w-24 h-24 rounded-full flex items-center justify-center mx-auto mb-6">
                <Camera className="text-emerald-600 w-12 h-12" />
              </div>
              <h1 className="text-2xl font-bold text-slate-800 mb-4">診断完了！</h1>
              
              {/* スコア表示 */}
              <div className="bg-gradient-to-r from-emerald-50 to-blue-50 rounded-2xl p-6 mb-4">
                <div className="text-sm text-slate-600 mb-2">あなたのお部屋の日照スコア</div>
                <div className="text-4xl font-bold text-emerald-600 mb-1">{diagnosisResult.sunlightScore}点</div>
                <div className="text-lg font-bold text-slate-700">日照レベル: {getSunlightLevelLabel(diagnosisResult.sunlightLevel)}</div>
              </div>

              <p className="text-slate-600 leading-relaxed text-sm">
                あなたの環境に最適な植物を<br/>
                おすすめします。<br/>
                まずは植物を登録しましょう！
              </p>
            </div>
          )}
        </div>

        <button 
          onClick={nextStep}
          className="w-full mt-8 bg-emerald-500 hover:bg-emerald-600 text-white font-bold py-4 rounded-xl flex items-center justify-center gap-2 transition-all shadow-lg shadow-emerald-200"
        >
          {step === 5 ? "植物を登録する" : "次へ"}
          <ChevronRight size={20} />
        </button>

      </div>
    </div>
  );
};

const OptionButton: React.FC<{ selected: boolean; onClick: () => void; label: string; desc: string }> = ({
  selected, onClick, label, desc
}) => (
  <button 
    onClick={onClick}
    className={`w-full text-left p-4 rounded-xl border-2 transition-all ${
      selected 
      ? 'border-emerald-500 bg-emerald-50' 
      : 'border-slate-100 bg-slate-50 hover:bg-slate-100'
    }`}
  >
    <div className={`font-bold ${selected ? 'text-emerald-700' : 'text-slate-700'}`}>{label}</div>
    <div className="text-sm text-slate-500">{desc}</div>
  </button>
);

const DirectionButton: React.FC<{ selected: boolean; onClick: () => void; label: string; icon: string }> = ({
  selected, onClick, label, icon
}) => (
  <button 
    onClick={onClick}
    className={`p-6 rounded-xl border-2 transition-all flex flex-col items-center gap-2 ${
      selected 
      ? 'border-emerald-500 bg-emerald-50' 
      : 'border-slate-100 bg-slate-50 hover:bg-slate-100'
    }`}
  >
    <div className="text-4xl">{icon}</div>
    <div className={`font-bold text-lg ${selected ? 'text-emerald-700' : 'text-slate-700'}`}>{label}</div>
  </button>
);

export default Onboarding;