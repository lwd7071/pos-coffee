import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SECRET_KEY;

if (!supabaseUrl || !supabaseKey) {
  throw new Error('Supabase URL hoặc Secret Key bị thiếu trong cấu hình biến môi trường (.env)!');
}

// Tạo đối tượng chứa tất cả API của supabase để truy cập
const supabase = createClient(supabaseUrl, supabaseKey);

// Xuất đối tượng để toàn bộ hệ thống có thể sử dụng
export default supabase;