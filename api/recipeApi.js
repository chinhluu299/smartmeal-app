import axiosClient from "./axiosClient";

const url = "/recipes";

const recipeApi = {
  // Gợi ý món ăn nấu được từ danh sách tên nguyên liệu đã detect.
  suggestRecipes: (ingredientNames, number = 10) =>
    axiosClient.post(`${url}/suggest`, { ingredients: ingredientNames, number }),

  getRecipeDetail: (id) => axiosClient.get(`${url}/${id}`),
};

export default recipeApi;
