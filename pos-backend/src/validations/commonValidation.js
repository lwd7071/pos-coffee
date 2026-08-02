import Joi from 'joi';

export const idParamSchema = Joi.object({
  id: Joi.number().integer().positive().required().messages({
    'any.required': 'ID là bắt buộc.',
    'number.base': 'ID phải là số nguyên dương.',
    'number.integer': 'ID phải là số nguyên dương.',
    'number.positive': 'ID phải là số nguyên dương.',
  }),
});

export const paginationFields = {
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(10),
};

export const emptyQuerySchema = Joi.object({});

export const dateRangeFields = {
  startDate: Joi.date().iso(),
  endDate: Joi.date().iso().min(Joi.ref('startDate')),
};

export const nonEmptyUpdate = (schema) =>
  schema.min(1).messages({
    'object.min': 'Phải cung cấp ít nhất một trường để cập nhật.',
  });
