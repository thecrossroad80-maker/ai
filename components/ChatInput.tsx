// Fix: Add type definitions for the Web Speech API (SpeechRecognition).
// These types are not part of the standard TypeScript library and are needed to resolve compilation errors.
interface SpeechRecognition extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start(): void;
  stop(): void;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onerror: ((event: any) => void) | null;
  onresult: ((event: any) => void) | null;
}

declare var SpeechRecognition: {
  prototype: SpeechRecognition;
  new(): SpeechRecognition;
};

declare global {
  interface Window {
      SpeechRecognition?: typeof SpeechRecognition;
      webkitSpeechRecognition?: typeof SpeechRecognition;
  }
}

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { SendIcon } from './icons/SendIcon';
import { MicIcon } from './icons/MicIcon';
import { PaperclipIcon } from './icons/PaperclipIcon';
import { VideoIcon } from './icons/VideoIcon';
import { ImageIcon } from './icons/ImageIcon';
import { FileIcon } from './icons/FileIcon';
import { XIcon } from './icons/XIcon';
import { describeImage } from '../services/geminiService';

interface ChatInputProps {
  onSendMessage: (text: string, file?: File) => void;
  onGenerateVideo: (prompt: string) => void;
  onGenerateImage: (prompt: string) => void;
  isLoading: boolean;
}

const AttachmentPreview: React.FC<{ file: File, url: string, onRemove: () => void }> = ({ file, url, onRemove }) => {
    const type = file.type.split('/')[0];
    return (
        <div className="relative w-20 h-20 bg-gray-200 dark:bg-gray-700 rounded-lg overflow-hidden">
            {type === 'image' && <img src={url} alt={file.name} className="w-full h-full object-cover" />}
            {type === 'video' && <video src={url} className="w-full h-full object-cover" />}
            {type !== 'image' && type !== 'video' && (
                <div className="w-full h-full flex flex-col items-center justify-center text-gray-500 dark:text-gray-400 p-1">
                    <FileIcon className="w-8 h-8" />
                    <span className="text-xs text-center truncate w-full px-1">{file.name}</span>
                </div>
            )}
            <button onClick={onRemove} className="absolute top-1 right-1 bg-black/50 text-white rounded-full p-0.5 hover:bg-black/75 transition-colors">
                <XIcon className="w-3 h-3" />
            </button>
        </div>
    );
};


