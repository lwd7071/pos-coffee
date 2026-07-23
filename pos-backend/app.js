import express from 'express';
import http from 'http';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';
import morgan from 'morgan';
import { initSocket } from './src/config/socket.js';
import registerSocketEvents from './src/socket/index.js';
import { notFoundHandler, errorHandler } from './src/middlewares/errorMiddleware.js';
import apiRouter from './src/routes/index.js';

dotenv.config();
const app = express();
const server = http.createServer(app);

// Khởi tạo Socket.IO
const io = initSocket(server);
registerSocketEvents(io);

// Middleware
app.use(helmet());
app.use(cors());
app.use(morgan('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health check
app.get('/', (req, res) => {
    res.json({ success: true, message: 'POS API is running 🚀' });
});

// Đăng ký API Routes
app.use('/api/v1', apiRouter);

// Xử lý 404 - đặt sau tất cả routes

app.use(notFoundHandler);

// Xử lý lỗi toàn cục - đặt cuối cùng
app.use(errorHandler);

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});

export default app;