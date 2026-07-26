import axiosClient from "./axiosClient";

const url = "/macro";

const macroApi = {
  // Tính TDEE theo cân nặng + mức vận động (method-1)
  getTdeeMethod1: (data) => {
    return axiosClient.post(`${url}/calculate-expenditure/method-1`, data);
  },

  // Tính mục tiêu macro (calo/protein/carb/fat) từ TDEE + mục tiêu tập luyện
  calculateMacros: (data) => {
    return axiosClient.post(`${url}/calculate-macros`, data);
  },

  // Lưu các chỉ số dinh dưỡng đã chốt lên user (backend)
  updateExpenditure: (userId, data) => {
    return axiosClient.put(`${url}/update-expenditure/${userId}`, data);
  },
};

export default macroApi;
