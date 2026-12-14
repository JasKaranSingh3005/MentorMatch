import http from 'http';
import mongoose from 'mongoose';
import { Server as SocketServer } from 'socket.io';
import app from './app';
import { config } from './config';
import { setupSockets } from './sockets';

async function bootstrap() {
  try {
    await mongoose.connect(config.mongoUri);
    console.log('[DB] Connected to MongoDB');

    const server = http.createServer(app);
    const io = new SocketServer(server, {
      cors: {
        origin: config.cors.origin,
        methods: ['GET', 'POST'],
        credentials: true,
      },
    });

    setupSockets(io);

    server.listen(config.port, () => {
      console.log(`[Server] MentorMatch API running on port ${config.port} (${config.env})`);
      console.log(`[AI] OpenAI integration: ${config.openai.enabled ? 'enabled' : 'disabled (fallback mode)'}`);
    });
  } catch (err) {
    console.error('[Startup] Failed:', err);
    process.exit(1);
  }
}

bootstrap();
