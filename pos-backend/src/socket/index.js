/**
 * Đăng ký các sự kiện Socket.IO lắng nghe từ client
 * @param {Object} io - Socket.IO Server Instance
 */
export default (io) => {
    io.on('connection', (socket) => {
        console.log(`Client connected: ${socket.id}`);
        
        socket.on('disconnect', () => {
            console.log(`Client disconnected: ${socket.id}`);
        });
    });
};
