
import React from 'react';
import { Home, BookOpen, Stethoscope, Calendar, Sparkles } from 'lucide-react';
import { Tab } from '../types';

interface LayoutProps {
  children: React.ReactNode;
  activeTab: Tab;
  onTabChange: (tab: Tab) => void;
}

const Layout: React.FC<LayoutProps> = ({ children, activeTab, onTabChange }) => {
  return (
    <div className="flex flex-col h-screen bg-slate-50 text-slate-800 font-sans">
      <main className="flex-1 overflow-y-auto pb-24 no-scrollbar">
        {children}
      </main>
      
      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white/95 backdrop-blur-md border-t border-slate-200 h-20 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)] z-50">
        <div className="flex justify-around items-center h-full pb-2 max-w-md mx-auto">
          <NavButton 
            active={activeTab === 'home'} 
            onClick={() => onTabChange('home')} 
            icon={<Home size={24} />} 
            label="ホーム" 
          />
          <NavButton 
            active={activeTab === 'recommend'} 
            onClick={() => onTabChange('recommend')} 
            icon={<Sparkles size={24} />} 
            label="おすすめ" 
          />
          <NavButton 
            active={activeTab === 'plants'} 
            onClick={() => onTabChange('plants')} 
            icon={<BookOpen size={24} />} 
            label="my植物" 
          />
          <NavButton 
            active={activeTab === 'calendar'} 
            onClick={() => onTabChange('calendar')} 
            icon={<Calendar size={24} />} 
            label="予定" 
          />
          <NavButton 
            active={activeTab === 'check'} 
            onClick={() => onTabChange('check')} 
            icon={<Stethoscope size={24} />} 
            label="診断" 
          />
        </div>
      </nav>
    </div>
  );
};

const NavButton: React.FC<{ active: boolean; onClick: () => void; icon: React.ReactNode; label: string }> = ({ 
  active, onClick, icon, label 
}) => (
  <button 
    onClick={onClick}
    className={`flex flex-col items-center justify-center w-16 h-full transition-all duration-200 ${
      active ? 'text-emerald-600 scale-105' : 'text-slate-400 hover:text-slate-500'
    }`}
  >
    <div className={`mb-1 ${active ? 'animate-bounce-subtle' : ''}`}>{icon}</div>
    <span className="text-[10px] font-medium">{label}</span>
  </button>
);

export default Layout;