const ChatInput: React.FC<ChatInputProps> = ({ onSendMessage, onGenerateVideo, onGenerateImage, isLoading }) => {
  const [text, setText] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [isSpeechSupported, setIsSpeechSupported] = useState(false);
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const [attachment, setAttachment] = useState<{ file: File; url: string } | null>(null);
  const [isDescribing, setIsDescribing] = useState(false);


  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      setIsSpeechSupported(true);
      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = 'en-US';

      recognition.onstart = () => setIsRecording(true);
      recognition.onend = () => setIsRecording(false);
      recognition.onerror = (event) => {
        console.error('Speech recognition error:', event.error);
        setIsRecording(false);
      };
      recognition.onresult = (event) => {
        const transcript = Array.from(event.results)
          .map((result) => result[0])
          .map((result) => result.transcript)
          .join('');
        setText(transcript);
      };
      recognitionRef.current = recognition;
    } else {
      setIsSpeechSupported(false);
    }

    return () => {
        if (recognitionRef.current) {
            recognitionRef.current.stop();
        }
        // Clean up object URL on unmount
        if (attachment) {
            URL.revokeObjectURL(attachment.url);
        }
    };
  }, []); // Empty dependency array means this runs only once on mount and cleanup on unmount

  useEffect(() => {
    if (textareaRef.current) {
        textareaRef.current.style.height = 'auto';
        textareaRef.current.style.height = `${textareaRef.current.scrollHeight}px`;
    }
  }, [text]);

  const handleSend = () => {
    if ((text.trim() || attachment) && !isLoading) {
      onSendMessage(text, attachment?.file);
      setText('');
      removeAttachment();
    }
  };

  const removeAttachment = () => {
    if (attachment) {
        URL.revokeObjectURL(attachment.url);
        setAttachment(null);
    }
    if (fileInputRef.current) {
        fileInputRef.current.value = ''; // Reset file input
    }
  };
  
  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    // Clean up previous attachment if it exists
    if (attachment) {
        URL.revokeObjectURL(attachment.url);
    }
    const file = event.target.files?.[0];
    if (file) {
        const url = URL.createObjectURL(file);
        setAttachment({ file, url });

        // If it's an image, automatically generate a description
        if (file.type.startsWith('image/')) {
            setText(''); // Clear previous text
            setIsDescribing(true);
            try {
                const description = await describeImage(file);
                setText(description);
            } catch (error) {
                console.error("Failed to generate image description:", error);
                setText("Could not generate a description for the attached image.");
            } finally {
                setIsDescribing(false);
            }
        }
    } else {
        setAttachment(null);
    }
  };

  
  const handleGenerateVideo = () => {
    if (text.trim() && !isLoading) {
      onGenerateVideo(text);
      setText('');
      removeAttachment();
    }
  };

  const handleGenerateImage = () => {
    if (text.trim() && !isLoading) {
      onGenerateImage(text);
      setText('');
      removeAttachment();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };
  
  const handleToggleRecording = useCallback(() => {
    if (!recognitionRef.current) return;

    if (isRecording) {
      recognitionRef.current.stop();
    } else {
      setText(''); // Clear previous text before starting
      removeAttachment();
      recognitionRef.current.start();
    }
  }, [isRecording]);

  const isInputDisabled = isLoading || isDescribing;
  const placeholderText = isDescribing
    ? 'AI is describing your image...'
    : (attachment ? "Add a message..." : "Type your message or a video/image prompt...");


  return (
    <div className="px-6 pb-4 bg-gray-100 dark:bg-gray-900 border-t border-gray-200 dark:border-gray-700 transition-colors duration-300">
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-md border border-transparent focus-within:border-blue-500 transition-all">
        {attachment && (
            <div className="p-2 border-b border-gray-200 dark:border-gray-700">
                <AttachmentPreview file={attachment.file} url={attachment.url} onRemove={removeAttachment} />
            </div>
        )}
        <div className="relative flex items-end p-2">
            <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleFileChange} 
                className="hidden"
                accept="image/*,video/*,.pdf,.doc,.docx,.txt,.md"
            />
            <button 
                onClick={() => fileInputRef.current?.click()}
                className="p-2 text-gray-500 hover:text-blue-600 dark:hover:text-blue-400 transition-colors" 
                disabled={isInputDisabled}
                aria-label="Attach file"
            >
                <PaperclipIcon className="w-5 h-5" />
            </button>
            <textarea
              ref={textareaRef}
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={placeholderText}
              className="flex-1 px-2 py-2.5 bg-transparent resize-none focus:outline-none max-h-40 text-sm"
              rows={1}
              disabled={isInputDisabled}
            />
            <button 
              onClick={handleToggleRecording}
              disabled={isInputDisabled || !isSpeechSupported}
              className={`p-2 transition-colors rounded-full ${isRecording ? 'text-red-500 animate-pulse' : 'text-gray-500 hover:text-blue-600 dark:hover:text-blue-400'} disabled:opacity-50 disabled:cursor-not-allowed`}
              aria-label={isRecording ? 'Stop recording' : 'Start voice input'}
              title={!isSpeechSupported ? 'Voice input not supported by your browser' : (isRecording ? 'Stop recording' : 'Start voice input')}
            >
                <MicIcon className="w-5 h-5" />
            </button>
            <button 
                onClick={handleGenerateImage}
                disabled={isInputDisabled || !text.trim() || !!attachment}
                className={`p-2 rounded-lg transition-all ml-1 ${
                    (isInputDisabled || !text.trim() || !!attachment) 
                        ? 'text-gray-400 dark:text-gray-500 cursor-not-allowed' 
                        : 'bg-teal-600 text-white hover:bg-teal-700 transform hover:scale-110'
                }`}
                aria-label="Generate image"
                title="Generate an image from text (cannot be used with attachments)"
            >
                <ImageIcon className="w-5 h-5" />
            </button>
            <button 
                onClick={handleGenerateVideo}
                disabled={isInputDisabled || !text.trim() || !!attachment}
                className={`p-2 rounded-lg transition-all ml-1 ${
                    (isInputDisabled || !text.trim() || !!attachment) 
                        ? 'text-gray-400 dark:text-gray-500 cursor-not-allowed' 
                        : 'bg-purple-600 text-white hover:bg-purple-700 transform hover:scale-110'
                }`}
                aria-label="Generate video"
                title="Generate a video from text (cannot be used with attachments)"
            >
                <VideoIcon className="w-5 h-5" />
            </button>
            <button 
                onClick={handleSend}
                disabled={isInputDisabled || (!text.trim() && !attachment)}
                className={`p-2 rounded-lg transition-all ml-1 ${
                    (isInputDisabled || (!text.trim() && !attachment))
                        ? 'text-gray-400 dark:text-gray-500 cursor-not-allowed' 
                        : 'bg-blue-600 text-white hover:bg-blue-700 transform hover:scale-110'
                }`}
                aria-label="Send message"
            >
                <SendIcon className="w-5 h-5" />
            </button>
        </div>
      </div>
       <p className="text-center text-xs text-gray-400 dark:text-gray-500 mt-2">
            Gemini Modern Chat can make mistakes. Consider checking important information.
        </p>
    </div>
  );
};

export default ChatInput;