import { describe, expect, it } from 'vitest';
import { formatApiError } from './utils.js';

describe('formatApiError', () => {
  it('joins unique detailed API errors on separate lines', () => {
    const error = {
      response: {
        data: {
          message: 'Dữ liệu không hợp lệ.',
          errors: [
            { field: 'email', message: 'Email không hợp lệ.' },
            { field: 'password', message: 'Mật khẩu quá ngắn.' },
            { field: 'passwordConfirm', message: 'Mật khẩu quá ngắn.' },
          ],
        },
      },
    };

    expect(formatApiError(error)).toBe('Email không hợp lệ.\nMật khẩu quá ngắn.');
  });

  it('ignores invalid detailed errors and uses the response message', () => {
    const error = {
      response: {
        data: {
          message: 'Yêu cầu không hợp lệ.',
          errors: [{ message: '' }, null, { code: 'BAD_REQUEST' }],
        },
      },
    };

    expect(formatApiError(error)).toBe('Yêu cầu không hợp lệ.');
  });

  it('supports an empty or malformed errors value', () => {
    expect(formatApiError({ response: { data: { errors: [], message: 'Không tìm thấy.' } } }))
      .toBe('Không tìm thấy.');
    expect(formatApiError({ response: { data: { errors: 'invalid', message: 'Lỗi API.' } } }))
      .toBe('Lỗi API.');
  });

  it('uses the native error message for network errors', () => {
    expect(formatApiError(new Error('Network Error'), 'Không thể kết nối.'))
      .toBe('Network Error');
  });

  it('uses the supplied fallback and then the default message', () => {
    expect(formatApiError({}, 'Không thể lưu dữ liệu.')).toBe('Không thể lưu dữ liệu.');
    expect(formatApiError({})).toBe('Có lỗi xảy ra. Vui lòng thử lại.');
  });
});
