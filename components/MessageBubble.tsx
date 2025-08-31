import React, { useState, useEffect, useRef } from 'react';
import { Message } from '../types';
import { LogoIcon } from './icons/LogoIcon';
import { UserIcon } from './icons/UserIcon';
import { SoundOnIcon } from './icons/SoundOnIcon';
import { SoundOffIcon } from './icons/SoundOffIcon';
import { FileIcon } from './icons/FileIcon';
import { PlayIcon } from './icons/PlayIcon';
import { PauseIcon } from './icons/PauseIcon';
import { CopyIcon } from './icons/CopyIcon';
import { CheckIcon } from './icons/CheckIcon';
// FIX: Per guidelines, API key should not be imported from a config file.
// import { API_KEY } from '../services/config';


interface MessageBubbleProps {
  message: Message;
}

// --- AI-Generated Bubbles ---

const VideoBubble: React.FC<{ message: Message }> = ({ message }) => {
    const [videoSrc, setVideoSrc] = useState<string | undefined>();
    const [error, setError] = useState<string | null>(null);
    const [isSpeaking, setIsSpeaking] = useState(false);
    const [isCopied, setIsCopied] = useState(false);
    const animationClass = 'animate-slideInFromLeft';

    // State for custom video controls
    const [isPlaying, setIsPlaying] = useState(false);
    const [progress, setProgress] = useState(0);
    const [volume, setVolume] = useState(1);
    const [isMuted, setIsMuted] = useState(false);
    const [duration, setDuration] = useState(0);
    const [currentTime, setCurrentTime] = useState(0);
    
    const videoRef = useRef<HTMLVideoElement>(null);

    useEffect(() => {
        return () => {
            if (window.speechSynthesis) {
                speechSynthesis.cancel();
            }
        };
    }, []);


    useEffect(() => {
        let objectUrl: string;
        const fetchVideo = async () => {
            if (!message.videoUrl) return;
            try {
                // FIX: Per guidelines, API key must be from process.env.API_KEY.
                const urlToFetch = message.videoUrl.startsWith('https://') && process.env.API_KEY
                    ? `${message.videoUrl}&key=${process.env.API_KEY}`
                    : message.videoUrl;
                
                const response = await fetch(urlToFetch);
                if (!response.ok) {
                    throw new Error(`Failed to fetch video: ${response.statusText}`);
                }
                const blob = await response.blob();
                objectUrl = URL.createObjectURL(blob);
                setVideoSrc(objectUrl);
            } catch (err) {
                console.error(err);
                setError("Could not load video.");
            }
        };

        fetchVideo();

        return () => {
            if (objectUrl) {
                URL.revokeObjectURL(objectUrl);
            }
        };
    }, [message.videoUrl]);
    
    const handleLoadedMetadata = () => {
        if (videoRef.current) {
            setDuration(videoRef.current.duration);
        }
    };

    const handleTimeUpdate = () => {
        if (videoRef.current) {
            setCurrentTime(videoRef.current.currentTime);
            setProgress((videoRef.current.currentTime / videoRef.current.duration) * 100);
        }
    };
    
    const handleVideoEnd = () => {
        setIsPlaying(false);
        if (videoRef.current) {
            videoRef.current.currentTime = 0; // Reset to start
        }
    }

    const togglePlayPause = () => {
        if (videoRef.current) {
            if (isPlaying) {
                videoRef.current.pause();
            } else {
                videoRef.current.play();
            }
            setIsPlaying(!isPlaying);
        }
    };

    const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (videoRef.current) {
            const newTime = (Number(e.target.value) / 100) * duration;
            videoRef.current.currentTime = newTime;
            setCurrentTime(newTime);
        }
    };
    
    const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (videoRef.current) {
            const newVolume = Number(e.target.value);
            videoRef.current.volume = newVolume;
            setVolume(newVolume);
            if (newVolume > 0 && isMuted) {
                setIsMuted(false);
                videoRef.current.muted = false;
            } else if (newVolume === 0 && !isMuted) {
                setIsMuted(true);
                videoRef.current.muted = true;
            }
        }
    };

    const toggleMute = () => {
        if (videoRef.current) {
            const newMutedState = !isMuted;
            videoRef.current.muted = newMutedState;
            setIsMuted(newMutedState);
            // If unmuting and volume was 0, set to a default value
            if (!newMutedState && volume === 0) {
                setVolume(0.5);
                videoRef.current.volume = 0.5;
            }
        }
    };

    const formatTime = (timeInSeconds: number) => {
        if (isNaN(timeInSeconds) || timeInSeconds === 0) return '0:00';
        const minutes = Math.floor(timeInSeconds / 60);
        const seconds = Math.floor(timeInSeconds % 60).toString().padStart(2, '0');
        return `${minutes}:${seconds}`;
    };

    const handleToggleVoice = () => {
        if (!('speechSynthesis' in window)) return;

        if (isSpeaking) {
            speechSynthesis.cancel();
            setIsSpeaking(false);
        } else {
            // Proactively cancel to clear any stuck states from other bubbles
            speechSynthesis.cancel(); 
            const utterance = new SpeechSynthesisUtterance(message.text);
            utterance.onstart = () => setIsSpeaking(true);
            utterance.onend = () => setIsSpeaking(false);
            utterance.onerror = (e) => {
                console.error("Speech synthesis error:", e);
                setIsSpeaking(false);
            };
            speechSynthesis.speak(utterance);
        }
    };
    
    const handleCopy = () => {
        if (isCopied) return;
        navigator.clipboard.writeText(message.text).then(() => {
            setIsCopied(true);
            setTimeout(() => setIsCopied(false), 2000);
        }).catch(err => {
            console.error('Failed to copy text: ', err);
        });
    };


    return (
        <div className={`flex items-start gap-4 justify-start ${animationClass}`}>
            <div className="flex-shrink-0 w-8 h-8 flex items-center justify-center bg-gray-200 dark:bg-gray-700 rounded-full">
                <LogoIcon className="w-5 h-5 text-gray-500 dark:text-gray-400" />
            </div>
            <div className="group max-w-xl w-full rounded-2xl shadow-sm bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-200 rounded-bl-lg overflow-hidden">
                <div className="relative w-full aspect-video bg-gray-800 flex items-center justify-center">
                    {error ? <p className="text-red-400 px-4">{error}</p> :
                     videoSrc ? (
                        <>
                            <video 
                                ref={videoRef}
                                src={videoSrc}
                                onLoadedMetadata={handleLoadedMetadata}
                                onTimeUpdate={handleTimeUpdate}
                                onEnded={handleVideoEnd}
                                onClick={togglePlayPause}
                                className="w-full h-full cursor-pointer"
                            />
                            {/* Custom Controls Overlay */}
                            <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-between pointer-events-none">
                                {/* Top part of overlay (empty for now) */}
                                <div></div>
                                
                                {/* Center Play Button (shows when paused) */}
                                {!isPlaying && (
                                    <div className="flex justify-center pointer-events-auto">
                                        <button onClick={togglePlayPause} className="p-4 bg-white/30 rounded-full text-white backdrop-blur-sm hover:bg-white/50 transition-colors" aria-label="Play video">
                                            <PlayIcon className="w-8 h-8" />
                                        </button>
                                    </div>
                                )}
                                
                                {/* Bottom Controls Bar */}
                                <div className="p-3 bg-gradient-to-t from-black/70 via-black/40 to-transparent pointer-events-auto">
                                    {/* Seek Bar */}
                                    <div className="flex items-center gap-2 text-white text-xs mb-1">
                                        <span>{formatTime(currentTime)}</span>
                                        <input
                                            type="range"
                                            min="0"
                                            max="100"
                                            value={progress || 0}
                                            onChange={handleSeek}
                                            className="w-full h-1 bg-white/20 rounded-lg appearance-none cursor-pointer accent-purple-500"
                                            aria-label="Video seek slider"
                                        />
                                        <span>{formatTime(duration)}</span>
                                    </div>
                                    
                                    {/* Control Buttons */}
                                    <div className="flex items-center justify-between">
                                        <button onClick={togglePlayPause} className="text-white p-2" aria-label={isPlaying ? "Pause video" : "Play video"}>
                                            {isPlaying ? <PauseIcon className="w-6 h-6" /> : <PlayIcon className="w-6 h-6" />}
                                        </button>
                                        <div className="flex items-center gap-2">
                                            <button onClick={toggleMute} className="text-white p-2" aria-label={isMuted ? "Unmute video" : "Mute video"}>
                                                {isMuted || volume === 0 ? <SoundOffIcon className="w-6 h-6" /> : <SoundOnIcon className="w-6 h-6" />}
                                            </button>
                                            <input
                                                type="range"
                                                min="0"
                                                max="1"
                                                step="0.05"
                                                value={isMuted ? 0 : volume}
                                                onChange={handleVolumeChange}
                                                className="w-24 h-1 bg-white/20 rounded-lg appearance-none cursor-pointer accent-purple-500"
                                                aria-label="Video volume slider"
                                            />
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </>
                     ) : (
                        <div className="flex items-center gap-2 text-gray-400">
                            <div className="w-5 h-5 border-2 border-gray-400 border-t-transparent rounded-full animate-spin"></div>
                            <span>Loading video...</span>
                        </div>
                     )
                    }
                </div>
                 <div className="px-5 py-3 text-sm italic border-t border-gray-200 dark:border-gray-600 flex justify-between items-center gap-4">
                    <p className="flex-1">"{message.text}"</p>
                    <div className="flex items-center flex-shrink-0">
                        <button
                            onClick={handleCopy}
                            className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors"
                            aria-label={isCopied ? "Copied" : "Copy prompt"}
                            title={isCopied ? "Copied!" : "Copy prompt"}
                        >
                            {isCopied ? <CheckIcon className="w-5 h-5 text-green-500" /> : <CopyIcon className="w-5 h-5 text-gray-500" />}
                        </button>
                        <button 
                            onClick={handleToggleVoice} 
                            className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                            aria-label={isSpeaking ? "Stop voice-over" : "Play voice-over"}
                            disabled={!videoSrc || !('speechSynthesis' in window)}
                            title={!('speechSynthesis' in window) ? "Voice synthesis not supported by your browser" : (isSpeaking ? "Stop voice-over" : "Play voice-over")}
                        >
                            {isSpeaking ? <SoundOnIcon className="w-5 h-5 text-purple-500" /> : <SoundOffIcon className="w-5 h-5 text-gray-500" />}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

const ImageBubble: React.FC<{ message: Message }> = ({ message }) => {
    const animationClass = 'animate-slideInFromLeft';
    const [isCopied, setIsCopied] = useState(false);

    const handleCopy = () => {
        if (isCopied || !message.text) return;
        navigator.clipboard.writeText(message.text).then(() => {
            setIsCopied(true);
            setTimeout(() => setIsCopied(false), 2000);
        }).catch(err => {
            console.error('Failed to copy text: ', err);
        });
    };
    
    return (
        <div className={`flex items-start gap-4 justify-start ${animationClass}`}>
            <div className="flex-shrink-0 w-8 h-8 flex items-center justify-center bg-gray-200 dark:bg-gray-700 rounded-full">
                <LogoIcon className="w-5 h-5 text-gray-500 dark:text-gray-400" />
            </div>
            <div className="max-w-xl w-full rounded-2xl shadow-sm bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-200 rounded-bl-lg overflow-hidden">
                <div className="w-full aspect-square bg-gray-800 flex items-center justify-center">
                    {message.imageUrl ? (
                        <a href={message.imageUrl} target="_blank" rel="noopener noreferrer" title="Open image in new tab">
                           <img src={message.imageUrl} alt={message.text} className="w-full h-full object-cover" />
                        </a>
                    ) : (
                        <div className="flex items-center gap-2 text-gray-400">
                            <span>Error loading image.</span>
                        </div>
                    )}
                </div>
                {message.text && (
                    <div className="px-5 py-3 text-sm italic border-t border-gray-200 dark:border-gray-600 flex justify-between items-center gap-4">
                        <p className="flex-1">"{message.text}"</p>
                        <button
                            onClick={handleCopy}
                            className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors flex-shrink-0"
                            aria-label={isCopied ? "Copied" : "Copy prompt"}
                            title={isCopied ? "Copied!" : "Copy prompt"}
                        >
                            {isCopied ? <CheckIcon className="w-5 h-5 text-green-500" /> : <CopyIcon className="w-5 h-5 text-gray-500" />}
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
};


const AiTextBubble: React.FC<{ message: Message }> = ({ message }) => {
    const [isSpeaking, setIsSpeaking] = useState(false);
    const [isCopied, setIsCopied] = useState(false);
    const animationClass = 'animate-slideInFromLeft';

    // Cleanup effect to stop speech when the component unmounts or message changes
    useEffect(() => {
        return () => {
            if (window.speechSynthesis) {
                speechSynthesis.cancel();
            }
        };
    }, [message.id]);

    const handleToggleVoice = () => {
        if (!('speechSynthesis' in window)) return;

        if (isSpeaking) {
            speechSynthesis.cancel();
            setIsSpeaking(false);
        } else {
            speechSynthesis.cancel(); // Cancel any other speech from other bubbles
            const utterance = new SpeechSynthesisUtterance(message.text);
            utterance.onstart = () => setIsSpeaking(true);
            utterance.onend = () => setIsSpeaking(false);
            utterance.onerror = (e) => {
                console.error("Speech synthesis error:", e);
                setIsSpeaking(false);
            };
            speechSynthesis.speak(utterance);
        }
    };
    
    const handleCopy = () => {
        if (isCopied) return;
        navigator.clipboard.writeText(message.text).then(() => {
            setIsCopied(true);
            setTimeout(() => setIsCopied(false), 2000); // Reset after 2 seconds
        }).catch(err => {
            console.error('Failed to copy text: ', err);
        });
    };

    return (
        <div className={`flex items-start gap-4 justify-start ${animationClass}`}>
            <div className="flex-shrink-0 w-8 h-8 flex items-center justify-center bg-gray-200 dark:bg-gray-700 rounded-full">
                <LogoIcon className="w-5 h-5 text-gray-500 dark:text-gray-400" />
            </div>
            <div className="group relative max-w-xl px-5 py-3 rounded-2xl shadow-sm bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-200 rounded-bl-lg">
                <p className="whitespace-pre-wrap">{message.text}</p>
                {/* Action Buttons */}
                <div className="absolute top-1 right-1 flex items-center gap-0.5 bg-white dark:bg-gray-700 rounded-full opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                    <button
                        onClick={handleCopy}
                        className="p-1.5 rounded-full text-gray-400 dark:text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-600"
                        aria-label={isCopied ? "Copied" : "Copy text"}
                        title={isCopied ? "Copied!" : "Copy text"}
                    >
                        {isCopied ? <CheckIcon className="w-4 h-4 text-green-500" /> : <CopyIcon className="w-4 h-4" />}
                    </button>
                    {'speechSynthesis' in window && (
                        <button 
                            onClick={handleToggleVoice}
                            className="p-1.5 rounded-full text-gray-400 dark:text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-600"
                            aria-label={isSpeaking ? "Stop speaking" : "Read text aloud"}
                            title={isSpeaking ? "Stop speaking" : "Read text aloud"}
                        >
                            {isSpeaking ? <SoundOnIcon className="w-4 h-4 text-purple-500" /> : <SoundOffIcon className="w-4 h-4" />}
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
};


// --- User-Sent Attachment Bubbles ---

const UserAttachmentWrapper: React.FC<{ children: React.ReactNode; messageText?: string }> = ({ children, messageText }) => (
    <div className="flex items-start gap-4 justify-end animate-slideInFromRight">
        <div className="max-w-md flex flex-col items-end">
            <div className="bg-blue-600 rounded-2xl rounded-br-lg overflow-hidden shadow-md">
                {children}
            </div>
            {messageText && (
                <div className="px-4 py-2 mt-1.5 bg-blue-600 text-white rounded-2xl rounded-br-lg shadow-sm">
                    <p className="whitespace-pre-wrap">{messageText}</p>
                </div>
            )}
        </div>
        <div className="flex-shrink-0 w-8 h-8 flex items-center justify-center bg-gray-200 dark:bg-gray-700 text-gray-500 dark:text-gray-400 rounded-full">
            <UserIcon className="w-5 h-5" />
        </div>
    </div>
);

const UserImageAttachment: React.FC<{ message: Message }> = ({ message }) => {
    if (!message.attachment) return null;
    return (
        <UserAttachmentWrapper messageText={message.text}>
            <a href={message.attachment.url} target="_blank" rel="noopener noreferrer">
                <img src={message.attachment.url} alt={message.attachment.name} className="max-w-full h-auto max-h-80 object-contain" />
            </a>
        </UserAttachmentWrapper>
    );
};

const UserVideoAttachment: React.FC<{ message: Message }> = ({ message }) => {
    if (!message.attachment) return null;
    return (
        <UserAttachmentWrapper messageText={message.text}>
            <video src={message.attachment.url} controls className="max-w-full h-auto" />
        </UserAttachmentWrapper>
    );
};

const UserDocumentAttachment: React.FC<{ message: Message }> = ({ message }) => {
    if (!message.attachment) return null;
    return (
        <UserAttachmentWrapper messageText={message.text}>
            <a href={message.attachment.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 p-3 text-white hover:bg-blue-700 transition-colors">
                <FileIcon className="w-8 h-8 flex-shrink-0" />
                <div className="truncate">
                    <p className="text-sm font-medium truncate">{message.attachment.name}</p>
                    <p className="text-xs opacity-80">Click to open</p>
                </div>
            </a>
        </UserAttachmentWrapper>
    );
};


// --- Main Bubble Component ---

const MessageBubble: React.FC<MessageBubbleProps> = ({ message }) => {
  const isUser = message.sender === 'user';
  const animationClass = isUser ? 'animate-slideInFromRight' : 'animate-slideInFromLeft';
  const type = message.type ?? 'text';

  // Handle Loading bubbles
  if (type === 'video_loading' || type === 'image_loading') {
    return (
        <div className={`flex items-start gap-4 justify-start ${animationClass}`}>
            <div className="flex-shrink-0 w-8 h-8 flex items-center justify-center bg-gray-200 dark:bg-gray-700 rounded-full">
                <LogoIcon className="w-5 h-5 text-gray-500 dark:text-gray-400 animate-pulse" />
            </div>
            <div className="max-w-xl px-5 py-3 rounded-2xl shadow-sm bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-200 rounded-bl-lg">
                <div className="flex items-center gap-3">
                    <div className="w-5 h-5 border-2 border-purple-400 border-t-transparent rounded-full animate-spin"></div>
                    <p className="whitespace-pre-wrap">{message.text}</p>
                </div>
            </div>
        </div>
    );
  }

  // Handle AI-generated media
  if (!isUser && type === 'video' && message.videoUrl) {
    return <VideoBubble message={message} />;
  }
  if (!isUser && type === 'image' && message.imageUrl) {
    return <ImageBubble message={message} />;
  }
  
  // Handle User-sent attachments
  if (isUser && message.attachment) {
    switch (message.attachment.type) {
      case 'image': return <UserImageAttachment message={message} />;
      case 'video': return <UserVideoAttachment message={message} />;
      case 'document': return <UserDocumentAttachment message={message} />;
      default: break; // Fallback to text bubble
    }
  }

  // Handle standard text messages
  if (!message.text.trim()) return null; // Don't render bubble if only attachment was sent

  // Render AI text bubble with TTS
  if (!isUser) {
    return <AiTextBubble message={message} />;
  }
  
  // Render User text bubble
  return (
    <div className={`flex items-start gap-4 justify-end ${animationClass}`}>
      <div 
        className="max-w-xl px-5 py-3 rounded-2xl shadow-sm bg-blue-600 text-white rounded-br-lg"
      >
        <p className="whitespace-pre-wrap">{message.text}</p>
      </div>
      <div className="flex-shrink-0 w-8 h-8 flex items-center justify-center bg-gray-200 dark:bg-gray-700 text-gray-500 dark:text-gray-400 rounded-full">
          <UserIcon className="w-5 h-5" />
      </div>
    </div>
  );
};

export default MessageBubble;