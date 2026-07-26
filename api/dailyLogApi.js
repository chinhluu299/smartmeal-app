import axiosClient from "./axiosClient";

const url = "/daily-logs";

const dailyLogApi = {
  // Thêm 1 món vào bữa (breakfast/lunch/dinner) của ngày `date` (YYYY-MM-DD).
  // Backend cộng dồn calo/đạm/carb/béo và trả về user đã cập nhật.
  addFood: (userId, date, data) =>
    axiosClient.post(`${url}/add-food/${userId}/${date}`, data),

  // Ghi 1 buổi tập đã hoàn thành + calo tiêu hao vào nhật ký ngày `date`.
  // workout: { focus, type, calories_burned, minutes?, exercises_count?, key? }
  addWorkout: (userId, date, workout) =>
    axiosClient.post(`${url}/add-workout/${userId}/${date}`, { workout }),
};

export default dailyLogApi;
