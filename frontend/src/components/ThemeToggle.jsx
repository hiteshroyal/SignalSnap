import { Sun, Moon } from 'lucide-react';
import { useTheme } from '../contexts/ThemeContext';

export default function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';

  return (
    <button
      onClick={toggleTheme}
      className={`relative w-14 h-7 flex items-center rounded-full p-1 transition-all duration-300 focus:outline-none shadow-inner ${
        isDark ? 'bg-[#1c1c32] shadow-black/50' : 'bg-blue-100 shadow-blue-900/10'
      }`}
      aria-label="Toggle Dark Mode"
    >
      <div
        className={`w-5 h-5 rounded-full flex items-center justify-center transition-all duration-300 transform shadow-md ${
          isDark
            ? 'translate-x-7 bg-[#2d2d4e] text-indigo-300'
            : 'translate-x-0 bg-white text-yellow-500'
        }`}
      >
        {isDark ? (
          <Moon size={12} className="animate-fadeSlideIn" />
        ) : (
          <Sun size={12} className="animate-fadeSlideIn" />
        )}
      </div>
      
      {/* Background Icons for aesthetic */}
      <div className="absolute inset-0 flex justify-between items-center px-1.5 pointer-events-none">
        <Sun size={12} className={`text-yellow-500/50 transition-opacity duration-300 ${isDark ? 'opacity-0' : 'opacity-100'}`} />
        <Moon size={12} className={`text-indigo-300/50 transition-opacity duration-300 ${isDark ? 'opacity-100' : 'opacity-0'}`} />
      </div>
    </button>
  );
}
