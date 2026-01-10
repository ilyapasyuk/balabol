import { useEffect, useRef, useState } from 'react';
import { ref, onValue, push, off } from 'firebase/database';
import { database } from '../config/firebase';
import { useWebRTC } from '../hooks/useWebRTC';
import type { CallOffer } from '../types';

interface VideoCallProps {
  chatId: string;
  userId: string;
  onClose: () => void;
}








export default function VideoCall({ chatId, userId, onClose }: VideoCallProps) {
  const {
    localStream,
    remoteStream,
    isCallActive,
    startCall,
    endCall,
    createOffer,
    createAnswer,
    addIceCandidate,
    setRemoteDescription,
  } = useWebRTC();

  const localVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);
  const [isInitiator, setIsInitiator] = useState(false);
  const callRef = useRef<ReturnType<typeof onValue> | null>(null);

  useEffect(() => {
    if (localStream && localVideoRef.current) {
      localVideoRef.current.srcObject = localStream;
    }
  }, [localStream]);

  useEffect(() => {
    if (remoteStream && remoteVideoRef.current) {
      remoteVideoRef.current.srcObject = remoteStream;
    }
  }, [remoteStream]);

  useEffect(() => {
    const callsRef = ref(database, `calls/${chatId}`);
    callRef.current = onValue(callsRef, async (snapshot) => {
      const data = snapshot.val();
      if (!data) return;

      const offers = Object.values(data) as CallOffer[];
      const latestOffer = offers
        .filter((offer) => offer.to === userId)
        .sort((a, b) => b.timestamp - a.timestamp)[0];

      if (!latestOffer) return;

      if (latestOffer.type === 'offer' && !isCallActive) {
        setIsInitiator(false);
        await startCall();
        const answer = await createAnswer(latestOffer.data as RTCSessionDescriptionInit);
        await push(callsRef, {
          type: 'answer',
          from: userId,
          to: latestOffer.from,
          data: answer,
          timestamp: Date.now(),
        });
      } else if (latestOffer.type === 'answer' && isInitiator && isCallActive) {
        await setRemoteDescription(latestOffer.data as RTCSessionDescriptionInit);
      } else if (latestOffer.type === 'ice-candidate') {
        await addIceCandidate(latestOffer.data as RTCIceCandidateInit);
      }
    });

    return () => {
      if (callRef.current) {
        off(callsRef, 'value', callRef.current);
      }
    };
  }, [chatId, userId, isCallActive, isInitiator, startCall, createAnswer, addIceCandidate]);

  const handleStartCall = async () => {
    setIsInitiator(true);
    await startCall();
    const offer = await createOffer();
    const callsRef = ref(database, `calls/${chatId}`);
    await push(callsRef, {
      type: 'offer',
      from: userId,
      to: chatId,
      data: offer,
      timestamp: Date.now(),
    });
  };

  const handleEndCall = () => {
    endCall();
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-90 z-50 flex items-center justify-center">
      <div className="relative w-full h-full max-w-6xl max-h-[90vh] flex flex-col">
        <div className="flex-1 grid grid-cols-2 gap-4 p-4">
          <div className="relative bg-gray-900 rounded-lg overflow-hidden">
            <video
              ref={localVideoRef}
              autoPlay
              muted
              playsInline
              className="w-full h-full object-cover"
            />
            <div className="absolute bottom-4 left-4 text-white bg-black bg-opacity-50 px-3 py-1 rounded">
              Вы
            </div>
          </div>
          <div className="relative bg-gray-900 rounded-lg overflow-hidden">
            {remoteStream ? (
              <video
                ref={remoteVideoRef}
                autoPlay
                playsInline
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="flex items-center justify-center h-full text-white">
                Ожидание подключения...
              </div>
            )}
            <div className="absolute bottom-4 left-4 text-white bg-black bg-opacity-50 px-3 py-1 rounded">
              Собеседник
            </div>
          </div>
        </div>

        <div className="flex justify-center gap-4 p-4">
          {!isCallActive ? (
            <button
              onClick={handleStartCall}
              className="px-6 py-3 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors"
            >
              Начать звонок
            </button>
          ) : null}
          <button
            onClick={handleEndCall}
            className="px-6 py-3 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors"
          >
            Завершить
          </button>
        </div>
      </div>
    </div>
  );
}
