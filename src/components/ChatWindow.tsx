import {
  ChatBubbleOvalLeftEllipsisIcon,
  CheckIcon,
  ChevronLeftIcon,
  PaperAirplaneIcon,
  PencilSquareIcon,
  UserPlusIcon,
  UsersIcon,
  VideoCameraIcon,
  XMarkIcon,
} from '@heroicons/react/24/outline';
import type { User } from 'firebase/auth';
import { useEffect, useRef, useState } from 'react';
import { useUserProfiles } from '../hooks/useUserProfiles';
import type { Chat, Message } from '../types';
import AddParticipantsModal from './AddParticipantsModal';
import ParticipantsModal from './ParticipantsModal';

interface ChatWindowProps {
  chat: Chat | undefined;
  messages: Message[];
  onSendMessage: (text: string) => void;
  onStartVideoCall: () => void;
  currentUser: User;
  onAddParticipants: (chatId: string, participantIds: string[]) => Promise<void>;
  onRemoveParticipant: (chatId: string, participantId: string) => Promise<void>;
  onRenameChat: (chatId: string, name: string) => Promise<void>;
  onBackToList: () => void;
}

export default function ChatWindow({
  chat,
  messages,
  onSendMessage,
  onStartVideoCall,
  currentUser,
  onAddParticipants,
  onRemoveParticipant,
  onRenameChat,
  onBackToList,
}: ChatWindowProps) {
  const [inputText, setInputText] = useState('');
  const [isAddParticipantsModalOpen, setIsAddParticipantsModalOpen] = useState(false);
  const [isParticipantsModalOpen, setIsParticipantsModalOpen] = useState(false);
  const [isRenameModalOpen, setIsRenameModalOpen] = useState(false);
  const [renameValue, setRenameValue] = useState('');
  const [isRenaming, setIsRenaming] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const isVideoCallAvailable = chat?.type === 'private';
  const messageUserIds = messages.map((message) => message.userId);
  const participantIds = chat?.participants || [];
  const { profiles } = useUserProfiles([...participantIds, ...messageUserIds]);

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

  const getChatDisplayName = (chat: Chat) => {
    if (chat.type === 'private') {
      const otherParticipantId = chat.participants.find((id) => id !== currentUser.uid);
      if (otherParticipantId) {
        const friendProfile = profiles[otherParticipantId];
        return friendProfile?.displayName || friendProfile?.email || otherParticipantId;
      }
      return 'Приватный чат';
    }
    return chat.name || 'Групповой чат';
  };

  const openRenameModal = () => {
    if (!chat || chat.type !== 'group') return;
    setRenameValue(chat.name || '');
    setIsRenameModalOpen(true);
  };

  const handleRenameSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chat || chat.type !== 'group') return;
    const nextName = renameValue.trim();
    if (!nextName) return;

    setIsRenaming(true);
    try {
      await onRenameChat(chat.id, nextName);
      setIsRenameModalOpen(false);
    } catch (error) {
      console.error('Ошибка переименования чата:', error);
    } finally {
      setIsRenaming(false);
    }
  };

  if (!chat) return null;

  return (
    <div className="flex-1 flex flex-col min-w-0 min-h-0">
      <div className="bg-white border-b border-gray-200 px-4 pb-4 pt-[calc(1rem+env(safe-area-inset-top))] md:pt-4 shrink-0">
        <div className="flex items-center justify-between gap-3 flex-wrap mb-2">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={onBackToList}
              className="md:hidden px-2.5 py-1.5 text-xs sm:text-sm text-gray-700 border border-gray-200 rounded-lg hover:bg-gray-50 flex items-center gap-2"
            >
              <ChevronLeftIcon className="w-4 h-4" />
              Назад
            </button>
            <h2 className="text-lg font-semibold text-gray-800 truncate max-w-[60vw] md:max-w-none">
              {getChatDisplayName(chat)}
            </h2>
          </div>
          <div className="flex gap-2 flex-wrap">
            {chat.type === 'group' && (
              <>
                <button
                  onClick={() => setIsParticipantsModalOpen(true)}
                  className="px-3 py-2 md:px-4 md:py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors flex items-center gap-2 text-sm"
                  type="button"
                >
                  <UsersIcon className="w-4 h-4" />
                  <span className="hidden sm:inline">Участники</span>
                </button>
                <button
                  onClick={openRenameModal}
                  className="px-3 py-2 md:px-4 md:py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors flex items-center gap-2 text-sm"
                  type="button"
                >
                  <PencilSquareIcon className="w-4 h-4" />
                  <span className="hidden sm:inline">Переименовать</span>
                </button>
                <button
                  onClick={() => setIsAddParticipantsModalOpen(true)}
                  className="px-3 py-2 md:px-4 md:py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors flex items-center gap-2 text-sm"
                  type="button"
                >
                  <UserPlusIcon className="w-4 h-4" />
                  <span className="hidden sm:inline">Добавить</span>
                </button>
              </>
            )}
            <button
              onClick={onStartVideoCall}
              className="px-3 py-2 md:px-4 md:py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed flex items-center gap-2 text-sm"
              type="button"
              disabled={!isVideoCallAvailable}
            >
              <VideoCameraIcon className="w-5 h-5" />
              <span className="hidden sm:inline">Видеозвонок</span>
            </button>
          </div>
        </div>
        {chat.type === 'group' && (
          <p className="text-sm text-gray-500">{chat.participants.length} участников</p>
        )}
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 ? (
          <div className="text-center text-gray-500 mt-8 flex flex-col items-center gap-2">
            <ChatBubbleOvalLeftEllipsisIcon className="w-10 h-10 text-gray-300" />
            Нет сообщений. Начните общение!
          </div>
        ) : (
          messages.map((message) => {
            const senderProfile = profiles[message.userId];
            const senderName =
              senderProfile?.displayName ||
              senderProfile?.email ||
              message.userName ||
              message.userId;
            const isMine = message.userId === currentUser.uid;

            const ONLINE_THRESHOLD_MS = 60000;
            const lastActiveAt = senderProfile?.lastActiveAt ?? null;
            const isOnline =
              typeof lastActiveAt === 'number'
                ? Date.now() - lastActiveAt < ONLINE_THRESHOLD_MS
                : false;

            return (
              <div
                key={message.id}
                className={`flex flex-col ${
                  isMine ? 'self-end items-end' : 'self-start items-start'
                }`}
              >
                <div className="text-xs text-gray-500 mb-1 flex items-center gap-1">
                  {!isMine && isOnline && (
                    <span className="w-2 h-2 bg-green-500 rounded-full inline-block" />
                  )}
                  {isMine ? 'Вы' : senderName}
                </div>
                <div
                  className={`rounded-2xl px-4 py-3 shadow-sm border ${
                    isMine
                      ? 'bg-blue-500 text-white border-blue-500'
                      : 'bg-white text-gray-800 border-gray-200'
                  }`}
                >
                  <p>{message.text}</p>
                </div>
                <div className="text-xs mt-1 text-gray-400">
                  {new Date(message.timestamp).toLocaleTimeString('ru-RU', {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </div>
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white border-t border-gray-200 px-4 pt-3 pb-[calc(1rem+env(safe-area-inset-bottom))]"
      >
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder="Введите сообщение..."
            className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <button
            type="submit"
            className="px-6 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors flex items-center justify-center gap-2"
          >
            <PaperAirplaneIcon className="w-5 h-5" />
            Отправить
          </button>
        </div>
      </form>

      {chat.type === 'group' && (
        <AddParticipantsModal
          isOpen={isAddParticipantsModalOpen}
          onClose={() => setIsAddParticipantsModalOpen(false)}
          currentUser={currentUser}
          chatId={chat.id}
          existingParticipants={chat.participants}
          onAddParticipants={async (participantIds) => {
            await onAddParticipants(chat.id, participantIds);
          }}
        />
      )}

      {chat.type === 'group' && (
        <ParticipantsModal
          isOpen={isParticipantsModalOpen}
          onClose={() => setIsParticipantsModalOpen(false)}
          participantIds={chat.participants}
          currentUserId={currentUser.uid}
          profiles={profiles}
          onRemoveParticipant={async (participantId) => {
            await onRemoveParticipant(chat.id, participantId);
          }}
        />
      )}

      {isRenameModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center">
          <div className="bg-white rounded-lg p-6 max-w-md w-full">
            <h3 className="text-lg font-semibold mb-4">Переименовать чат</h3>
            <form onSubmit={handleRenameSubmit}>
              <div className="mb-4">
                <label
                  htmlFor="rename-chat"
                  className="block text-sm font-medium text-gray-700 mb-2"
                >
                  Новое название
                </label>
                <input
                  id="rename-chat"
                  type="text"
                  value={renameValue}
                  onChange={(e) => setRenameValue(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Введите название"
                  required
                />
              </div>
              <div className="flex gap-2 justify-end">
                <button
                  type="button"
                  onClick={() => setIsRenameModalOpen(false)}
                  className="px-4 py-2 text-gray-700 bg-gray-200 rounded-lg hover:bg-gray-300 transition-colors flex items-center gap-2"
                  disabled={isRenaming}
                >
                  <XMarkIcon className="w-4 h-4" />
                  Отмена
                </button>
                <button
                  type="submit"
                  disabled={isRenaming || !renameValue.trim()}
                  className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors disabled:opacity-50 flex items-center gap-2"
                >
                  <CheckIcon className="w-4 h-4" />
                  {isRenaming ? 'Сохранение...' : 'Сохранить'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
