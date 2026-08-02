import { Server } from 'socket.io';
import { getAccessPolicy } from '../modules/accessPolicy/index.js';

let io;

const initSocket = (httpServer) => {
    io = new Server(httpServer, {
        cors: {
            origin: (process.env.CORS_ORIGINS || 'http://localhost:5173')
                .split(',')
                .map(value => value.trim()),
            methods: ['GET', 'POST'],
        },
    });

    io.use(async (socket, next) => {
        try {
            const authorization = socket.handshake.headers.authorization;
            const bearerToken = authorization?.startsWith('Bearer ')
                ? authorization.slice(7)
                : null;
            const token = socket.handshake.auth?.token || bearerToken;
            socket.data.identity = await getAccessPolicy().authenticate(token);
            next();
        } catch (error) {
            const socketError = new Error(error.message);
            socketError.data = {
                code: error.code || 'UNAUTHORIZED'
            };
            next(socketError);
        }
    });

    return io;
};

const getIO = () => {
    if (!io) throw new Error('Socket.IO has not been initialized.');
    return io;
};

export { initSocket, getIO };
