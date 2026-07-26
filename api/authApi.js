import axiosClient from "./axiosClient";

const url = "/auth";

const authApi = {
  register: (data) => axiosClient.post(url, data),

  login: (data) => axiosClient.post(`${url}/login`, data),

  // Lấy thông tin user (kèm chỉ số dinh dưỡng + daily_logs) theo email
  getUserByEmail: (email) => axiosClient.get(`${url}/detail/${email}`),

  updateProfile: (userId, data) => axiosClient.put(`${url}/update/${userId}`, data),
};

export default authApi;
