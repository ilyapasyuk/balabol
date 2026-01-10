import { useEffect, useRef, useState } from 'react';
import type { Chat, Message } from '../types';

interface ChatWindowProps {
  chat: Chat | undefined;
  messages: Message[];
  onSendMessage: (text: string) => void;
  onStartVideoCall: () => void;
}

export default function ChatWindow({
  chat,
  messages,
  onSendMessage,
  onStartVideoCall,
}: ChatWindowProps) {
  const [inputText, setInputText] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (inputText.trim()) {
      onSendMessage(inputText);
      setInputText('');
    }
  };

  if (!chat) return null;

  return (
    <div className="flex-1 flex flex-col">
      <div className="bg-white border-b border-gray-200 p-4 flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-gray-800">
            {chat.type === 'private' ? chat.participants.join(', ') : chat.name || 'Групповой чат'}
          </h2>
          {chat.type === 'group' && (
            <p className="text-sm text-gray-500">{chat.participants.length} участников</p>
          )}
        </div>
        <button
          onClick={onStartVideoCall}
          className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
          type="button"
        >
          Видеозвонок
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 ? (
          <div className="text-center text-gray-500 mt-8">Нет сообщений. Начните общение!</div>
        ) : (
          messages.map((message) => (
            <div key={message.id} className="flex flex-col max-w-[70%]">
              <div className="text-xs text-gray-500 mb-1">{message.userName}</div>
              <div className="bg-white rounded-lg p-3 shadow-sm border border-gray-200">
                <p className="text-gray-800">{message.text}</p>
              </div>
              <div className="text-xs text-gray-400 mt-1">
                {new Date(message.timestamp).toLocaleTimeString('ru-RU', {
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </div>
            </div>
          ))
        )}
        <div ref={messagesEndRef} />
      </div>

      <form onSubmit={handleSubmit} className="bg-white border-t border-gray-200 p-4">
        <div className="flex gap-2">
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder="Введите сообщение..."
            className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <button
            type="submit"
            className="px-6 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
          >
            Отправить
          </button>
        </div>
      </form>
    </div>
  );
}
