const initialState = {
  id: "",
  name: "",
  email: "",
  phone_number: "",
  profile_picture: "",
  first_login: true,
};

export default function userReducer(state = initialState, action) {
  switch (action.type) {
    case "UPDATE_USER":
      return {
        ...state,
        ...action.payload,
      };
    case "CLEAR_USER":
      return initialState;
    default:
      return state;
  }
}
