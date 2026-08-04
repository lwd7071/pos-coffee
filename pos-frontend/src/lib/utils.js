import { clsx } from "clsx";
import { twMerge } from "tailwind-merge"

const DEFAULT_API_ERROR_MESSAGE = 'Có lỗi xảy ra. Vui lòng thử lại.';

export function cn(...inputs) {
  return twMerge(clsx(inputs));
}

export function formatApiError(error, fallbackMessage = DEFAULT_API_ERROR_MESSAGE) {
  const responseData = error?.response?.data;
  const detailedMessages = Array.isArray(responseData?.errors)
    ? responseData.errors
        .map((item) => item?.message)
        .filter((message) => typeof message === 'string' && message.trim())
        .map((message) => message.trim())
    : [];

  const uniqueMessages = [...new Set(detailedMessages)];
  if (uniqueMessages.length > 0) {
    return uniqueMessages.join('\n');
  }

  if (typeof responseData?.message === 'string' && responseData.message.trim()) {
    return responseData.message.trim();
  }

  if (typeof error?.message === 'string' && error.message.trim()) {
    return error.message.trim();
  }

  return fallbackMessage || DEFAULT_API_ERROR_MESSAGE;
}
