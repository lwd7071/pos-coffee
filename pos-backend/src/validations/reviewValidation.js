import Joi from 'joi';

export const createReviewSchema = Joi.object({
  rating: Joi.string()
    .valid('SATISFIED', 'NEUTRAL', 'UNSATISFIED')
    .required()
    .messages({
      'any.required': 'rating là bắt buộc.',
      'any.only': 'rating phải là một trong: SATISFIED, NEUTRAL, UNSATISFIED.',
      'string.base': 'rating phải là chuỗi.',
    }),
  comment: Joi.string().trim().max(500).allow('').optional().messages({
    'string.base': 'comment phải là chuỗi.',
    'string.max': 'comment không được vượt quá 500 ký tự.',
  }),
}).unknown(false).messages({
  'object.unknown': 'Không chấp nhận field {#label}.',
});