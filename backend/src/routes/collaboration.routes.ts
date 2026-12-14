import { emitNewMessage, emitToUser } from '../sockets';
import { Router } from 'express';
import { authenticate, authorize } from '../middleware/auth';
import {
  Conversation,
  Message,
  Meeting,
  Notification,
  Team,
  SharedFile,
} from '../models';
import { sendSuccess, sendError } from '../utils/response';
import { AuthRequest } from '../types';
import { Response, NextFunction } from 'express';

const router = Router();

router.use(authenticate);

// Conversations
router.get('/conversations', async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const conversations = await Conversation.find({ participants: req.user!.userId })
      .populate('participants', 'firstName lastName avatar')
      .populate('lastMessage')
      .sort({ lastMessageAt: -1 });
    sendSuccess(res, conversations);
  } catch (err) {
    next(err);
  }
});

router.post('/conversations', async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { participantId } = req.body;
    if (!participantId) {
      sendError(res, 'participantId required', 400);
      return;
    }
    let conversation = await Conversation.findOne({
      type: 'direct',
      participants: { $all: [req.user!.userId, participantId], $size: 2 },
    });
    if (!conversation) {
      conversation = await Conversation.create({
        type: 'direct',
        participants: [req.user!.userId, participantId],
      });
    }
    sendSuccess(res, conversation, undefined, 201);
  } catch (err) {
    next(err);
  }
});

router.get('/conversations/:id/messages', async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const conversation = await Conversation.findById(req.params.id);
    if (!conversation || !conversation.participants.map(String).includes(req.user!.userId)) {
      sendError(res, 'Forbidden', 403);
      return;
    }
    const messages = await Message.find({ conversation: req.params.id })
      .populate('sender', 'firstName lastName avatar')
      .sort({ createdAt: 1 })
      .limit(200);
    sendSuccess(res, messages);
  } catch (err) {
    next(err);
  }
});

router.post('/conversations/:id/messages', async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const conversation = await Conversation.findById(req.params.id);
    if (!conversation || !conversation.participants.map(String).includes(req.user!.userId)) {
      sendError(res, 'Forbidden', 403);
      return;
    }
    const message = await Message.create({
      conversation: req.params.id,
      sender: req.user!.userId,
      content: req.body.content,
      type: req.body.type || 'text',
      readBy: [req.user!.userId],
    });
    conversation.lastMessage = message._id;
    conversation.lastMessageAt = new Date();
    await conversation.save();
    const populated = await message.populate('sender', 'firstName lastName avatar');
    try {
      await emitNewMessage(
        req.params.id,
        populated,
        conversation.participants.map(String),
        req.user!.userId
      );
    } catch {
      // non-fatal if sockets unavailable
    }
    sendSuccess(res, populated, undefined, 201);
  } catch (err) {
    next(err);
  }
});

// Meetings
router.get('/meetings', async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const meetings = await Meeting.find({
      $or: [{ organizer: req.user!.userId }, { participants: req.user!.userId }],
    })
      .populate('organizer', 'firstName lastName')
      .populate('participants', 'firstName lastName')
      .sort({ startTime: 1 });
    sendSuccess(res, meetings);
  } catch (err) {
    next(err);
  }
});

router.post('/meetings', async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { title, description, startTime, endTime, meetingLink, location, participants } = req.body;
    if (!title || !startTime || !endTime) {
      sendError(res, 'title, startTime and endTime are required', 400);
      return;
    }
    const participantIds = [...new Set([...(participants || []), req.user!.userId].map(String))];
    const meeting = await Meeting.create({
      title,
      description,
      startTime,
      endTime,
      meetingLink,
      location,
      organizer: req.user!.userId,
      participants: participantIds,
      status: 'scheduled',
    });
    const populated = await Meeting.findById(meeting._id)
      .populate('organizer', 'firstName lastName')
      .populate('participants', 'firstName lastName');

    for (const pid of participantIds) {
      if (pid === req.user!.userId) continue;
      const notif = await Notification.create({
        user: pid,
        type: 'meeting_scheduled',
        title: 'New meeting scheduled',
        body: title,
        link: '/app/student/meetings',
        data: { meetingId: meeting._id },
      });
      emitToUser(pid, 'notification', notif);
    }

    sendSuccess(res, populated, 'Meeting created', 201);
  } catch (err) {
    next(err);
  }
});

