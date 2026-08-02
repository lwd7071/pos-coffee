import express from 'express';
import http from 'http';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';
import morgan from 'morgan';
import { resolve } from 'node:path';
import { initSocket } from './src/config/socket.js';
import registerSocketEvents from './src/socket/index.js';
import { notFoundHandler, errorHandler } from './src/middlewares/errorMiddleware.js';
import apiRouter from './src/routes/index.js';
import { successResponse } from './src/utils/response.js';
import { defaultLocalStorageRoot } from './src/modules/storage/runtime.js';

dotenv.config();
const app = express();
const server = http.createServer(app);

// Khởi tạo Socket.IO
const io = initSocket(server);
registerSocketEvents(io);

// Middleware
app.use(helmet());
app.use(cors({
    credentials: true,
    origin: (origin, callback) => {
        const allowedOrigins = (process.env.CORS_ORIGINS || 'http://localhost:5173')
            .split(',')
            .map(value => value.trim());
        if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
        return callback(new Error('CORS origin is not allowed.'));
    }
}));
app.use(morgan('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

if ((process.env.STORAGE_PROVIDER || 'supabase').toLowerCase() === 'local') {
    const configuredPublicUrl = process.env.LOCAL_STORAGE_PUBLIC_URL ||
        `http://localhost:${process.env.PORT || 3000}/uploads`;
    const publicBaseUrl = new URL(configuredPublicUrl, 'http://local').pathname
        .replace(/\/+$/g, '') || '/uploads';
    app.use(publicBaseUrl, express.static(
        resolve(process.env.LOCAL_STORAGE_ROOT || defaultLocalStorageRoot),
        {
            dotfiles: 'deny',
            index: false
        }
    ));
}

// Health check
app.get('/', (req, res) => {
    return successResponse(res, { status: 'ok' }, 'POS API is running 🚀');
});

// Đăng ký API Routes
app.use('/api/v1', apiRouter);

// Xử lý 404 - đặt sau tất cả routes

app.use(notFoundHandler);

// Xử lý lỗi toàn cục - đặt cuối cùng
app.use(errorHandler);

const PORT = process.env.PORT || 3000;
if (process.env.NODE_ENV !== 'test' && !process.env.VITEST) {
    server.listen(PORT, () => {
        console.log(`Server running on http://localhost:${PORT}`);
    });
}

export default app;
