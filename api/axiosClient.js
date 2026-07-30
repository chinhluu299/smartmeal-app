import axios from "axios";

/**
 * Địa chỉ backend SmartMeal (FastAPI, `uvicorn app.main:app`).
 *
 * App chạy trên điện thoại/emulator nên KHÔNG dùng được 127.0.0.1/localhost
 * (đó là localhost của thiết bị, không phải của máy chạy backend). Chọn host
 * theo môi trường bạn đang test:
 *   - Thiết bị thật (Expo Go) cùng Wi-Fi  -> IP LAN của máy chạy backend
 *   - Android Emulator                    -> http://10.0.2.2:8000
 *   - iOS Simulator                       -> http://127.0.0.1:8000
 *
 * Có thể ghi đè bằng biến môi trường EXPO_PUBLIC_API_URL (file .env của Expo)
 * mà không cần sửa code.
 */
// const DEFAULT_BASE_URL = "http://192.168.1.130:8000";
const DEFAULT_BASE_URL = "https://0c91-2405-4802-8112-6c10-5d46-dc80-a108-8bff.ngrok-free.app";

export const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || DEFAULT_BASE_URL;

const axiosClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

axiosClient.interceptors.request.use(
  (config) => {
    // Cho phép từng lời gọi tự đặt timeout riêng (vd upload ảnh cần lâu hơn).
    // Mặc định 30s: app chạy trên 4G qua tunnel ngrok chậm hơn nhiều so với LAN.
    config.timeout = config.timeout || 30000;
    return config;
  },
  (error) => Promise.reject(error)
);

axiosClient.interceptors.response.use(
  (res) => res,
  (err) => Promise.reject(err)
);

export default axiosClient;
