import { Server, Socket } from 'socket.io';
import jwt from 'jsonwebtoken';
import { config } from '../config';
import { JwtPayload } from '../types';
import { Message, Conversation, Notification } from '../models';

interface AuthedSocket extends Socket {
  user?: JwtPayload;
}

let ioInstance: Server | null = null;

export function getIO(): Server | null {
  return ioInstance;
}

export function setupSockets(io: Server): void {
  ioInstance = io;

  io.use((socket: AuthedSocket, next) => {
    const token =
      socket.handshake.auth?.token ||
      (typeof socket.handshake.headers?.authorization === 'string'
        ? socket.handshake.headers.authorization.replace('Bearer ', '')
        : '');
    if (!token) {
      return next(new Error('Authentication required'));
    }
    try {
      const payload = jwt.verify(token, config.jwt.accessSecret) as JwtPayload;
      socket.user = payload;
      next();
    } catch {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket: AuthedSocket) => {
    if (!socket.user) return;
    const userId = socket.user.userId;
    socket.join(`user:${userId}`);
    console.log(`[Socket] User ${userId} connected (${socket.id})`);

    socket.emit('connected', { userId, socketId: socket.id });

    socket.on('join_conversation', (conversationId: string) => {
      if (!conversationId) return;
      socket.join(`conversation:${conversationId}`);
      socket.emit('joined_conversation', { conversationId });
    });

    socket.on('leave_conversation', (conversationId: string) => {
      if (!conversationId) return;
      socket.leave(`conversation:${conversationId}`);
    });

    socket.on('send_message', async (payload: { conversationId: string; content: string }, ack?: (res: any) => void) => {
      try {
        if (!payload?.conversationId || !payload?.content?.trim()) {
          ack?.({ success: false, error: 'conversationId and content required' });
          return;
        }
        const conversation = await Conversation.findById(payload.conversationId);
        if (!conversation || !conversation.participants.map(String).includes(userId)) {
          ack?.({ success: false, error: 'Forbidden' });
          return;
        }

        const message = await Message.create({
          conversation: payload.conversationId,
          sender: userId,
          content: payload.content.trim(),
          type: 'text',
          readBy: [userId],
        });
        conversation.lastMessage = message._id;
        conversation.lastMessageAt = new Date();
        await conversation.save();

        const populated = await message.populate('sender', 'firstName lastName avatar');
        const payloadOut = populated.toObject ? populated.toObject() : populated;

        io.to(`conversation:${payload.conversationId}`).emit('new_message', payloadOut);

        for (const p of conversation.participants) {
          if (p.toString() !== userId) {
            io.to(`user:${p.toString()}`).emit('message_notification', {
              conversationId: payload.conversationId,
              message: payloadOut,
            });
          }
        }

        ack?.({ success: true, data: payloadOut });
      } catch (err) {
        console.error('[Socket] send_message error', err);
        ack?.({ success: false, error: 'Failed to send message' });
      }
    });

    socket.on('typing', (payload: { conversationId: string; isTyping?: boolean }) => {
      if (!payload?.conversationId) return;
      socket.to(`conversation:${payload.conversationId}`).emit('user_typing', {
        userId,
        conversationId: payload.conversationId,
        isTyping: payload.isTyping !== false,
      });
    });

    socket.on('mark_read', async (payload: { conversationId: string; messageIds: string[] }, ack?: (res: any) => void) => {
      try {
        if (!payload?.messageIds?.length || !payload.conversationId) {
          ack?.({ success: false });
          return;
        }
        await Message.updateMany(
          { _id: { $in: payload.messageIds }, conversation: payload.conversationId },
          { $addToSet: { readBy: userId } }
        );
        socket.to(`conversation:${payload.conversationId}`).emit('messages_read', {
          userId,
          messageIds: payload.messageIds,
          conversationId: payload.conversationId,
        });
        ack?.({ success: true });
      } catch (err) {
        console.error('[Socket] mark_read error', err);
        ack?.({ success: false });
      }
    });

    socket.on('disconnect', (reason) => {
      console.log(`[Socket] User ${userId} disconnected (${reason})`);
    });
  });
}

/** Emit a notification event to a specific user room */
export function emitToUser(userId: string, event: string, data: unknown): void {
  if (!ioInstance) return;
  ioInstance.to(`user:${userId}`).emit(event, data);
}

/** Broadcast a new message to a conversation room (for REST fallback path) */
export async function emitNewMessage(conversationId: string, message: unknown, participantIds: string[], senderId: string): Promise<void> {
  if (!ioInstance) return;
  ioInstance.to(`conversation:${conversationId}`).emit('new_message', message);
  for (const p of participantIds) {
    if (p !== senderId) {
      ioInstance.to(`user:${p}`).emit('message_notification', {
        conversationId,
        message,
      });
    }
  }
}
