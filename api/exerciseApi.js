import axiosClient, { API_BASE_URL } from "./axiosClient";

const url = "/exercises";

// ExerciseDB không còn trả gifUrl; ảnh được backend proxy qua /exercises/image/{id}
export const getExerciseImageUrl = (id, resolution = 360) =>
  id ? `${API_BASE_URL}${url}/image/${id}?resolution=${resolution}` : undefined;

const exerciseApi = {
  getAllExercises: (limit = 10) =>
    axiosClient.get(`${url}/get-all-exercises?limit=${limit}`),

  getExercisesByName: (keyword) =>
    axiosClient.get(`${url}/get-exercises-by-name/${keyword}`),

  getExercisesByBodyPart: (keyword) =>
    axiosClient.get(`${url}/get-exercises-for-body-part/${keyword}`),

  getListEquipment: () => axiosClient.get(`${url}/get-equipment-list`),

  getExerciseByEquipment: (keyword) =>
    axiosClient.get(`${url}/get-exercises-by-equipment/${keyword}`),

  getExerciseByTarget: (keyword) =>
    axiosClient.get(`${url}/get-exercises-by-target/${keyword}`),

  getListTarget: () => axiosClient.get(`${url}/get-target-list`),
};

export default exerciseApi;
