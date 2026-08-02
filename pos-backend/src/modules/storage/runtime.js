import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { errorForStatus } from '../../errors/AppError.js';
import {
  createStorageModule,
  LocalFilesystemStorageAdapter,
  SupabaseStorageAdapter,
} from './index.js';

export const defaultLocalStorageRoot = fileURLToPath(
  new URL('../../../uploads/', import.meta.url)
);

const positiveInteger = (value, fallback) => {
  const parsed = Number.parseInt(value, 10);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
};

const defaultSupabaseClientFactory = async () =>
  (await import('../../config/supabase.js')).default;

export const createConfiguredStorageModule = ({
  env = process.env,
  randomName,
  supabaseClientFactory = defaultSupabaseClientFactory,
} = {}) => {
  const provider = (env.STORAGE_PROVIDER || 'supabase').toLowerCase();
  let adapter;

  if (provider === 'local') {
    adapter = new LocalFilesystemStorageAdapter({
      rootDirectory: resolve(
        env.LOCAL_STORAGE_ROOT || defaultLocalStorageRoot
      ),
      publicBaseUrl: env.LOCAL_STORAGE_PUBLIC_URL ||
        `http://localhost:${env.PORT || 3000}/uploads`,
    });
  } else if (provider === 'supabase') {
    adapter = new SupabaseStorageAdapter({
      clientFactory: supabaseClientFactory,
      bucket: env.SUPABASE_BUCKET || 'pos-images',
    });
  } else {
    throw errorForStatus(
      500,
      'STORAGE_PROVIDER chỉ chấp nhận local hoặc supabase.',
      'INVALID_STORAGE_PROVIDER'
    );
  }

  return createStorageModule({
    adapter,
    randomName,
    maxFileSize: positiveInteger(
      env.STORAGE_MAX_FILE_SIZE_BYTES,
      5 * 1024 * 1024
    ),
  });
};

let runtime;

export const getStorageModule = () => {
  if (!runtime) runtime = createConfiguredStorageModule();
  return runtime;
};
