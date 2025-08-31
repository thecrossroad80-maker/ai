import { GoogleGenAI, Chat, GenerateContentResponse } from "@google/genai";
import { Message } from '../types';
// FIX: Per guidelines, API_KEY should not be imported from a config file, but from environment variables.
// import { API_KEY } from './config';

let ai: GoogleGenAI | null = null;
let chat: Chat | null = null;

const initializeChat = () => {
  // FIX: Per guidelines, API key must be obtained from process.env.API_KEY.
  // This resolves the original type error and aligns with best practices.
  if (!process.env.API_KEY) {
    console.error("API_KEY environment variable is not set.");
    return;
  }
  if (!ai) {
    // FIX: Per guidelines, initialize with API key from environment variables.
    ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  }
  if (!chat) {
    chat = ai.chats.create({
      model: 'gemini-2.5-flash',
      config: {
        systemInstruction: 'You are a helpful and creative AI assistant. Be concise but informative.',
      },
    });
  }
};

export const sendMessageToAI = async (
  userMessage: string,
  history: Message[],
  attachmentName?: string
): Promise<string> => {
  initializeChat();
  if (!chat) {
    // FIX: Updated error message to reflect the use of environment variables.
    let mockResponse = "I am currently unable to connect. Please check your API_KEY environment variable.";
    if (attachmentName) {
      mockResponse += ` I see you've attached "${attachmentName}".`;
    }
    if (userMessage) {
        mockResponse += ` For now, I'll just echo your message: ${userMessage}`;
    }
    return mockResponse;
  }

  let messageToSend = userMessage;
  if (attachmentName) {
    messageToSend = userMessage
      ? `The user has attached a file named "${attachmentName}" and said: "${userMessage}". Respond to their message in the context of this file.`
      : `The user has attached a file named "${attachmentName}". Acknowledge the file and ask them how you can help with it.`;
  }

  try {
    const response: GenerateContentResponse = await chat.sendMessage({ message: messageToSend });
    return response.text;
  } catch (error) {
    console.error("Error sending message to Gemini:", error);
    return "Sorry, I encountered an error. Please try again.";
  }
};

export const startNewChat = () => {
    chat = null;
    initializeChat();
};

export const generateChatTitle = async (conversation: Message[]): Promise<string> => {
    initializeChat();
    if (!ai) {
        return "Chat Summary";
    }
    try {
        const conversationText = conversation.map(m => `${m.sender}: ${m.text}`).join('\n');
        const prompt = `Summarize the following conversation into a short, concise title of 5 words or less. Respond *only* with the title text, without any preamble, explanation, or quotation marks.\n\nConversation:\n${conversationText}`;

        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt,
            config: {
                thinkingConfig: { thinkingBudget: 0 },
                maxOutputTokens: 15,
            }
        });

        const title = response.text.trim().replace(/^"|"$/g, ''); // Remove leading/trailing quotes
        return title || "Untitled Chat";

    } catch (error) {
        console.error("Error generating chat title:", error);
        return "Chat Summary";
    }
};

const getEnhancedPrompt = async (prompt: string): Promise<string> => {
  // initializeChat is called by the parent function
  if (!ai) {
      console.warn("Gemini AI not initialized. Using original prompt.");
      return prompt;
  }
  try {
      const response = await ai.models.generateContent({
          model: 'gemini-2.5-flash',
          contents: `Enhance the following user prompt for a video generation model to be more descriptive and cinematic. The user prompt is: "${prompt}". Respond *only* with the enhanced prompt text, without any preamble or explanation.`,
          config: {
              thinkingConfig: { thinkingBudget: 0 }
          }
      });
      // Trim and remove potential quotes from the response
      return response.text.trim().replace(/^"(.*)"$/, '$1');
  } catch (error) {
      console.error("Error enhancing prompt:", error);
      // Fallback to original prompt on error
      return prompt;
  }
};

const loadingMessages = [
    "Contacting the video muse...",
    "Warming up the pixels...",
    "Choreographing digital actors...",
    "This can take a few minutes...",
    "Rendering the final cut...",
    "Almost there...",
];

