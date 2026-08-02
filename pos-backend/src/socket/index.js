import { getAccessPolicy } from '../modules/accessPolicy/index.js';

/**
 * Registers authenticated socket membership. The server currently exposes
 * server-push delivery only; there are no client subscription commands.
 */
export default io => {
    io.on('connection', socket => {
        const rooms = getAccessPolicy().roomsFor(socket.data.identity);
        rooms.forEach(room => socket.join(room));
    });
};
