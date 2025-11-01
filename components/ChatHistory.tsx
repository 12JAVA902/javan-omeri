import React, { useEffect, useRef } from 'react';
import { Message, Role } from '../types';

interface ChatHistoryProps {
  messages: Message[];
}

const ChatHistory: React.FC<ChatHistoryProps> = ({ messages }) => {
  const endOfMessagesRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endOfMessagesRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  return (
    <div className="flex-grow p-4 overflow-y-auto">
      <div className="max-w-4xl mx-auto space-y-6">
        {messages.map((message, index) => (
          <div
            key={index}
            className={`flex items-start gap-4 ${message.role === Role.USER ? 'justify-end' : 'justify-start'}`}
          >
            {message.role === Role.MODEL && (
              <div className="w-8 h-8 flex-shrink-0 bg-blue-900/50 border border-blue-500/50 rounded-full flex items-center justify-center text-blue-400 font-bold text-sm">
                K
              </div>
            )}
            <div
              className={`max-w-md md:max-w-lg p-3 rounded-2xl text-white ${
                message.role === Role.USER
                  ? 'bg-gray-700 rounded-br-none'
                  : 'bg-blue-900/70 rounded-bl-none'
              }`}
            >
              {message.imageUrl && (
                <img 
                  src={message.imageUrl} 
                  alt="User upload" 
                  className="rounded-lg mb-2 max-w-full h-auto"
                />
              )}
              <p className="text-sm md:text-base leading-relaxed">{message.text}</p>
            </div>
             {message.role === Role.USER && (
              <div className="w-8 h-8 flex-shrink-0 bg-gray-800 border border-gray-600 rounded-full flex items-center justify-center text-gray-400 font-bold text-sm">
                U
              </div>
            )}
          </div>
        ))}
      </div>
      <div ref={endOfMessagesRef} />
    </div>
  );
};

export default ChatHistory;
