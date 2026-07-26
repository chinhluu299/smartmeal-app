import axiosClient from "./axiosClient";

const detectionApi = {
  // Gửi ảnh chụp lên backend để nhận diện nguyên liệu (YOLO).
  detectIngredients: (photoUri) => {
    const formData = new FormData();
    formData.append("file", {
      uri: photoUri,
      name: "photo.jpg",
      type: "image/jpeg",
    });
    return axiosClient.post("/detect", formData, {
      headers: { "Content-Type": "multipart/form-data" },
      timeout: 30000,
    });
  },
};

export default detectionApi;
