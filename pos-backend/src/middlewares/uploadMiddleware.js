import multer from 'multer';
import { errorResponse } from '../utils/response.js';
import { HTTP_STATUS } from '../utils/constants.js';

// Cấu hình Multer lưu tạm trong Memory (Buffer) để upload trực tiếp lên Cloud
const storage = multer.memoryStorage();

// Bộ lọc định dạng file ảnh hợp lệ
const fileFilter = (req, file, cb) => {
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    if (allowedTypes.includes(file.mimetype)) {
        cb(null, true);
    } else {
        cb(new Error('Định dạng file không hợp lệ. Chỉ chấp nhận ảnh (.jpg, .jpeg, .png, .webp, .gif)'), false);
    }
};

// Cấu hình multer upload
const upload = multer({
    storage: storage,
    fileFilter: fileFilter,
    limits: {
        fileSize: 5 * 1024 * 1024 // Giới hạn kích thước file 5MB
    }
});

// Middleware multer bắt lỗi upload ảnh
export const uploadSingleImage = (fieldName = 'image') => {
    const uploadMiddleware = upload.single(fieldName);

    return (req, res, next) => {
        uploadMiddleware(req, res, (err) => {
            if (err) {
                if (err instanceof multer.MulterError) {
                    if (err.code === 'LIMIT_FILE_SIZE') {
                        return errorResponse(res, 'Kích thước file quá lớn (tối đa 5MB).', HTTP_STATUS.BAD_REQUEST);
                    }
                    return errorResponse(res, `Lỗi upload: ${err.message}`, HTTP_STATUS.BAD_REQUEST);
                }
                return errorResponse(res, err.message, HTTP_STATUS.BAD_REQUEST);
            }
            next();
        });
    };
};

/**
 * Middleware parse JSON string trong req.body cho các trường dạng object/array khi gửi qua multipart/form-data
 * @param {string} fieldName - Tên trường cần parse JSON (vd: 'ingredients')
 */
export const parseJsonField = (fieldName) => (req, res, next) => {
    if (req.body && typeof req.body[fieldName] === 'string') {
        try {
            req.body[fieldName] = JSON.parse(req.body[fieldName]);
        } catch {
            return errorResponse(res, `Trường ${fieldName} phải là chuỗi JSON hợp lệ.`, HTTP_STATUS.BAD_REQUEST);
        }
    }
    next();
};
