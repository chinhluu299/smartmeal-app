import axiosClient from "./axiosClient";

const url = "/foods";

const foodApi = {
  // Gợi ý thực phẩm theo tên (chỉ tên + ảnh, chưa kèm dinh dưỡng).
  searchFoods: (query, number = 12) =>
    axiosClient.get(`${url}/search`, { params: { q: query, number } }),

  // Dinh dưỡng per-100g của một món trong danh sách gợi ý.
  getNutrition: (foodId) => axiosClient.get(`${url}/${foodId}/nutrition`),

  // Dự phòng: tra dinh dưỡng theo tên tự nhập khi không có gợi ý nào khớp.
  getNutritionByName: (name) =>
    axiosClient.get(`${url}/nutrition-by-name`, { params: { name } }),
};

export default foodApi;
