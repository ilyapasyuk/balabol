import { useState, useEffect } from 'react';
import { useAuth } from '../hooks/useAuth';
import { useChats } from '../hooks/useChats';
import { useChat } from '../hooks/useChat';
import ChatSidebar from '../components/ChatSidebar';
import ChatWindow from '../components/ChatWindow';
import VideoCall from '../components/VideoCall';

export default function ChatPage() {
  const { user, signOut } = useAuth();
  const { chats, loading: chatsLoading, addParticipantsToChat } = useChats(user?.uid || null);
  const [selectedChatId, setSelectedChatId] = useState<string | null>(null);
  const [isVideoCallActive, setIsVideoCallActive] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const { messages, sendMessage } = useChat(selectedChatId);

  const selectedChat = chats.find((chat) => chat.id === selectedChatId);

  // Закрываем сайдбар при выборе чата на мобильных
  useEffect(() => {
    if (selectedChatId && window.innerWidth < 768) {
      setIsSidebarOpen(false);
    }
  }, [selectedChatId]);

  // Открываем сайдбар когда нет выбранного чата на мобильных
  useEffect(() => {
    if (!selectedChatId && window.innerWidth < 768) {
      setIsSidebarOpen(true);
    }
  }, [selectedChatId]);

  const handleSelectChat = (chatId: string) => {
    setSelectedChatId(chatId);
    if (window.innerWidth < 768) {
      setIsSidebarOpen(false);
    }
  };

  if (!user) return null;

  return (
    <div className="flex h-screen bg-gray-50 overflow-hidden">
      <ChatSidebar
        chats={chats}
        loading={chatsLoading}
        selectedChatId={selectedChatId}
        onSelectChat={handleSelectChat}
        user={user}
        onSignOut={signOut}
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
      />
      {selectedChatId ? (
        <>
          <ChatWindow
            chat={selectedChat}
            messages={messages}
            onSendMessage={(text) => sendMessage(text, user.uid, user.displayName || 'Аноним')}
            onStartVideoCall={() => setIsVideoCallActive(true)}
            currentUser={user}
            onAddParticipants={async (chatId, participantIds) => {
              await addParticipantsToChat(chatId, participantIds);
            }}
            onBack={() => {
              setSelectedChatId(null);
              if (window.innerWidth < 768) {
                setIsSidebarOpen(true);
              }
            }}
          />
          {isVideoCallActive && selectedChat && (
            <VideoCall
              chatId={selectedChatId}
              userId={user.uid}
              participants={selectedChat.participants}
              onClose={() => setIsVideoCallActive(false)}
            />
          )}
        </>
      ) : (
        <div className="flex-1 flex items-center justify-center bg-gradient-to-br from-gray-50 to-gray-100 md:flex hidden">
          <div className="text-center max-w-md px-6">
            <div className="mb-6 flex justify-center">
              <div className="relative">
                <div className="absolute inset-0 bg-blue-100 rounded-full blur-xl opacity-50"></div>
                <div className="relative bg-gradient-to-br from-blue-500 to-blue-600 rounded-full p-6 shadow-lg">
                  <svg
                    className="w-16 h-16 text-white"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <title>Chat Icon</title>
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
                    />
                  </svg>
                </div>
              </div>
            </div>
            <h2 className="text-3xl font-bold text-gray-800 mb-3">Выберите чат</h2>
            <p className="text-gray-600 text-lg mb-1">
              Выберите существующий чат из списка слева
            </p>
            <p className="text-gray-500 text-sm">
              или создайте новый групповой чат
            </p>
            <div className="mt-8 flex justify-center gap-2">
              <div className="flex items-center gap-2 text-gray-400">
                <svg
                  className="w-5 h-5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <title>
                    Plus Icon
                  </title>
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 4v16m8-8H4"
                  />
                </svg>
                <span className="text-xs">Создать чат</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
