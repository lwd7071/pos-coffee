import * as productService from '../services/productService.js';
import { successResponse, errorResponse, paginatedResponse } from '../utils/response.js';
import { HTTP_STATUS } from '../utils/constants.js';
import { getPagination, getPaginationInfo } from '../utils/pagination.js';
import { getStorageModule } from '../modules/storage/runtime.js';

/**
 * Lấy danh sách sản phẩm (hỗ trợ phân trang, tìm kiếm, lọc theo khoảng giá, danh mục, trạng thái)
 */
export const getProducts = async (req, res) => {
    try {
        const pagination = getPagination(req.query);
        const { name, categoryId, status, search, minPrice, maxPrice } = req.query;

        const filters = { name, categoryId, status, search, minPrice, maxPrice };
        const { products, total } = await productService.getProducts(filters, pagination);

        const paginationInfo = getPaginationInfo(pagination.page, pagination.limit, total);
        return paginatedResponse(res, products, paginationInfo, 'Lấy danh sách sản phẩm thành công.');
    } catch (error) {
        console.error('Lỗi getProducts controller:', error);
        return errorResponse(
            res,
            error.message || 'Lỗi hệ thống khi lấy danh sách sản phẩm.',
            error.status || HTTP_STATUS.INTERNAL_SERVER_ERROR
        );
    }
};

/**
 * Lấy chi tiết sản phẩm theo ID
 */
export const getProductById = async (req, res) => {
    try {
        const id = parseInt(req.params.id);
        if (isNaN(id)) {
            return errorResponse(res, 'ID sản phẩm không hợp lệ.', HTTP_STATUS.BAD_REQUEST);
        }

        const product = await productService.getProductById(id);
        return successResponse(res, product, 'Lấy thông tin sản phẩm thành công.');
    } catch (error) {
        console.error('Lỗi getProductById controller:', error);
        return errorResponse(
            res,
            error.message || 'Lỗi hệ thống khi lấy chi tiết sản phẩm.',
            error.status || HTTP_STATUS.INTERNAL_SERVER_ERROR
        );
    }
};

/**
 * Tạo sản phẩm mới (có hỗ trợ upload ảnh lên Storage Module)
 */
export const createProduct = async (req, res) => {
    let imageUrl = null;
    try {
        // Upload ảnh lên Storage Module nếu có file gửi lên
        if (req.file) {
            imageUrl = await getStorageModule().upload(req.file, 'products');
        }

        const productData = {
            ...req.body,
            imageUrl
        };

        const product = await productService.createProduct(productData);
        return successResponse(res, product, 'Tạo sản phẩm mới thành công.', HTTP_STATUS.CREATED);
    } catch (error) {
        console.error('Lỗi createProduct controller:', error);
        
        // Dọn dẹp ảnh vừa upload nếu lưu DB thất bại
        if (imageUrl) {
            await getStorageModule().delete(imageUrl);
        }

        return errorResponse(
            res,
            error.message || 'Lỗi hệ thống khi tạo sản phẩm.',
            error.status || HTTP_STATUS.INTERNAL_SERVER_ERROR
        );
    }
};

/**
 * Cập nhật sản phẩm (có hỗ trợ thay đổi/upload ảnh mới)
 */
export const updateProduct = async (req, res) => {
    let imageUrl = null;
    try {
        const id = parseInt(req.params.id);
        if (isNaN(id)) {
            return errorResponse(res, 'ID sản phẩm không hợp lệ.', HTTP_STATUS.BAD_REQUEST);
        }

        // Upload ảnh mới nếu có file gửi lên
        if (req.file) {
            imageUrl = await getStorageModule().upload(req.file, 'products');
        }

        const productData = {
            ...req.body,
            ...(imageUrl && { imageUrl }) // Chỉ thêm vào data update nếu có ảnh mới
        };

        const product = await productService.updateProduct(id, productData);
        return successResponse(res, product, 'Cập nhật sản phẩm thành công.');
    } catch (error) {
        console.error('Lỗi updateProduct controller:', error);
        
        // Dọn dẹp ảnh mới vừa upload nếu update DB thất bại
        if (imageUrl) {
            await getStorageModule().delete(imageUrl);
        }

        return errorResponse(
            res,
            error.message || 'Lỗi hệ thống khi cập nhật sản phẩm.',
            error.status || HTTP_STATUS.INTERNAL_SERVER_ERROR
        );
    }
};

/**
 * Xóa sản phẩm (xóa mềm)
 */
export const deleteProduct = async (req, res) => {
    try {
        const id = parseInt(req.params.id);
        if (isNaN(id)) {
            return errorResponse(res, 'ID sản phẩm không hợp lệ.', HTTP_STATUS.BAD_REQUEST);
        }

        const result = await productService.deleteProduct(id);
        return successResponse(res, result.id, result.message);
    } catch (error) {
        console.error('Lỗi deleteProduct controller:', error);
        return errorResponse(
            res,
            error.message || 'Lỗi hệ thống khi xóa sản phẩm.',
            error.status || HTTP_STATUS.INTERNAL_SERVER_ERROR
        );
    }
};

/**
 * Lấy danh sách công thức sản phẩm theo ID
 */
export const getProductRecipe = async (req, res) => {
    try {
        const id = parseInt(req.params.id);
        if (isNaN(id)) {
            return errorResponse(res, 'ID sản phẩm không hợp lệ.', HTTP_STATUS.BAD_REQUEST);
        }

        const recipe = await productService.getProductRecipe(id);
        return successResponse(res, recipe, 'Lấy danh sách công thức thành công.');
    } catch (error) {
        console.error('Lỗi getProductRecipe controller:', error);
        return errorResponse(
            res,
            error.message || 'Lỗi hệ thống khi lấy công thức sản phẩm.',
            error.status || HTTP_STATUS.INTERNAL_SERVER_ERROR
        );
    }
};

/**
 * Cập nhật công thức chế biến cho sản phẩm
 */
export const updateProductRecipe = async (req, res) => {
    try {
        const id = parseInt(req.params.id);
        if (isNaN(id)) {
            return errorResponse(res, 'ID sản phẩm không hợp lệ.', HTTP_STATUS.BAD_REQUEST);
        }

        const ingredients = req.body.ingredients || [];
        const recipe = await productService.updateProductRecipe(id, ingredients);
        return successResponse(res, recipe, 'Cập nhật công thức sản phẩm thành công.');
    } catch (error) {
        console.error('Lỗi updateProductRecipe controller:', error);
        return errorResponse(
            res,
            error.message || 'Lỗi hệ thống khi cập nhật công thức sản phẩm.',
            error.status || HTTP_STATUS.INTERNAL_SERVER_ERROR
        );
    }
};

