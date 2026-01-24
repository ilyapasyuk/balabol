import type { User } from 'firebase/auth';
import { useState } from 'react';
import { useChats } from '../hooks/useChats';
import { ChatBubbleLeftRightIcon, PlusIcon, XMarkIcon } from '@heroicons/react/24/outline';

interface CreateChatModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: User;
}

export default function CreateChatModal({ isOpen, onClose, currentUser }: CreateChatModalProps) {
  const { createGroupChat } = useChats(currentUser.uid);
  const [chatName, setChatName] = useState('');
  const [participantEmails, setParticipantEmails] = useState('');
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatName.trim()) return;

    setLoading(true);
    try {
      // В реальном приложении здесь нужно получить userId по email
      // Для примера используем пустой массив
      await createGroupChat(chatName.trim(), currentUser.uid, []);
      setChatName('');
      setParticipantEmails('');
      onClose();
    } catch (error) {
      console.error('Ошибка создания чата:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center">
      <div className="bg-white rounded-lg p-6 max-w-md w-full">
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <ChatBubbleLeftRightIcon className="w-5 h-5" />
          Создать групповой чат
        </h2>
        <form onSubmit={handleSubmit}>
          <div className="mb-4">
            <label htmlFor="chat-name" className="block text-sm font-medium text-gray-700 mb-2">
              Название чата
            </label>
            <input
              id="chat-name"
              type="text"
              value={chatName}
              onChange={(e) => setChatName(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Введите название"
              required
            />
          </div>
          <div className="mb-4">
            <label
              htmlFor="participant-emails"
              className="block text-sm font-medium text-gray-700 mb-2"
            >
              Участники (email через запятую)
            </label>
            <input
              id="participant-emails"
              type="text"
              value={participantEmails}
              onChange={(e) => setParticipantEmails(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="user1@example.com, user2@example.com"
            />
          </div>
          <div className="flex gap-2 justify-end">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-gray-700 bg-gray-200 rounded-lg hover:bg-gray-300 transition-colors flex items-center gap-2"
            >
              <XMarkIcon className="w-4 h-4" />
              Отмена
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors disabled:opacity-50 flex items-center gap-2"
            >
              <PlusIcon className="w-4 h-4" />
              {loading ? 'Создание...' : 'Создать'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
