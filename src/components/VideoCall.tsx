import { onChildAdded, push, ref } from 'firebase/database';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { database } from '../config/firebase';
import { useWebRTC } from '../hooks/useWebRTC';
import type { CallOffer } from '../types';

interface VideoCallProps {
  chatId: string;
  userId: string;
  participants: string[];
  onClose: () => void;
}

export default function VideoCall({ chatId, userId, participants, onClose }: VideoCallProps) {
  const otherParticipantId = useMemo(() => {
    if (participants.length !== 2) return null;
    return participants.find((participant) => participant !== userId) || null;
  }, [participants, userId]);
  const [activeCallId, setActiveCallId] = useState<string | null>(null);
  const [currentPeerId, setCurrentPeerId] = useState<string | null>(null);
  const activeCallIdRef = useRef<string | null>(null);
  const currentPeerIdRef = useRef<string | null>(null);
  const isInitiatorRef = useRef(false);
  const isCallActiveRef = useRef(false);

  useEffect(() => {
    activeCallIdRef.current = activeCallId;
  }, [activeCallId]);

  useEffect(() => {
    currentPeerIdRef.current = currentPeerId;
  }, [currentPeerId]);

  const handleIceCandidate = useCallback(
    (candidate: RTCIceCandidateInit) => {
      const callId = activeCallIdRef.current;
      const peerId = currentPeerIdRef.current;
      if (!callId || !peerId) return;
      const callsRef = ref(database, `calls/${chatId}`);
      void push(callsRef, {
        type: 'ice-candidate',
        callId,
        from: userId,
        to: peerId,
        data: candidate,
        timestamp: Date.now(),
      });
    },
    [chatId, userId],
  );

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
  } = useWebRTC({ onIceCandidate: handleIceCandidate });

  const localVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);
  const [isInitiator, setIsInitiator] = useState(false);

  useEffect(() => {
    isInitiatorRef.current = isInitiator;
  }, [isInitiator]);

  useEffect(() => {
    isCallActiveRef.current = isCallActive;
  }, [isCallActive]);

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
    const sessionStart = Date.now();
    const unsubscribe = onChildAdded(callsRef, async (snapshot) => {
      const latestOffer = snapshot.val() as CallOffer | null;
      if (!latestOffer) return;
      if (latestOffer.timestamp < sessionStart) return;
      if (latestOffer.to !== userId) return;

      if (latestOffer.type === 'offer' && !isCallActiveRef.current) {
        setIsInitiator(false);
        setActiveCallId(latestOffer.callId);
        setCurrentPeerId(latestOffer.from);
        await startCall();
        const answer = await createAnswer(latestOffer.data as RTCSessionDescriptionInit);
        await push(callsRef, {
          type: 'answer',
          callId: latestOffer.callId,
          from: userId,
          to: latestOffer.from,
          data: answer,
          timestamp: Date.now(),
        });
      } else if (
        latestOffer.type === 'answer' &&
        isInitiatorRef.current &&
        isCallActiveRef.current &&
        latestOffer.callId === activeCallIdRef.current
      ) {
        await setRemoteDescription(latestOffer.data as RTCSessionDescriptionInit);
      } else if (
        latestOffer.type === 'ice-candidate' &&
        latestOffer.callId === activeCallIdRef.current
      ) {
        await addIceCandidate(latestOffer.data as RTCIceCandidateInit);
      }
    });

    return () => {
      unsubscribe();
    };
  }, [chatId, userId, startCall, createAnswer, addIceCandidate, setRemoteDescription]);

  const handleStartCall = async () => {
    if (!otherParticipantId) return;
    const callId = `${userId}-${Date.now()}`;
    setIsInitiator(true);
    setActiveCallId(callId);
    setCurrentPeerId(otherParticipantId);
    await startCall();
    const offer = await createOffer();
    const callsRef = ref(database, `calls/${chatId}`);
    await push(callsRef, {
      type: 'offer',
      callId,
      from: userId,
      to: otherParticipantId,
      data: offer,
      timestamp: Date.now(),
    });
  };

  const handleEndCall = () => {
    endCall();
    setActiveCallId(null);
    setCurrentPeerId(null);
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
              className="px-6 py-3 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors disabled:bg-gray-500 disabled:cursor-not-allowed"
              disabled={!otherParticipantId}
              type="button"
            >
              Начать звонок
            </button>
          ) : null}
          {!otherParticipantId ? (
            <div className="text-white text-sm self-center">Доступно только в личном чате</div>
          ) : null}
          <button
            onClick={handleEndCall}
            className="px-6 py-3 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors"
            type="button"
          >
            Завершить
          </button>
        </div>
      </div>
    </div>
  );
}
