import {
  ArrowsPointingInIcon,
  ArrowsPointingOutIcon,
  PhoneXMarkIcon,
  VideoCameraIcon,
} from '@heroicons/react/24/outline';
import { get, off, onValue, push, ref, remove, set } from 'firebase/database';
import { useEffect, useRef, useState } from 'react';
import { database } from '../config/firebase';

interface VideoCallProps {
  chatId: string;
  userId: string;
  participants: string[];
  onClose: () => void;
}

const createPeerConnection = () =>
  new RTCPeerConnection({
    iceServers: [{ urls: 'stun:stun.l.google.com:19302' }],
  });

export default function VideoCall({ chatId, userId, participants, onClose }: VideoCallProps) {
  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteVideoRef = useRef<HTMLVideoElement | null>(null);
  const peerConnectionRef = useRef<RTCPeerConnection | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const isInitiatorRef = useRef(false);
  const offerCandidatesSeenRef = useRef<Set<string>>(new Set());
  const answerCandidatesSeenRef = useRef<Set<string>>(new Set());
  const [status, setStatus] = useState('Подключение...');
  const [error, setError] = useState<string | null>(null);
  const [isDocked, setIsDocked] = useState(false);

  useEffect(() => {
    let isActive = true;

    const peerConnection = createPeerConnection();
    peerConnectionRef.current = peerConnection;

    const updateConnectionStatus = (state: RTCPeerConnectionState) => {
      if (!isActive) return;
      switch (state) {
        case 'connected':
          setStatus('Соединено');
          break;
        case 'connecting':
          setStatus('Соединение...');
          break;
        case 'disconnected':
          setStatus('Связь прервана');
          break;
        case 'failed':
          setStatus('Ошибка соединения');
          break;
        case 'closed':
          setStatus('Звонок завершен');
          break;
        default:
          setStatus('Подключение...');
      }
    };

    peerConnection.onconnectionstatechange = () => {
      updateConnectionStatus(peerConnection.connectionState);
    };

    peerConnection.onicecandidate = (event) => {
      if (!event.candidate) return;
      const candidatesRef = ref(
        database,
        `calls/${chatId}/${isInitiatorRef.current ? 'offerCandidates' : 'answerCandidates'}`,
      );
      void push(candidatesRef, event.candidate.toJSON());
    };

    peerConnection.ontrack = (event) => {
      if (remoteVideoRef.current) {
        remoteVideoRef.current.srcObject = event.streams[0];
      }
      if (isActive) {
        setStatus('Соединено');
      }
    };

    const offerRef = ref(database, `calls/${chatId}/offer`);
    const answerRef = ref(database, `calls/${chatId}/answer`);
    const offerCandidatesRef = ref(database, `calls/${chatId}/offerCandidates`);
    const answerCandidatesRef = ref(database, `calls/${chatId}/answerCandidates`);
    const callRef = ref(database, `calls/${chatId}`);

    const handleRemoteCandidate = async (candidate: RTCIceCandidateInit) => {
      if (!peerConnectionRef.current) return;
      try {
        await peerConnectionRef.current.addIceCandidate(new RTCIceCandidate(candidate));
      } catch {
        // ignore invalid candidates during teardown
      }
    };

    const listenForCandidates = (candidatesRef: ReturnType<typeof ref>, seenSet: Set<string>) =>
      onValue(candidatesRef, (snapshot) => {
        snapshot.forEach((child) => {
          if (!child.key) return;
          if (!seenSet.has(child.key)) {
            seenSet.add(child.key);
            void handleRemoteCandidate(child.val() as RTCIceCandidateInit);
          }
        });
      });

    const initMedia = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
        localStreamRef.current = stream;
        if (localVideoRef.current) {
          localVideoRef.current.srcObject = stream;
        }
        stream.getTracks().forEach((track) => peerConnection.addTrack(track, stream));

        const offerSnapshot = await get(offerRef);
        if (offerSnapshot.exists()) {
          isInitiatorRef.current = false;
          setStatus('Подключение к собеседнику');
          const offerData = offerSnapshot.val() as RTCSessionDescriptionInit;
          await peerConnection.setRemoteDescription(
            new RTCSessionDescription({ sdp: offerData.sdp, type: offerData.type }),
          );
          const answer = await peerConnection.createAnswer();
          await peerConnection.setLocalDescription(answer);
          await set(answerRef, {
            sdp: peerConnection.localDescription?.sdp,
            type: peerConnection.localDescription?.type,
            from: userId,
          });
          listenForCandidates(offerCandidatesRef, offerCandidatesSeenRef.current);
        } else {
          isInitiatorRef.current = true;
          setStatus('Ожидание второго участника');
          await set(callRef, { active: true, startedAt: Date.now() });
          const offer = await peerConnection.createOffer();
          await peerConnection.setLocalDescription(offer);
          await set(offerRef, {
            sdp: peerConnection.localDescription?.sdp,
            type: peerConnection.localDescription?.type,
            from: userId,
          });
          listenForCandidates(answerCandidatesRef, answerCandidatesSeenRef.current);
        }

        onValue(answerRef, async (snapshot) => {
          if (!isInitiatorRef.current) return;
          if (!snapshot.exists()) return;
          if (peerConnection.remoteDescription) return;
          const answerData = snapshot.val() as RTCSessionDescriptionInit;
          await peerConnection.setRemoteDescription(
            new RTCSessionDescription({ sdp: answerData.sdp, type: answerData.type }),
          );
        });

        onValue(callRef, (snapshot) => {
          if (!snapshot.exists() && isActive) {
            setStatus('Звонок завершен');
          }
        });
      } catch (err) {
        if (isActive) {
          setError('Нет доступа к камере или микрофону');
        }
      }
    };

    void initMedia();

    return () => {
      isActive = false;
      remove(callRef);
      off(answerRef);
      off(offerRef);
      off(offerCandidatesRef);
      off(answerCandidatesRef);
      peerConnection.getSenders().forEach((sender) => sender.track?.stop());
      peerConnection.close();
      localStreamRef.current?.getTracks().forEach((track) => track.stop());
      localStreamRef.current = null;
      peerConnectionRef.current = null;
    };
  }, [chatId, userId]);

  const participantCount = participants.length;

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 ${
        isDocked
          ? 'bg-black/70 md:bg-transparent md:items-start md:justify-end md:pointer-events-none'
          : 'bg-black/70'
      }`}
    >
      <div
        className={`bg-white rounded-xl shadow-xl w-full p-4 space-y-4 overflow-y-auto pointer-events-auto ${
          isDocked
            ? 'max-h-[calc(100dvh-1.5rem)] sm:max-h-[calc(100dvh-3rem)] md:max-h-[70dvh] md:w-[420px] md:max-w-[420px] md:mt-6'
            : 'max-w-4xl max-h-[calc(100dvh-1.5rem)] sm:max-h-[calc(100dvh-3rem)]'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <button
              type="button"
              onClick={() => setIsDocked((prev) => !prev)}
              className="hidden md:flex items-center gap-2 text-left"
            >
              <h3 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
                <VideoCameraIcon className="w-5 h-5" />
                Видеозвонок
              </h3>
            </button>
            <h3 className="md:hidden text-lg font-semibold text-gray-800 flex items-center gap-2">
              <VideoCameraIcon className="w-5 h-5" />
              Видеозвонок
            </h3>
            <p className="text-sm text-gray-500">
              {status}
              {participantCount > 0 ? ` • участников: ${participantCount}` : ''}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsDocked((prev) => !prev)}
              className="flex items-center justify-center w-10 h-10 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
              aria-label={isDocked ? 'Развернуть видеозвонок' : 'Свернуть видеозвонок'}
              title={isDocked ? 'Развернуть' : 'Свернуть'}
            >
              {isDocked ? (
                <ArrowsPointingOutIcon className="w-5 h-5" />
              ) : (
                <ArrowsPointingInIcon className="w-5 h-5" />
              )}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors flex items-center gap-2"
            >
              <PhoneXMarkIcon className="w-5 h-5" />
              Завершить
            </button>
          </div>
        </div>

        {error && (
          <div className="bg-red-50 text-red-700 border border-red-200 rounded-lg p-3 text-sm">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-4">
          <div className="bg-gray-900 rounded-lg overflow-hidden relative aspect-video max-h-[35dvh] md:max-h-none">
            <video
              ref={localVideoRef}
              autoPlay
              muted
              playsInline
              className="w-full h-full object-cover"
            />
            <span className="absolute bottom-2 left-2 text-xs text-white bg-black/60 px-2 py-1 rounded">
              Вы
            </span>
          </div>
          <div className="bg-gray-900 rounded-lg overflow-hidden relative aspect-video max-h-[35dvh] md:max-h-none">
            <video
              ref={remoteVideoRef}
              autoPlay
              playsInline
              className="w-full h-full object-cover"
            />
            <span className="absolute bottom-2 left-2 text-xs text-white bg-black/60 px-2 py-1 rounded">
              Собеседник
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
