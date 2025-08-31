
import React, { useState, useEffect, useCallback } from 'react';
import LoginPage from './components/LoginPage';
import ChatPage from './components/ChatPage';
import { User, Message, ChatHistoryItem, Conversations } from './types';
import { sendMessageToAI, startNewChat, generateVideo, generateImage, generateChatTitle } from './services/geminiService';

type PageState = 'authenticating' | 'login' | 'login-exit' | 'chat';

// Helper functions for localStorage
const loadUserDataFromStorage = (email: string) => {
    try {
        const storedData = localStorage.getItem('chatHistoryStore');
        if (storedData) {
            const allUsersData = JSON.parse(storedData);
            return allUsersData[email];
        }
    } catch (error) {
        console.error("Failed to parse user data from localStorage", error);
    }
    return null;
};

const saveUserDataToStorage = (email: string, data: { user: User, history: ChatHistoryItem[], conversations: Conversations }) => {
    try {
        const storedData = localStorage.getItem('chatHistoryStore');
        const allUsersData = storedData ? JSON.parse(storedData) : {};
        allUsersData[email] = data;
        localStorage.setItem('chatHistoryStore', JSON.stringify(allUsersData));
    // FIX: Added curly braces to the catch block for correct syntax.
    } catch (error) {
        console.error("Failed to save user data to localStorage", error);
    }
};


