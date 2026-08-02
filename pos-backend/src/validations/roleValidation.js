import Joi from 'joi';
import { nonEmptyUpdate } from './commonValidation.js';

export const createRoleSchema = Joi.object({
    name: Joi.string().trim().required().messages({
        'any.required': 'Tên vai trò không được để trống.',
        'string.empty': 'Tên vai trò không được để trống.'
    }),
    description: Joi.string().trim().optional()
});

export const updateRoleSchema = nonEmptyUpdate(Joi.object({
    name: Joi.string().trim().optional(),
    description: Joi.string().trim().optional()
}));
