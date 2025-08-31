import React, { useState, useEffect } from 'react';
import { User } from '../types';
import { useTheme } from '../hooks/useTheme';
import { XIcon } from './icons/XIcon';
import { TrashIcon } from './icons/TrashIcon';
import { SunIcon } from './icons/SunIcon';
import { MoonIcon } from './icons/MoonIcon';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: User;
  onUpdateUser: (updatedInfo: { name: string }) => void;
  onClearHistory: () => void;
}

const SettingsModal: React.FC<SettingsModalProps> = ({ isOpen, onClose, user, onUpdateUser, onClearHistory }) => {
  const [name, setName] = useState(user.name);
  const { theme, toggleTheme } = useTheme();

  useEffect(() => {
    setName(user.name);
  }, [user.name, isOpen]);

  if (!isOpen) {
    return null;
  }

  const handleSave = () => {
    if (name.trim()) {
      onUpdateUser({ name });
    }
  };
  
  const handleClear = () => {
    if (window.confirm('Are you sure you want to delete all your chat history? This action cannot be undone.')) {
        onClearHistory();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm animate-fadeIn" onClick={onClose}>
      <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl p-6 md:p-8 max-w-md w-full mx-4 shadow-2xl animate-zoomIn" onClick={(e) => e.stopPropagation()}>
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold text-gray-800 dark:text-white">Settings</h2>
          <button onClick={onClose} className="p-2 rounded-full text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors">
            <XIcon className="w-6 h-6" />
          </button>
        </div>

        <div className="space-y-6">
          {/* Profile Section */}
          <div>
            <h3 className="text-sm font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-3">Profile</h3>
            <div className="space-y-4">
              <div>
                <label htmlFor="name" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Display Name</label>
                <input
                  type="text"
                  id="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="block w-full px-3 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                />
              </div>
              <button
                onClick={handleSave}
                disabled={name === user.name || !name.trim()}
                className="w-full justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed dark:focus:ring-offset-gray-800"
              >
                Save Changes
              </button>
            </div>
          </div>
          
          {/* Theme Section */}
           <div>
            <h3 className="text-sm font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-3">Appearance</h3>
            <div className="flex items-center justify-between bg-gray-100 dark:bg-gray-700/50 p-3 rounded-lg">
                <span className="text-sm font-medium">Theme</span>
                <button 
                    onClick={toggleTheme}
                    className="flex items-center gap-2 px-3 py-1 rounded-full bg-gray-200 dark:bg-gray-900 text-sm"
                >
                    {theme === 'light' ? <><SunIcon className="w-4 h-4" /> Light</> : <><MoonIcon className="w-4 h-4" /> Dark</>}
                </button>
            </div>
          </div>


          {/* Data Management Section */}
          <div>
            <h3 className="text-sm font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-3">Data Management</h3>
            <button
              onClick={handleClear}
              className="w-full flex items-center justify-center py-2 px-4 border border-red-500/50 rounded-md shadow-sm text-sm font-medium text-red-700 dark:text-red-400 bg-red-50 dark:bg-red-900/20 hover:bg-red-100 dark:hover:bg-red-900/40 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 dark:focus:ring-offset-gray-800"
            >
              <TrashIcon className="w-4 h-4 mr-2" />
              Clear All Chat History
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SettingsModal;
