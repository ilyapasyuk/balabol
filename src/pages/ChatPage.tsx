import { ChatBubbleLeftRightIcon } from '@heroicons/react/24/outline';
import { useState } from 'react';
import ChatSidebar from '../components/ChatSidebar';
import ChatWindow from '../components/ChatWindow';
import VideoCall from '../components/VideoCall';
import { useAuth } from '../hooks/useAuth';
import { useChat } from '../hooks/useChat';
import { useChats } from '../hooks/useChats';
import { useUserInfo } from '../hooks/useUserInfo';

export default function ChatPage() {
  const { user, signOut } = useAuth();
  const { userInfo } = useUserInfo(user?.uid || null);
  const {
    chats,
    loading: chatsLoading,
    addParticipantsToChat,
    renameGroupChat,
    removeParticipantFromChat,
  } = useChats(user?.uid || null);
  const [selectedChatId, setSelectedChatId] = useState<string | null>(null);
  const [isVideoCallActive, setIsVideoCallActive] = useState(false);
  const { messages, sendMessage } = useChat(selectedChatId);

  const selectedChat = chats.find((chat) => chat.id === selectedChatId);

  if (!user) return null;

  const currentDisplayName = userInfo?.displayName ?? user.displayName ?? 'Пользователь';

  return (
    <div className="flex h-[100dvh] bg-gray-50 flex-col md:flex-row">
      <div className={`${selectedChatId ? 'hidden' : 'flex'} md:flex flex-1 md:flex-none min-h-0`}>
        <ChatSidebar
          chats={chats}
          loading={chatsLoading}
          selectedChatId={selectedChatId}
          onSelectChat={setSelectedChatId}
          user={user}
          currentUserDisplayName={currentDisplayName}
          onSignOut={signOut}
        />
      </div>
      {selectedChatId ? (
        <>
          <ChatWindow
            chat={selectedChat}
            messages={messages}
            onSendMessage={(text) => sendMessage(text, user.uid)}
            onStartVideoCall={() => setIsVideoCallActive(true)}
            currentUser={user}
            onAddParticipants={async (chatId, participantIds) => {
              await addParticipantsToChat(chatId, participantIds);
            }}
            onRemoveParticipant={async (chatId, participantId) => {
              await removeParticipantFromChat(chatId, participantId, user.uid);
            }}
            onRenameChat={async (chatId, name) => {
              await renameGroupChat(chatId, name, user.uid);
            }}
            onBackToList={() => setSelectedChatId(null)}
          />
          {isVideoCallActive && (
            <VideoCall
              chatId={selectedChatId}
              userId={user.uid}
              participants={selectedChat?.participants || []}
              onClose={() => setIsVideoCallActive(false)}
            />
          )}
        </>
      ) : (
        <div className="hidden md:flex flex-1 items-center justify-center text-gray-500">
          <div className="text-center">
            <div className="flex justify-center mb-3">
              <ChatBubbleLeftRightIcon className="w-10 h-10 text-gray-300" />
            </div>
            <h2 className="text-2xl font-semibold mb-2">Выберите чат</h2>
            <p>Выберите существующий чат или создайте новый</p>
          </div>
        </div>
      )}
    </div>
  );
}
