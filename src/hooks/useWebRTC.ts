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
  const remoteStreamRef = useRef<MediaStream | null>(null);
  const pendingIceCandidatesRef = useRef<RTCIceCandidateInit[]>([]);

  const getPeerConnection = useCallback(() => {
    if (!peerConnectionRef.current) {
      const pc = new RTCPeerConnection({
        iceServers: [
          { urls: 'stun:stun.l.google.com:19302' },
          { urls: 'stun:stun1.l.google.com:19302' },
        ],
      });

      pc.ontrack = (event) => {
        console.log('=== ONTRACK EVENT ===');
        console.log('Получен удаленный поток:', event.streams.length, 'потоков');
        console.log(
          'Трек:',
          event.track.kind,
          event.track.id,
          'enabled:',
          event.track.enabled,
          'readyState:',
          event.track.readyState,
        );

        if (event.streams && event.streams.length > 0) {
          const stream = event.streams[0];
          console.log('Устанавливаем удаленный поток с', stream.getTracks().length, 'треками');

          // Если уже есть поток, добавляем треки к нему
          if (remoteStreamRef.current) {
            event.track && remoteStreamRef.current.addTrack(event.track);
            console.log('Трек добавлен к существующему потоку');
          } else {
            remoteStreamRef.current = stream;
            setRemoteStream(stream);
            console.log('Новый поток установлен');
          }
        } else if (event.track) {
          // Если потоков нет, создаем новый поток из трека
          if (remoteStreamRef.current) {
            remoteStreamRef.current.addTrack(event.track);
            console.log('Трек добавлен к существующему потоку (без streams)');
          } else {
            const stream = new MediaStream([event.track]);
            remoteStreamRef.current = stream;
            console.log('Создан новый поток из трека');
            setRemoteStream(stream);
          }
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
    remoteStreamRef.current = null;
    pendingIceCandidatesRef.current = [];
    setIsCallActive(false);
    console.log('Звонок завершен');
  }, []);

  const applyPendingIceCandidates = useCallback(async () => {
    const pc = getPeerConnection();
    if (!pc || pendingIceCandidatesRef.current.length === 0) return;

    console.log('Применяем', pendingIceCandidatesRef.current.length, 'отложенных ICE кандидатов');
    const candidates = [...pendingIceCandidatesRef.current];
    pendingIceCandidatesRef.current = [];

    for (const candidate of candidates) {
      try {
        if (pc.remoteDescription && candidate.candidate) {
          await pc.addIceCandidate(new RTCIceCandidate(candidate));
          console.log('Отложенный ICE candidate применен');
        }
      } catch (error) {
        console.error('Ошибка применения отложенного ICE candidate:', error);
      }
    }
  }, [getPeerConnection]);

  const createOffer = useCallback(async () => {
    const pc = getPeerConnection();
    console.log('Создаем offer, текущее состояние:', {
      localDescription: pc.localDescription?.type,
      remoteDescription: pc.remoteDescription?.type,
      connectionState: pc.connectionState,
    });
    const offer = await pc.createOffer({
      offerToReceiveAudio: true,
      offerToReceiveVideo: true,
    });
    console.log('Offer создан, устанавливаем local description');
    await pc.setLocalDescription(offer);
    console.log('Local description установлен');
    return offer;
  }, [getPeerConnection]);

  const createAnswer = useCallback(
    async (offer: RTCSessionDescriptionInit) => {
      const pc = getPeerConnection();
      console.log('Создаем answer, текущее состояние:', {
        localDescription: pc.localDescription?.type,
        remoteDescription: pc.remoteDescription?.type,
        senders: pc.getSenders().length,
        receivers: pc.getReceivers().length,
      });

      console.log('Устанавливаем remote description (offer):', offer.type);
      await pc.setRemoteDescription(new RTCSessionDescription(offer));
      console.log('Remote description установлен, создаем answer');

      const answer = await pc.createAnswer({
        offerToReceiveAudio: true,
        offerToReceiveVideo: true,
      });
      console.log('Answer создан, устанавливаем local description');
      await pc.setLocalDescription(answer);
      console.log('Local description установлен');

      // Применяем отложенные ICE кандидаты
      setTimeout(() => {
        applyPendingIceCandidates();
      }, 100);

      console.log('После создания answer:', {
        senders: pc.getSenders().length,
        receivers: pc.getReceivers().length,
      });

      return answer;
    },
    [getPeerConnection, applyPendingIceCandidates],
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
      if (!pc || !candidate.candidate) return;

      // Если remote description еще не установлен, сохраняем кандидата в очередь
      if (!pc.remoteDescription) {
        console.log('Remote description еще не установлен, сохраняем ICE candidate в очередь');
        pendingIceCandidatesRef.current.push(candidate);
        return;
      }

      try {
        console.log('Добавляем ICE candidate:', candidate.candidate.substring(0, 50));
        await pc.addIceCandidate(new RTCIceCandidate(candidate));
        console.log('ICE candidate добавлен');
      } catch (error) {
        console.error('Ошибка добавления ICE candidate:', error);
        // Не бросаем ошибку, так как некоторые кандидаты могут быть устаревшими
      }
    },
    [getPeerConnection],
  );

  const setRemoteDescription = useCallback(
    async (description: RTCSessionDescriptionInit) => {
      const pc = getPeerConnection();
      console.log('Устанавливаем remote description (answer):', description.type);
      try {
        const currentState = pc.remoteDescription;
        if (currentState) {
          console.log('Remote description уже установлен:', currentState.type);
          // Применяем отложенные кандидаты
          applyPendingIceCandidates();
          // Проверяем треки даже если description уже установлен
          const receivers = pc.getReceivers();
          if (receivers.length > 0 && !remoteStreamRef.current) {
            const tracks = receivers.map((r) => r.track).filter(Boolean) as MediaStreamTrack[];
            if (tracks.length > 0) {
              const stream = new MediaStream(tracks);
              remoteStreamRef.current = stream;
              setRemoteStream(stream);
              console.log('Создан поток из существующих треков (уже установлен):', tracks.length);
            }
          }
          return;
        }

        await pc.setRemoteDescription(new RTCSessionDescription(description));
        console.log('Remote description (answer) установлен успешно');

        // Применяем отложенные ICE кандидаты
        setTimeout(() => {
          applyPendingIceCandidates();
        }, 100);

        // Проверяем существующие треки после установки
        setTimeout(() => {
          const receivers = pc.getReceivers();
          console.log('Проверка receivers после установки:', receivers.length);
          if (receivers.length > 0) {
            const tracks = receivers.map((r) => r.track).filter(Boolean) as MediaStreamTrack[];
            if (tracks.length > 0) {
              if (!remoteStreamRef.current) {
                const stream = new MediaStream(tracks);
                remoteStreamRef.current = stream;
                console.log('Создан поток из существующих треков:', tracks.length);
                setRemoteStream(stream);
              } else if (remoteStreamRef.current) {
                // Добавляем новые треки к существующему потоку
                const currentStream = remoteStreamRef.current;
                tracks.forEach((track) => {
                  if (!currentStream.getTracks().includes(track)) {
                    currentStream.addTrack(track);
                    console.log('Трек добавлен к существующему потоку');
                  }
                });
                setRemoteStream(new MediaStream(currentStream.getTracks()));
              }
            }
          }
        }, 200);
      } catch (error) {
        console.error('Ошибка установки remote description:', error);
        throw error;
      }
    },
    [getPeerConnection, applyPendingIceCandidates],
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
