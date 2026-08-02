import { describe, expect, it, vi } from 'vitest';
import {
  errorResponse,
  paginatedResponse,
  successResponse,
} from '../src/utils/response.js';

const createResponse = () => {
  const res = {
    status: vi.fn(),
    json: vi.fn(),
  };
  res.status.mockReturnValue(res);
  return res;
};

describe('response module', () => {
  it('keeps pagination under meta.pagination', () => {
    const res = createResponse();
    const pagination = { page: 1, limit: 10, total: 21, totalPages: 3 };

    paginatedResponse(res, [{ id: 1 }], pagination, 'Danh sách');

    expect(res.json).toHaveBeenCalledWith({
      success: true,
      message: 'Danh sách',
      data: [{ id: 1 }],
      errors: null,
      meta: { pagination },
    });
  });

  it('uses the same key set for success and error helpers', () => {
    const successRes = createResponse();
    const errorRes = createResponse();

    successResponse(successRes, undefined);
    errorResponse(errorRes, 'Không hợp lệ', 400);

    expect(successRes.json.mock.calls[0][0].data).toBeNull();
    expect(Object.keys(successRes.json.mock.calls[0][0])).toEqual([
      'success',
      'message',
      'data',
      'errors',
      'meta',
    ]);
    expect(Object.keys(errorRes.json.mock.calls[0][0])).toEqual([
      'success',
      'message',
      'data',
      'errors',
      'meta',
    ]);
  });
});
