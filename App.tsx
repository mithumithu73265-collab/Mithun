
import React, { useState, useRef, useEffect, useCallback, FormEvent } from 'react';
import { Chat } from '@google/genai';
import { ChatMessage } from './types';
import { createChatSession } from './services/geminiService';

// --- Icon Components (defined within App.tsx to keep file count low) ---

const SendIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg className={className} viewBox="0 0 24 24" fill="currentColor">
    <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z" />
  </svg>
);

const LoadingIcon: React.FC = () => (
  <div className="flex items-center justify-center space-x-1">
    <div className="w-2 h-2 bg-gray-500 rounded-full animate-bounce [animation-delay:-0.3s]"></div>
    <div className="w-2 h-2 bg-gray-500 rounded-full animate-bounce [animation-delay:-0.15s]"></div>
    <div className="w-2 h-2 bg-gray-500 rounded-full animate-bounce"></div>
  </div>
);

// --- Message Component ---

interface MessageProps {
  message: ChatMessage;
}

const Message: React.FC<MessageProps> = ({ message }) => {
  const isUser = message.role === 'user';
  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'} mb-4`}>
      <div className={`max-w-prose px-4 py-3 rounded-2xl shadow-md ${isUser ? 'bg-blue-500 text-white rounded-br-none' : 'bg-white text-gray-800 rounded-bl-none'}`}>
        {message.role === 'model' && message.text === '' ? (
          <LoadingIcon />
        ) : (
          <p className="whitespace-pre-wrap">{message.text}</p>
        )}
      </div>
    </div>
  );
};


// --- Main App Component ---

function App() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const chatRef = useRef<Chat | null>(null);
  const chatWindowRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    chatRef.current = createChatSession();
    setMessages([
      {
        id: 'init',
        role: 'model',
        text: 'ನಮಸ್ಕಾರ! 🙏 ನಾನು ಫ್ಲೋರಾಬಾಟ್. ತೋಟಗಾರಿಕೆ ಮತ್ತು ಹೂಗಾರಿಕೆ ಬಗ್ಗೆ ನಿಮಗೆ ಹೇಗೆ ಸಹಾಯ ಮಾಡಲಿ? 🌱',
      },
    ]);
  }, []);

  useEffect(() => {
    if (chatWindowRef.current) {
      chatWindowRef.current.scrollTop = chatWindowRef.current.scrollHeight;
    }
  }, [messages]);

  const sendMessage = useCallback(async (e: FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading || !chatRef.current) return;

    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      text: input,
    };

    setIsLoading(true);
    setInput('');
    setMessages((prev) => [...prev, userMessage, { id: 'loading', role: 'model', text: '' }]);

    try {
      const stream = await chatRef.current.sendMessageStream({ message: input });
      let fullResponse = '';
      for await (const chunk of stream) {
        const chunkText = chunk.text;
        fullResponse += chunkText;
        setMessages((prev) =>
          prev.map((msg) =>
            msg.id === 'loading' ? { ...msg, text: fullResponse } : msg
          )
        );
      }
      setMessages((prev) =>
        prev.map((msg) =>
          msg.id === 'loading' ? { ...msg, id: Date.now().toString() + '-bot', text: fullResponse } : msg
        )
      );

    } catch (error) {
      console.error("Gemini API error:", error);
      setMessages((prev) =>
        prev.map((msg) =>
          msg.id === 'loading' ? { ...msg, text: 'ಕ್ಷಮಿಸಿ, ಏನೋ ದೋಷವಾಯಿತು. ದಯವಿಟ್ಟು ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.' } : msg
        )
      );
    } finally {
      setIsLoading(false);
    }
  }, [input, isLoading]);

  return (
    <div className="font-sans bg-gradient-to-b from-red-500 to-yellow-400 h-screen flex flex-col items-center justify-center p-2 md:p-4">
      <div className="w-full max-w-2xl h-full flex flex-col bg-gray-100 bg-opacity-80 backdrop-blur-sm rounded-2xl shadow-2xl overflow-hidden">
        
        <header className="p-4 bg-white bg-opacity-50 border-b border-gray-200 text-center shadow-sm">
          <h1 className="text-xl md:text-2xl font-bold text-gray-800">
            🌸 ಫ್ಲೋರಾಬಾಟ್ – ತೋಟ ಮತ್ತು ಹೂಗಾರಿಕೆಯ ಮಾರ್ಗದರ್ಶಿ 🌿
          </h1>
        </header>

        <div ref={chatWindowRef} className="flex-1 p-6 overflow-y-auto">
          {messages.map((msg) => (
            <Message key={msg.id} message={msg} />
          ))}
        </div>

        <div className="p-4 bg-white bg-opacity-50 border-t border-gray-200">
          <form onSubmit={sendMessage} className="flex items-center space-x-3">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="ಇಲ್ಲಿ ನಿಮ್ಮ ಪ್ರಶ್ನೆ ಕೇಳಿ..."
              disabled={isLoading}
              className="flex-1 p-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none transition duration-200 disabled:bg-gray-200"
            />
            <button
              type="submit"
              disabled={isLoading || !input.trim()}
              className="p-3 bg-blue-500 text-white rounded-full hover:bg-blue-600 disabled:bg-gray-400 disabled:cursor-not-allowed transition-transform transform active:scale-95 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
            >
              <SendIcon className="w-6 h-6" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

export default App;