router.patch('/meetings/:id', async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const meeting = await Meeting.findById(req.params.id);
    if (!meeting) {
      sendError(res, 'Meeting not found', 404);
      return;
    }
    const uid = req.user!.userId;
    if (meeting.organizer.toString() !== uid && !meeting.participants.map(String).includes(uid)) {
      sendError(res, 'Forbidden', 403);
      return;
    }
    if (req.body.status && ['scheduled', 'completed', 'cancelled'].includes(req.body.status)) {
      meeting.status = req.body.status;
    }
    if (req.body.notes !== undefined) meeting.notes = req.body.notes;
    if (req.body.meetingLink !== undefined) meeting.meetingLink = req.body.meetingLink;
    await meeting.save();
    sendSuccess(res, meeting, 'Meeting updated');
  } catch (err) {
    next(err);
  }
});

// Teams
router.get('/teams', async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const teams = await Team.find({
      $or: [{ members: req.user!.userId }, { mentors: req.user!.userId }, { isPublic: true }],
    }).populate('owner', 'firstName lastName');
    sendSuccess(res, teams);
  } catch (err) {
    next(err);
  }
});

router.post('/teams', async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const team = await Team.create({
      ...req.body,
      owner: req.user!.userId,
      members: [req.user!.userId],
    });
    sendSuccess(res, team, 'Team created', 201);
  } catch (err) {
    next(err);
  }
});

router.post('/teams/:id/join', async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const team = await Team.findById(req.params.id);
    if (!team) {
      sendError(res, 'Team not found', 404);
      return;
    }
    if (!team.members.map(String).includes(req.user!.userId)) {
      team.members.push(req.user!.userId as any);
      await team.save();
    }
    sendSuccess(res, team, 'Joined team');
  } catch (err) {
    next(err);
  }
});


// Shared resources (link-based for portability without disk storage)
router.get('/resources', async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const files = await SharedFile.find({
      $or: [{ uploader: req.user!.userId }, { accessList: req.user!.userId }],
    })
      .populate('uploader', 'firstName lastName')
      .sort({ createdAt: -1 })
      .limit(100);
    sendSuccess(res, files);
  } catch (err) {
    next(err);
  }
});

router.post('/resources', async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    if (req.user!.role !== 'mentor' && req.user!.role !== 'admin') {
      sendError(res, 'Only mentors can share resources', 403);
      return;
    }
    const { title, url, description, accessList } = req.body;
    if (!title || !url) {
      sendError(res, 'title and url are required', 400);
      return;
    }
    const file = await SharedFile.create({
      uploader: req.user!.userId,
      filename: title,
      originalName: title,
      mimeType: 'text/uri-list',
      size: String(url).length,
      path: url,
      accessList: accessList || [],
    });
    const populated = await SharedFile.findById(file._id).populate('uploader', 'firstName lastName');
    sendSuccess(res, populated, 'Resource shared', 201);
  } catch (err) {
    next(err);
  }
});

router.delete('/resources/:id', async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const file = await SharedFile.findById(req.params.id);
    if (!file) {
      sendError(res, 'Not found', 404);
      return;
    }
    if (file.uploader.toString() !== req.user!.userId && req.user!.role !== 'admin') {
      sendError(res, 'Forbidden', 403);
      return;
    }
    await file.deleteOne();
    sendSuccess(res, { ok: true }, 'Resource deleted');
  } catch (err) {
    next(err);
  }
});


export default router;
