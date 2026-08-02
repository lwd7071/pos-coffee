import { getIO } from '../../config/socket.js';
import { createRealtimeDelivery } from './index.js';

export const getRealtimeDelivery = () => createRealtimeDelivery({
    io: getIO()
});
