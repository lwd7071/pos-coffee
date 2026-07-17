import { errorResponse } from '../utils/response.js';
import { HTTP_STATUS } from '../utils/constants.js';

/**
 * Middleware validate request data sử dụng thư viện Joi
 * @param {Object} schema - Joi schema đối tượng validation
 * @param {string} source - Nguồn dữ liệu cần validate ('body', 'query', 'params')
 */
export const validateRequest = (schema, source = 'body') => {
    return (req, res, next) => {
        const { error, value } = schema.validate(req[source], {
            abortEarly: false,   // Validate hết tất cả lỗi thay vì dừng lại ở lỗi đầu tiên
            stripUnknown: true,  // Tự động loại bỏ các field thừa không được định nghĩa trong schema
            errors: {
                wrap: {
                    label: ''    // Bỏ dấu nháy kép xung quanh tên trường trong thông báo lỗi
                }
            }
        });

        if (error) {
            // Gom tất cả các lỗi thành chuỗi tin nhắn thân thiện
            const errorMessage = error.details.map(detail => detail.message).join(', ');
            return errorResponse(res, errorMessage, HTTP_STATUS.BAD_REQUEST);
        }

        // Gán lại dữ liệu đã được lọc và chuẩn hóa (clean value) vào req
        req[source] = value;
        next();
    };
};
