import React from 'react';
import { Message, ChatHistoryItem, User } from '../types';
import Sidebar from './Sidebar';
import ChatArea from './ChatArea';
import ChatInput from './ChatInput';
import SettingsModal from './SettingsModal';

interface ChatPageProps {
    user: User;
    onLogout: () => void;
    history: ChatHistoryItem[];
    messages: Message[];
    activeChatId: string | null;
    isLoading: boolean;
    onSelectChat: (id: string) => void;
    onNewChat: () => void;
    onSendMessage: (text: string, file?: File) => void;
    onGenerateVideo: (prompt: string) => void;
    onGenerateImage: (prompt: string) => void;
    // Settings Modal Props
    isSettingsOpen: boolean;
    onOpenSettings: () => void;
    onCloseSettings: () => void;
    onUpdateUser: (updatedInfo: { name: string }) => void;
    onClearHistory: () => void;
}

const ChatPage: React.FC<ChatPageProps> = ({ 
    user, 
    onLogout,
    history,
    messages,
    activeChatId,
    isLoading,
    onSelectChat,
    onNewChat,
    onSendMessage,
    onGenerateVideo,
    onGenerateImage,
    isSettingsOpen,
    onOpenSettings,
    onCloseSettings,
    onUpdateUser,
    onClearHistory,
}) => {
    return (
        <div className="flex h-screen bg-gray-100 dark:bg-gray-900 text-gray-800 dark:text-gray-200">
            <Sidebar 
                user={user}
                history={history}
                activeChatId={activeChatId}
                onNewChat={onNewChat}
                onSelectChat={onSelectChat}
                onLogout={onLogout}
                onOpenSettings={onOpenSettings}
            />
            <div className="flex flex-col flex-1">
                <ChatArea messages={messages} isLoading={isLoading} />
                <ChatInput 
                    onSendMessage={onSendMessage} 
                    onGenerateVideo={onGenerateVideo} 
                    onGenerateImage={onGenerateImage} 
                    isLoading={isLoading} 
                />
            </div>
             <SettingsModal 
                isOpen={isSettingsOpen}
                onClose={onCloseSettings}
                user={user}
                onUpdateUser={onUpdateUser}
                onClearHistory={onClearHistory}
            />
        </div>
    );
};

export default ChatPage;