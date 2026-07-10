import { PAGINATION } from './constants.js';
// chuẩn bị dữ liệu để truy vấn database
export const getPagination = (query) => {
    const page = parseInt(query.page) || PAGINATION.DEFAULT_PAGE;
    let limit = parseInt(query.limit) || PAGINATION.DEFAULT_LIMIT;
    if (limit > PAGINATION.MAX_LIMIT) {
        limit = PAGINATION.MAX_LIMIT;
    }
    const skip = (page - 1) * limit;
    return { page, limit, skip };
};
// tạo thông tin phân trang để trả về cho fe
export const getPaginationInfo = (page, limit, total) => {
    return {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
    };
};
