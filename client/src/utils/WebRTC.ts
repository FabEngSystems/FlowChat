const STUN_SERVERS = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
  ],
};

export type PeerEventCallback = {
  onTrack: (userId: string, stream: MediaStream) => void;
  onRemoveTrack: (userId: string) => void;
  onIceConnectionStateChange: (userId: string, state: string) => void;
};

export class WebRTCPeer {
  private peerConnection: RTCPeerConnection;
  private userId: string;
  private localStream: MediaStream | null = null;
  private callbacks: PeerEventCallback;

  constructor(userId: string, callbacks: PeerEventCallback) {
    this.userId = userId;
    this.callbacks = callbacks;
    this.peerConnection = new RTCPeerConnection(STUN_SERVERS);

    this.peerConnection.ontrack = (event) => {
      if (event.streams[0]) {
        this.callbacks.onTrack(userId, event.streams[0]);
      }
    };

    this.peerConnection.oniceconnectionstatechange = () => {
      this.callbacks.onIceConnectionStateChange(
        userId,
        this.peerConnection.iceConnectionState
      );
    };

    this.peerConnection.onicecandidate = (event) => {
      if (event.candidate) {
        // This will be handled by the VoiceContext to emit via socket
        this.onIceCandidateCallback?.(event.candidate);
      }
    };
  }

  onIceCandidateCallback: ((candidate: RTCIceCandidate) => void) | null = null;

  async setLocalStream(stream: MediaStream) {
    this.localStream = stream;
    stream.getTracks().forEach((track) => {
      if (this.localStream) {
        this.peerConnection.addTrack(track, this.localStream);
      }
    });
  }

  async createOffer(): Promise<RTCSessionDescriptionInit> {
    const offer = await this.peerConnection.createOffer();
    await this.peerConnection.setLocalDescription(offer);
    return offer;
  }

  async createAnswer(): Promise<RTCSessionDescriptionInit> {
    const answer = await this.peerConnection.createAnswer();
    await this.peerConnection.setLocalDescription(answer);
    return answer;
  }

  async setRemoteDescription(desc: RTCSessionDescriptionInit) {
    await this.peerConnection.setRemoteDescription(new RTCSessionDescription(desc));
  }

  async addIceCandidate(candidate: RTCIceCandidateInit) {
    try {
      await this.peerConnection.addIceCandidate(new RTCIceCandidate(candidate));
    } catch (e) {
      console.warn('Failed to add ICE candidate:', e);
    }
  }

  replaceVideoTrack(track: MediaStreamTrack) {
    const sender = this.peerConnection.getSenders()?.find((s) => s.track?.kind === 'video');
    if (sender) {
      sender.replaceTrack(track);
    } else if (this.localStream) {
      this.peerConnection.addTrack(track, this.localStream);
    }
  }

  close() {
    this.localStream?.getTracks().forEach((t) => t.stop());
    this.peerConnection.close();
  }

  getUserId(): string {
    return this.userId;
  }
}

export async function getLocalStream(): Promise<MediaStream> {
  return navigator.mediaDevices.getUserMedia({ audio: true });
}

export async function getScreenStream(): Promise<MediaStream> {
  return (navigator.mediaDevices as any).getDisplayMedia({ video: true, audio: true });
}
