import axiosClient from "./axiosClient";

const url = "/workout";

const workoutApi = {
  // Gợi ý giáo án tuần dựa trên chỉ số cơ thể + mục tiêu (rule-based).
  // data: { height, weight, activity_level, goal, overweight?, sex?, age? }
  recommend: (data) => axiosClient.post(`${url}/recommend`, data),

  // Lưu lịch tập tuần (buổi đã gán vào các thứ) vào tài khoản. Trả user cập nhật.
  saveSchedule: (userId, schedule) =>
    axiosClient.post(`${url}/schedule/${userId}`, { schedule }),
};

export default workoutApi;