const App: React.FC = () => {
    const [currentUser, setCurrentUser] = useState<User | null>(null);
    const [pageState, setPageState] = useState<PageState>('authenticating');

    // Chat state is now managed in the App component
    const [history, setHistory] = useState<ChatHistoryItem[]>([]);
    const [conversations, setConversations] = useState<Conversations>({});
    const [activeChatId, setActiveChatId] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [isSettingsOpen, setIsSettingsOpen] = useState(false);


    useEffect(() => {
        // Simulate checking auth status
        setTimeout(() => {
            setPageState('login');
        }, 500);
    }, []);
    
    // Persist data to localStorage whenever it changes
    useEffect(() => {
        if (currentUser) {
            saveUserDataToStorage(currentUser.email, { user: currentUser, history, conversations });
        }
    }, [history, conversations, currentUser]);

    const handleLogin = (user: User) => {
        if (pageState === 'login') {
            const userData = loadUserDataFromStorage(user.email);
            const finalUser = userData?.user || user; // Prioritize stored user profile
            setCurrentUser(finalUser);
            
            // Load user's data or initialize a new chat
            if (userData && userData.history.length > 0) {
                setHistory(userData.history);
                setConversations(userData.conversations);
                setActiveChatId(userData.history[0].id); // Select the most recent chat
                startNewChat(); // Reset the Gemini chat instance for the selected conversation
            } else {
                handleNewChat(true, finalUser.name); // Create a fresh chat for a new user
            }

            setPageState('login-exit');
            setTimeout(() => {
                setPageState('chat');
            }, 500); // Matches fadeOutZoomOut duration
        }
    };

    const handleLogout = () => {
        setCurrentUser(null);
        setHistory([]);
        setConversations({});
        setActiveChatId(null);
        setPageState('login');
    }
    
    const handleNewChat = (isFirstChat = false, userName?: string) => {
        const newChatId = `chat-${Date.now()}`;
        const newChatItem: ChatHistoryItem = {
            id: newChatId,
            title: "New Chat",
        };
        const initialMessage: Message = {
            id: `initial-ai-${newChatId}`,
            text: `Hello, ${userName || currentUser?.name}! ${isFirstChat ? 'How can I help you today?' : 'Starting a new chat. What would you like to discuss?'}`,
            sender: 'ai',
            timestamp: new Date(),
            type: 'text',
        };

        setHistory(prev => [newChatItem, ...prev]);
        setConversations(prev => ({...prev, [newChatId]: [initialMessage]}));
        setActiveChatId(newChatId);
        startNewChat();
    };
    
    const handleSelectChat = (id: string) => {
        setActiveChatId(id);
        startNewChat(); // Reset gemini chat context
    };

    const handleSendMessage = useCallback(async (text: string, file?: File) => {
        if (!text.trim() && !file || !activeChatId) return;

        let messageType: Message['type'] = 'text';
        let attachment;

        if (file) {
            const url = URL.createObjectURL(file);
            const fileType = file.type.split('/')[0];
            if (fileType === 'image') messageType = 'image';
            else if (fileType === 'video') messageType = 'video';
            else messageType = 'document';
            
            attachment = { url, name: file.name, type: messageType };
        }

        const userMessage: Message = {
            id: `user-${Date.now()}`,
            text,
            sender: 'user',
            timestamp: new Date(),
            type: messageType,
            attachment,
        };
        
        const updatedConversation = [...(conversations[activeChatId] || []), userMessage];
        setConversations(prev => ({...prev, [activeChatId]: updatedConversation}));
        setIsLoading(true);

        try {
            const aiResponseText = await sendMessageToAI(text, updatedConversation, file?.name);
            const aiMessage: Message = {
                id: `ai-${Date.now()}`,
                text: aiResponseText,
                sender: 'ai',
                timestamp: new Date(),
                type: 'text',
            };
            const finalConversation = [...updatedConversation, aiMessage];
            setConversations(prev => ({...prev, [activeChatId]: finalConversation}));

            // Auto-generate title for "New Chat" after the first exchange
            const activeHistoryItem = history.find(h => h.id === activeChatId);
            if (finalConversation.length === 3 && activeHistoryItem?.title === "New Chat") {
                 generateChatTitle(finalConversation).then(newTitle => {
                    setHistory(prev => prev.map(h => 
                        h.id === activeChatId ? { ...h, title: newTitle } : h
                    ));
                 });
            }

        } catch (error) {
            const errorMessage: Message = {
                id: `error-${Date.now()}`,
                text: "Sorry, I couldn't get a response. Please try again.",
                sender: 'ai',
                timestamp: new Date(),
                type: 'text',
            };
            setConversations(prev => ({...prev, [activeChatId]: [...updatedConversation, errorMessage]}));
        } finally {
            setIsLoading(false);
        }
    }, [activeChatId, conversations, history]);

    const handleGenerateMedia = useCallback(async (
        prompt: string, 
        generator: (prompt: string, onProgress?: (message: string) => void) => Promise<any>,
        mediaType: 'video' | 'image'
    ) => {
        if (!prompt.trim() || !activeChatId) return;

        const userMessage: Message = { id: `user-${mediaType}-${Date.now()}`, text: prompt, sender: 'user', timestamp: new Date(), type: 'text' };
        const loadingMessageId = `ai-loading-${mediaType}-${Date.now()}`;
        const loadingMessage: Message = {
            id: loadingMessageId,
            text: mediaType === 'video' ? 'Initializing video generation...' : `Generating an image for: "${prompt}"`,
            sender: 'ai',
            timestamp: new Date(),
            type: `${mediaType}_loading`,
        };

        const updatedConversation = [...(conversations[activeChatId] || []), userMessage, loadingMessage];
        setConversations(prev => ({ ...prev, [activeChatId]: updatedConversation }));
        setIsLoading(true);

        try {
            const onProgress = (progressText: string) => {
                 setConversations(prev => ({
                    ...prev,
                    [activeChatId]: prev[activeChatId].map(msg => 
                        msg.id === loadingMessageId ? { ...msg, text: progressText } : msg
                    )
                }));
            };

            const result = await generator(prompt, onProgress);
            
            const mediaMessage: Message = {
                id: loadingMessageId, // Replace loading message
                text: mediaType === 'video' ? result.finalPrompt : prompt,
                sender: 'ai',
                timestamp: new Date(),
                type: mediaType,
                ...(mediaType === 'video' && { videoUrl: result.finalUrl }),
                ...(mediaType === 'image' && { imageUrl: result }),
            };
            setConversations(prev => ({
                ...prev,
                [activeChatId]: prev[activeChatId].map(msg => msg.id === loadingMessageId ? mediaMessage : msg)
            }));
        } catch (error) {
            const errorMessage: Message = {
                id: loadingMessageId, // Replace loading message
                text: (error as Error).message || `Sorry, I couldn't generate the ${mediaType}.`,
                sender: 'ai',
                timestamp: new Date(),
                type: 'text',
            };
            setConversations(prev => ({
                ...prev,
                [activeChatId]: prev[activeChatId].map(msg => msg.id === loadingMessageId ? errorMessage : msg)
            }));
        } finally {
            setIsLoading(false);
        }
    }, [activeChatId, conversations]);

    // --- Settings Modal Handlers ---
    const handleOpenSettings = () => setIsSettingsOpen(true);
    const handleCloseSettings = () => setIsSettingsOpen(false);
    
    const handleUpdateUser = (updatedInfo: { name: string; }) => {
        if (currentUser) {
            setCurrentUser(prevUser => prevUser ? { ...prevUser, ...updatedInfo } : null);
        }
        handleCloseSettings();
    };

    const handleClearHistory = () => {
        if (currentUser) {
            const newChatId = `chat-${Date.now()}`;
            const newChatItem: ChatHistoryItem = { id: newChatId, title: "New Chat" };
            const initialMessage: Message = {
                id: `initial-ai-${newChatId}`,
                text: `Hello, ${currentUser.name}! Your history has been cleared. How can I help you?`,
                sender: 'ai',
                timestamp: new Date(),
                type: 'text',
            };

            setHistory([newChatItem]);
            setConversations({ [newChatId]: [initialMessage] });
            setActiveChatId(newChatId);
            startNewChat();
        }
        handleCloseSettings();
    };


    if (pageState === 'authenticating') {
        return (
            <div className="w-full h-screen flex items-center justify-center bg-gray-100 dark:bg-gray-900">
                {/* You can add a spinner here */}
            </div>
        );
    }

    return (
        <div className="font-sans text-gray-800 dark:text-gray-200">
            {(pageState === 'login' || pageState === 'login-exit') && (
                <LoginPage 
                    onLogin={handleLogin} 
                    isAnimatingOut={pageState === 'login-exit'} 
                />
            )}
            {(pageState === 'chat' && currentUser) && (
                <div className="animate-zoomIn">
                    <ChatPage 
                        user={currentUser} 
                        onLogout={handleLogout}
                        history={history}
                        messages={conversations[activeChatId || ''] || []}
                        activeChatId={activeChatId}
                        isLoading={isLoading}
                        onSelectChat={handleSelectChat}
                        onNewChat={() => handleNewChat()}
                        onSendMessage={handleSendMessage}
                        onGenerateVideo={(prompt) => handleGenerateMedia(prompt, generateVideo, 'video')}
                        onGenerateImage={(prompt) => handleGenerateMedia(prompt, generateImage, 'image')}
                        isSettingsOpen={isSettingsOpen}
                        onOpenSettings={handleOpenSettings}
                        onCloseSettings={handleCloseSettings}
                        onUpdateUser={handleUpdateUser}
                        onClearHistory={handleClearHistory}
                    />
                </div>
            )}
        </div>
    );
};

export default App;