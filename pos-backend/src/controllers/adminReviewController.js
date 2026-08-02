import * as adminReviewService from '../services/adminReviewService.js';
import { errorResponse, paginatedResponse, successResponse } from '../utils/response.js';
import { HTTP_STATUS } from '../utils/constants.js';
import { getPagination, getPaginationInfo } from '../utils/pagination.js';

export const listReviews = async (req, res) => {
  try {
    const { page, limit, skip } = getPagination(req.query);
    const { reviews, total } = await adminReviewService.listReviews(
      {
        rating: req.query.rating,
        startDate: req.query.startDate,
        endDate: req.query.endDate,
      },
      { skip, limit }
    );
    return paginatedResponse(
      res,
      reviews,
      getPaginationInfo(page, limit, total),
      'Lấy danh sách đánh giá thành công.'
    );
  } catch (error) {
    return errorResponse(
      res,
      error.message || 'Lỗi hệ thống khi lấy danh sách đánh giá.',
      error.status || HTTP_STATUS.INTERNAL_SERVER_ERROR
    );
  }
};
export const getAnalytics = async (req, res) => {
  try {
    const analytics = await adminReviewService.getReviewAnalytics({
      startDate: req.query.startDate,
      endDate: req.query.endDate,
      generateReport: req.query.generateReport === 'true' || req.query.generateReport === true,
    });
    return successResponse(res, analytics, 'Lấy thống kê đánh giá thành công.');
  } catch (error) {
    return errorResponse(
      res,
      error.message || 'Lỗi hệ thống khi lấy thống kê đánh giá.',
      error.status || HTTP_STATUS.INTERNAL_SERVER_ERROR
    );
  }
};