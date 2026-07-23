import multer from 'multer';
import path from 'path';
import supabase from '../config/supabase.js';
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
        } catch (e) {
            return errorResponse(res, `Trường ${fieldName} phải là chuỗi JSON hợp lệ.`, HTTP_STATUS.BAD_REQUEST);
        }
    }
    next();
};

/**
 * Helper upload file từ buffer lên Supabase Storage
 * @param {Object} file - Đối tượng file từ multer (req.file)
 * @param {string} folder - Thư mục lưu trữ trên bucket (vd: 'products')
 * @returns {Promise<string>} - Trả về public URL của ảnh
 */
export const uploadToSupabase = async (file, folder = 'products') => {
    if (!file) return null;

    const bucketName = process.env.SUPABASE_BUCKET || 'pos-images';
    
    // Tạo tên file độc nhất tránh trùng lặp
    const fileExt = path.extname(file.originalname) || '.png';
    const fileName = `${folder}/${Date.now()}-${Math.random().toString(36).substring(2, 15)}${fileExt}`;

    const { data, error } = await supabase.storage
        .from(bucketName)
        .upload(fileName, file.buffer, {
            contentType: file.mimetype,
            cacheControl: '3600',
            upsert: false
        });

    if (error) {
        console.error('Lỗi khi upload lên Supabase Storage:', error);
        throw { status: HTTP_STATUS.INTERNAL_SERVER_ERROR, message: `Lỗi upload ảnh lên Cloud: ${error.message}` };
    }

    // Lấy link public URL để lưu vào DB
    const { data: publicUrlData } = supabase.storage
        .from(bucketName)
        .getPublicUrl(fileName);

    return publicUrlData.publicUrl;
};

/**
 * Helper xóa file trên Supabase Storage
 * @param {string} imageUrl - URL của file cần xóa
 */
export const deleteFromSupabase = async (imageUrl) => {
    if (!imageUrl) return;

    try {
        const bucketName = process.env.SUPABASE_BUCKET || 'pos-images';
        
        // Trích xuất path tương đối từ full URL của Supabase
        // URL ví dụ: https://xxxx.supabase.co/storage/v1/object/public/pos-images/products/filename.jpg
        const urlParts = imageUrl.split(`/public/${bucketName}/`);
        if (urlParts.length < 2) return;

        const filePath = urlParts[1];

        const { error } = await supabase.storage
            .from(bucketName)
            .remove([filePath]);

        if (error) {
            console.error(`Không thể xóa ảnh cũ trên Supabase: ${filePath}`, error);
        }
    } catch (err) {
        console.error('Lỗi khi phân tích url xóa ảnh Supabase:', err);
    }
};
