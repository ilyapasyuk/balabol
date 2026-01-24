export interface User {
  uid: string;
  displayName: string | null;
  email: string | null;
  photoURL: string | null;
}

export interface Message {
  id: string;
  text: string;
  userId: string;
  userName?: string;
  timestamp: number;
}

export interface Chat {
  id: string;
  name?: string;
  type: 'private' | 'group';
  participants: string[];
  createdBy?: string;
  createdAt: number;
  lastMessageTime: number;
}

export interface CallOffer {
  type: 'offer' | 'answer' | 'ice-candidate';
  callId: string;
  from: string;
  to: string;
  data: RTCSessionDescriptionInit | RTCIceCandidateInit;
  timestamp: number;
}
