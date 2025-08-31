export type Theme = 'light' | 'dark';

export interface Message {
  id: string;
  text: string;
  sender: 'user' | 'ai';
  timestamp: Date;
  type?: 'text' | 'video' | 'video_loading' | 'image' | 'image_loading' | 'document';
  videoUrl?: string;
  imageUrl?: string;
  attachment?: {
    url: string;
    name: string;
    type: 'image' | 'video' | 'document';
  };
}

export interface User {
  name: string;
  email: string;
  avatarUrl: string;
}

export interface ChatHistoryItem {
    id: string;
    title: string;
}

export type Conversations = {
    [chatId: string]: Message[];
};