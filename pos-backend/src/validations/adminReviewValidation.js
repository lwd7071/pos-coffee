import Joi from 'joi';
import { paginationFields } from './commonValidation.js';

const DATE_ONLY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

const isRealDate = (value) => {
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
};

const dateOnly = Joi.string()
  .pattern(DATE_ONLY_PATTERN)
  .custom((value, helpers) => (isRealDate(value) ? value : helpers.error('date.real')))
  .messages({
    'string.pattern.base': '{#label} phải có định dạng YYYY-MM-DD.',
    'date.real': '{#label} phải là ngày hợp lệ theo định dạng YYYY-MM-DD.',
  });

const withValidRange = (schema) => schema.custom((value, helpers) => {
  if (value.startDate && value.endDate && value.endDate < value.startDate) {
    return helpers.error('date.range');
  }
  return value;
}).messages({
  'date.range': 'endDate phải cùng ngày hoặc sau startDate.',
});

export const adminReviewListQuerySchema = withValidRange(Joi.object({
  ...paginationFields,
  rating: Joi.string().valid('SATISFIED', 'NEUTRAL', 'UNSATISFIED').messages({
    'any.only': 'rating phải là một trong: SATISFIED, NEUTRAL, UNSATISFIED.',
  }),
  startDate: dateOnly,
  endDate: dateOnly,
}).unknown(false));
export const adminReviewAnalyticsQuerySchema = withValidRange(Joi.object({
  startDate: dateOnly,
  endDate: dateOnly,
  generateReport: Joi.boolean().optional(),
}).unknown(false));