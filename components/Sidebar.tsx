
import React from 'react';
import { User, ChatHistoryItem } from '../types';
import { useTheme } from '../hooks/useTheme';
import { SunIcon } from './icons/SunIcon';
import { MoonIcon } from './icons/MoonIcon';
import { SettingsIcon } from './icons/SettingsIcon';
import { LogoutIcon } from './icons/LogoutIcon';
import { PlusIcon } from './icons/PlusIcon';
import { MessageSquareIcon } from './icons/MessageSquareIcon';

interface SidebarProps {
  user: User;
  history: ChatHistoryItem[];
  activeChatId: string | null;
  onNewChat: () => void;
  onSelectChat: (id: string) => void;
  onLogout: () => void;
  onOpenSettings: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({ user, history, activeChatId, onNewChat, onSelectChat, onLogout, onOpenSettings }) => {
  const { theme, toggleTheme } = useTheme();

  return (
    <div className="w-64 bg-white dark:bg-gray-800 flex flex-col p-3 transition-colors duration-300 border-r border-gray-200 dark:border-gray-700">
      <button 
        onClick={onNewChat}
        className="flex items-center justify-between w-full px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-200 bg-gray-100 dark:bg-gray-700 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
      >
        New Chat
        <PlusIcon className="w-5 h-5" />
      </button>

      <nav className="mt-6 flex-1 overflow-y-auto themed-scrollbar">
        <p className="px-4 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">History</p>
        <ul className="mt-2 space-y-1">
          {history.map(item => (
            <li key={item.id}>
              <a 
                href="#"
                onClick={(e) => { e.preventDefault(); onSelectChat(item.id); }}
                className={`flex items-center px-4 py-2 text-sm rounded-lg truncate transition-colors ${
                  activeChatId === item.id 
                    ? 'bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300 font-semibold' 
                    : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
                }`}
              >
                <MessageSquareIcon className="w-4 h-4 mr-3 flex-shrink-0" />
                {item.title}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <div className="mt-auto pt-4 border-t border-gray-200 dark:border-gray-700">
        <div className="flex items-center justify-between mb-2">
            <button onClick={onOpenSettings} className="flex items-center p-2 text-sm text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg w-full text-left">
                <SettingsIcon className="w-5 h-5 mr-3" />
                Settings
            </button>
            <button
                onClick={toggleTheme}
                className="p-2 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg"
                aria-label="Toggle theme"
            >
                {theme === 'light' ? <MoonIcon className="w-5 h-5" /> : <SunIcon className="w-5 h-5" />}
            </button>
        </div>
        <div className="flex items-center p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg">
          <img src={user.avatarUrl} alt={user.name} className="w-9 h-9 rounded-full" />
          <div className="ml-3 flex-1">
            <p className="text-sm font-semibold text-gray-800 dark:text-white truncate">{user.name}</p>
            <p className="text-xs text-gray-500 dark:text-gray-400 truncate">{user.email}</p>
          </div>
          <button onClick={onLogout} className="ml-2 p-2 text-gray-500 hover:text-red-500 dark:hover:text-red-400 rounded-lg">
              <LogoutIcon className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default Sidebar;