export const generateVideo = async (
  prompt: string,
  onProgress: (message: string) => void
): Promise<{ finalUrl: string, finalPrompt: string }> => {
  initializeChat(); // This ensures `ai` is initialized
  if (!ai) {
    console.error("Gemini AI not initialized. Check API Key.");
    // Simulate a video for demo purposes if no API key
    await new Promise(resolve => setTimeout(resolve, 5000));
    return {
      finalUrl: "https://storage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4",
      finalPrompt: prompt
    };
  }

  onProgress("Enhancing your prompt for better results...");
  const enhancedPrompt = await getEnhancedPrompt(prompt);
  onProgress(`Generating video for: "${enhancedPrompt}"`);

  try {
    let operation = await ai.models.generateVideos({
      model: 'veo-2.0-generate-001',
      prompt: enhancedPrompt,
      config: {
        numberOfVideos: 1
      }
    });

    let messageIndex = 0;
    const interval = setInterval(() => {
        onProgress(loadingMessages[messageIndex % loadingMessages.length]);
        messageIndex++;
    }, 5000); // Update message every 5 seconds

    while (!operation.done) {
      await new Promise(resolve => setTimeout(resolve, 10000)); // Poll every 10 seconds
      operation = await ai.operations.getVideosOperation({ operation: operation });
    }
    
    clearInterval(interval);

    const downloadLink = operation.response?.generatedVideos?.[0]?.video?.uri;
    if (!downloadLink) {
        throw new Error("Video generation failed or returned no link.");
    }

    return { finalUrl: downloadLink, finalPrompt: enhancedPrompt };
  } catch (error) {
    console.error("Error generating video with Gemini:", error);
    if (error instanceof Error && (error.message.includes('quota') || error.message.includes('RESOURCE_EXHAUSTED'))) {
        throw new Error("Video generation failed due to high demand (quota exceeded). Please try again later.");
    }
    throw new Error("Sorry, I was unable to generate the video.");
  }
};

export const generateImage = async (prompt: string): Promise<string> => {
  initializeChat(); // Ensures 'ai' is initialized
  if (!ai) {
    console.error("Gemini AI not initialized. Check API Key.");
    // Simulate an image for demo purposes if no API key
    await new Promise(resolve => setTimeout(resolve, 3000));
    // Using a placeholder image service
    return `https://picsum.photos/seed/${encodeURIComponent(prompt)}/512/512`;
  }

  try {
    const response = await ai.models.generateImages({
        model: 'imagen-4.0-generate-001',
        prompt: prompt,
        config: {
          numberOfImages: 1,
          outputMimeType: 'image/jpeg',
          aspectRatio: '1:1',
        },
    });

    if (response.generatedImages && response.generatedImages.length > 0) {
        const base64ImageBytes: string = response.generatedImages[0].image.imageBytes;
        return `data:image/jpeg;base64,${base64ImageBytes}`;
    } else {
        throw new Error("Image generation failed to return an image.");
    }

  } catch (error) {
    console.error("Error generating image with Gemini:", error);
    if (error instanceof Error && (error.message.includes('quota') || error.message.includes('RESOURCE_EXHAUSTED'))) {
        throw new Error("Image generation failed due to high demand (quota exceeded). Please try again later.");
    }
    throw new Error("Sorry, I was unable to generate the image.");
  }
};

// Helper to convert File to base64
const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => {
            const result = reader.result as string;
            // remove the "data:mime/type;base64," prefix
            resolve(result.split(',')[1]); 
        };
        reader.onerror = error => reject(error);
    });
};

export const describeImage = async (file: File): Promise<string> => {
    initializeChat(); // Ensures 'ai' is initialized
    if (!ai) {
        console.error("Gemini AI not initialized. Check API Key.");
        return "Could not describe the image because the AI service is unavailable.";
    }

    try {
        const base64Data = await fileToBase64(file);

        const imagePart = {
            inlineData: {
                mimeType: file.type,
                data: base64Data,
            },
        };

        const textPart = {
            text: "Describe this image in detail. Be thorough and objective.",
        };

        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: { parts: [imagePart, textPart] },
        });
        
        return response.text;

    } catch (error) {
        console.error("Error describing image with Gemini:", error);
        return "Sorry, an error occurred while trying to describe the image.";
    }
};