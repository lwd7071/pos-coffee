import { randomUUID } from 'node:crypto';
import { errorForStatus } from '../../errors/AppError.js';
import { LocalFilesystemStorageAdapter } from './LocalFilesystemStorageAdapter.js';
import { SupabaseStorageAdapter } from './SupabaseStorageAdapter.js';

export { LocalFilesystemStorageAdapter, SupabaseStorageAdapter };

const IMAGE_TYPES = {
  'image/jpeg': {
    extension: '.jpg',
    matches: buffer =>
      buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff,
  },
  'image/png': {
    extension: '.png',
    matches: buffer =>
      Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
        .equals(buffer.subarray(0, 8)),
  },
  'image/gif': {
    extension: '.gif',
    matches: buffer =>
      ['GIF87a', 'GIF89a'].includes(buffer.subarray(0, 6).toString()),
  },
  'image/webp': {
    extension: '.webp',
    matches: buffer =>
      buffer.subarray(0, 4).toString() === 'RIFF' &&
      buffer.subarray(8, 12).toString() === 'WEBP',
  },
};

const validateImage = (file, maxFileSize) => {
  const imageType = IMAGE_TYPES[file?.mimetype];
  if (!imageType) {
    throw errorForStatus(
      400,
      'Định dạng file không hợp lệ. Chỉ chấp nhận JPEG, PNG, WebP hoặc GIF.',
      'INVALID_FILE_TYPE'
    );
  }
  if (!Buffer.isBuffer(file.buffer) || !imageType.matches(file.buffer)) {
    throw errorForStatus(
      400,
      'Nội dung file không khớp định dạng ảnh đã khai báo.',
      'INVALID_FILE_CONTENT'
    );
  }
  if (file.buffer.length > maxFileSize) {
    throw errorForStatus(400, 'Kích thước file quá lớn.', 'FILE_TOO_LARGE');
  }
  return imageType.extension;
};

const validateFolder = folder => {
  if (
    typeof folder !== 'string' ||
    !/^[a-z0-9][a-z0-9-]*(?:\/[a-z0-9][a-z0-9-]*)*$/i.test(folder)
  ) {
    throw errorForStatus(
      400,
      'Đường dẫn lưu trữ không hợp lệ.',
      'INVALID_STORAGE_PATH'
    );
  }
  return folder;
};
const validateStoragePath = storagePath => {
  const segments = typeof storagePath === 'string' ? storagePath.split('/') : [];
  if (
    typeof storagePath !== 'string' ||
    storagePath.startsWith('/') ||
    storagePath.includes('\\') ||
    segments.length === 0 ||
    segments.some(segment =>
      !segment ||
      segment === '.' ||
      segment === '..' ||
      !/^[a-z0-9._-]+$/i.test(segment)
    )
  ) {
    throw errorForStatus(
      400,
      'Đường dẫn lưu trữ không hợp lệ.',
      'INVALID_STORAGE_PATH'
    );
  }
  return storagePath;
};
export const createStorageModule = ({
  adapter,
  randomName = randomUUID,
  maxFileSize = 5 * 1024 * 1024,
  logger = console,
}) => {
  const upload = async (file, folder) => {
    if (!file) return null;
    const extension = validateImage(file, maxFileSize);
    validateFolder(folder);
    const storagePath = `${folder}/${randomName()}${extension}`;
    let uploaded = false;
    try {
      await adapter.upload(storagePath, file);
      uploaded = true;
      return await adapter.publicUrl(storagePath);
    } catch (error) {
      if (uploaded) {
        try {
          await adapter.delete(storagePath);
        } catch {
          // Preserve the public URL failure; cleanup is best effort.
        }
      }
      throw error;
    }
  };

  const remove = async (urlOrPath) => {
    if (!urlOrPath) return false;
    if (typeof urlOrPath !== 'string') {
      throw errorForStatus(
        400,
        'Đường dẫn lưu trữ không hợp lệ.',
        'INVALID_STORAGE_PATH'
      );
    }
    const storagePath = adapter.pathFromPublicUrl(urlOrPath);
    validateStoragePath(storagePath);
    try {
      return await adapter.delete(storagePath);
    } catch (error) {
      logger.error('Storage cleanup failed.', error);
      return false;
    }
  };

  const publicUrl = storagePath => {
    validateStoragePath(storagePath);
    return adapter.publicUrl(storagePath);
  };

  return { upload, delete: remove, publicUrl };
};
