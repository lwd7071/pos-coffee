import { Server } from 'socket.io';

let io;

// Khởi tạo Socket.IO với HTTP server
const initSocket = (httpServer) => {
    io = new Server(httpServer, {
        cors: {
            origin: '*',
            methods: ['GET', 'POST'],
        },
    });

    return io;
};

// Lấy instance io ở bất kỳ đâu trong project
const getIO = () => {
    if (!io) throw new Error('Socket.IO chưa được khởi tạo!');
    return io;
};

export { initSocket, getIO };