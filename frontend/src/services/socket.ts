import { io, Socket } from 'socket.io-client';

let socket: Socket | null = null;

function socketUrl(): string {
  // Prefer explicit API origin; fall back to same host without /api proxy path
  const api = import.meta.env.VITE_API_URL as string | undefined;
  if (api) {
    try {
      const u = new URL(api, window.location.origin);
      return `${u.protocol}//${u.host}`;
    } catch {
      /* ignore */
    }
  }
  // Dev: Vite proxies /api to :5000; sockets need the backend origin directly
  if (import.meta.env.DEV) {
    return 'http://localhost:5000';
  }
  return window.location.origin;
}

export function getSocket(): Socket | null {
  return socket;
}

export function connectSocket(token?: string): Socket {
  const accessToken = token || localStorage.getItem('accessToken') || '';

  if (socket?.connected) {
    return socket;
  }

  if (socket) {
    socket.auth = { token: accessToken };
    socket.connect();
    return socket;
  }

  socket = io(socketUrl(), {
    auth: { token: accessToken },
    transports: ['websocket', 'polling'],
    autoConnect: true,
    reconnection: true,
    reconnectionAttempts: 10,
    reconnectionDelay: 1000,
  });

  socket.on('connect', () => {
    console.log('[Socket] connected', socket?.id);
  });

  socket.on('disconnect', (reason) => {
    console.log('[Socket] disconnected', reason);
  });

  socket.on('connect_error', (err) => {
    console.warn('[Socket] connect_error', err.message);
  });

  return socket;
}

export function disconnectSocket(): void {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}

export function joinConversation(conversationId: string): void {
  socket?.emit('join_conversation', conversationId);
}

export function leaveConversation(conversationId: string): void {
  socket?.emit('leave_conversation', conversationId);
}

export function sendMessageSocket(
  conversationId: string,
  content: string
): Promise<{ success: boolean; data?: any; error?: string }> {
  return new Promise((resolve) => {
    if (!socket?.connected) {
      resolve({ success: false, error: 'Socket not connected' });
      return;
    }
    socket.emit('send_message', { conversationId, content }, (res: any) => {
      resolve(res || { success: false, error: 'No ack' });
    });
  });
}

export function emitTyping(conversationId: string, isTyping = true): void {
  socket?.emit('typing', { conversationId, isTyping });
}

export function emitMarkRead(conversationId: string, messageIds: string[]): void {
  socket?.emit('mark_read', { conversationId, messageIds });
}
