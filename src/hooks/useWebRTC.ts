import { useRef, useState, useCallback } from 'react';
import { ref, push } from 'firebase/database';
import { database } from '../config/firebase';

interface UseWebRTCReturn {
  localStream: MediaStream | null;
  remoteStream: MediaStream | null;
  isCallActive: boolean;
  startCall: () => Promise<void>;
  endCall: () => void;
  answerCall: (offer: RTCSessionDescriptionInit) => Promise<void>;
  createOffer: () => Promise<RTCSessionDescriptionInit>;
  createAnswer: (offer: RTCSessionDescriptionInit) => Promise<RTCSessionDescriptionInit>;
  addIceCandidate: (candidate: RTCIceCandidateInit) => Promise<void>;
  setRemoteDescription: (description: RTCSessionDescriptionInit) => Promise<void>;
  sendIceCandidate?: (chatId: string, from: string, to: string) => void;
  getPeerConnection: () => RTCPeerConnection | null;
}

export function useWebRTC(): UseWebRTCReturn {
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);
  const [isCallActive, setIsCallActive] = useState(false);
  const peerConnectionRef = useRef<RTCPeerConnection | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);

  const getPeerConnection = useCallback(() => {
    if (!peerConnectionRef.current) {
      const pc = new RTCPeerConnection({
        iceServers: [
          { urls: 'stun:stun.l.google.com:19302' },
          { urls: 'stun:stun1.l.google.com:19302' },
        ],
      });

      pc.ontrack = (event) => {
        console.log('Получен удаленный поток:', event.streams.length, 'потоков');
        if (event.streams && event.streams.length > 0) {
          setRemoteStream(event.streams[0]);
        }
      };

      pc.onconnectionstatechange = () => {
        console.log('Состояние соединения:', pc.connectionState);
      };

      pc.oniceconnectionstatechange = () => {
        console.log('Состояние ICE соединения:', pc.iceConnectionState);
      };

      pc.onicecandidate = null; // Будет установлен позже

      peerConnectionRef.current = pc;
    }
    return peerConnectionRef.current;
  }, []);

  const startCall = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: true,
      });
      console.log('Получен медиа поток:', stream.getTracks().length, 'треков');
      setLocalStream(stream);
      localStreamRef.current = stream;

      const pc = getPeerConnection();
      
      // Удаляем старые треки если есть
      pc.getSenders().forEach((sender) => {
        if (sender.track) {
          pc.removeTrack(sender);
        }
      });

      // Добавляем новые треки
      stream.getTracks().forEach((track) => {
        console.log('Добавляем трек:', track.kind, track.enabled);
        pc.addTrack(track, stream);
      });

      setIsCallActive(true);
      console.log('Звонок активен');
    } catch (error) {
      console.error('Ошибка начала звонка:', error);
      throw error;
    }
  }, [getPeerConnection]);

  const endCall = useCallback(() => {
    console.log('Завершение звонка...');
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => {
        track.stop();
        console.log('Остановлен трек:', track.kind);
      });
      localStreamRef.current = null;
    }
    if (peerConnectionRef.current) {
      peerConnectionRef.current.getSenders().forEach((sender) => {
        if (sender.track) {
          sender.track.stop();
        }
      });
      peerConnectionRef.current.close();
      peerConnectionRef.current = null;
    }
    setLocalStream(null);
    setRemoteStream(null);
    setIsCallActive(false);
    console.log('Звонок завершен');
  }, []);

  const createOffer = useCallback(async () => {
    const pc = getPeerConnection();
    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);
    return offer;
  }, [getPeerConnection]);

  const createAnswer = useCallback(
    async (offer: RTCSessionDescriptionInit) => {
      const pc = getPeerConnection();
      await pc.setRemoteDescription(new RTCSessionDescription(offer));
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      return answer;
    },
    [getPeerConnection],
  );

  const answerCall = useCallback(
    async (offer: RTCSessionDescriptionInit) => {
      try {
        await startCall();
        await createAnswer(offer);
      } catch (error) {
        console.error('Ошибка ответа на звонок:', error);
        throw error;
      }
    },
    [startCall, createAnswer],
  );

  const addIceCandidate = useCallback(
    async (candidate: RTCIceCandidateInit) => {
      const pc = getPeerConnection();
      if (pc && candidate.candidate) {
        await pc.addIceCandidate(new RTCIceCandidate(candidate));
      }
    },
    [getPeerConnection],
  );

  const setRemoteDescription = useCallback(
    async (description: RTCSessionDescriptionInit) => {
      const pc = getPeerConnection();
      await pc.setRemoteDescription(new RTCSessionDescription(description));
    },
    [getPeerConnection],
  );

  const sendIceCandidate = useCallback(
    (chatId: string, from: string, to: string) => {
      const pc = getPeerConnection();
      if (!pc) return;

      pc.onicecandidate = async (event) => {
        if (event.candidate) {
          const callsRef = ref(database, `calls/${chatId}`);
          await push(callsRef, {
            type: 'ice-candidate',
            from,
            to,
            data: event.candidate.toJSON(),
            timestamp: Date.now(),
          });
        }
      };
    },
    [getPeerConnection],
  );

  return {
    localStream,
    remoteStream,
    isCallActive,
    startCall,
    endCall,
    answerCall,
    createOffer,
    createAnswer,
    addIceCandidate,
    setRemoteDescription,
    sendIceCandidate,
    getPeerConnection: () => peerConnectionRef.current,
  };
}
