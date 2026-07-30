import axiosClient from "./axiosClient";

const url = "/daily-logs";

const dailyLogApi = {
  // Thêm 1 món vào bữa (breakfast/lunch/dinner) của ngày `date` (YYYY-MM-DD).
  // Backend cộng dồn calo/đạm/carb/béo và trả về user đã cập nhật.
  addFood: (userId, date, data) =>
    axiosClient.post(`${url}/add-food/${userId}/${date}`, data),

  // Xoá món thứ `index` khỏi bữa `meal` của ngày `date`. Gửi kèm `label` để
  // backend đối chiếu, tránh xoá nhầm nếu danh sách đã đổi kể từ lúc render.
  // Backend tính lại tổng calo/macro của ngày và trả về user đã cập nhật.
  removeFood: (userId, date, { meal, index, label }) =>
    axiosClient.post(`${url}/remove-food/${userId}/${date}`, {
      meal,
      index,
      label,
    }),

  // Ghi 1 buổi tập đã hoàn thành + calo tiêu hao vào nhật ký ngày `date`.
  // workout: { focus, type, calories_burned, minutes?, exercises_count?, key? }
  addWorkout: (userId, date, workout) =>
    axiosClient.post(`${url}/add-workout/${userId}/${date}`, { workout }),
};

export default dailyLogApi;
