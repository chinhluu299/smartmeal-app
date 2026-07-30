import axiosClient from "./axiosClient";

const detectionApi = {
  // Gửi ảnh lên backend để nhận diện nguyên liệu (YOLO).
  // Ảnh chụp từ camera luôn là JPEG, còn ảnh chọn từ máy có thể là PNG/HEIC...
  // nên cho phép truyền đúng tên file + MIME thay vì mặc định photo.jpg.
  detectIngredients: (photoUri, { name = "photo.jpg", type = "image/jpeg" } = {}) => {
    const formData = new FormData();
    formData.append("file", { uri: photoUri, name, type });
    return axiosClient.post("/detect", formData, {
      headers: { "Content-Type": "multipart/form-data" },
      timeout: 30000,
    });
  },
};

export default detectionApi;
