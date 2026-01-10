import { useState } from 'react';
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
  const { messages, sendMessage } = useChat(selectedChatId);

  const selectedChat = chats.find((chat) => chat.id === selectedChatId);

  if (!user) return null;

  return (
    <div className="flex h-screen bg-gray-50">
      <ChatSidebar
        chats={chats}
        loading={chatsLoading}
        selectedChatId={selectedChatId}
        onSelectChat={setSelectedChatId}
        user={user}
        onSignOut={signOut}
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
        <div className="flex-1 flex items-center justify-center text-gray-500">
          <div className="text-center">
            <h2 className="text-2xl font-semibold mb-2">Выберите чат</h2>
            <p>Выберите существующий чат или создайте новый</p>
          </div>
        </div>
      )}
    </div>
  );
}
