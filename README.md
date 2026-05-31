# SmartMeal

Starter project (Expo + React Native) — kế thừa cấu trúc base từ Nutrition-Warrior, chỉ giữ các phần dùng chung để phát triển ứng dụng mới nhanh hơn.

## Cấu trúc

```
SmartMeal/
├── App.js                      # Stack navigator + Redux Provider + PersistGate
├── app/
│   └── store.js                # Redux Toolkit + redux-persist (AsyncStorage)
├── api/
│   └── axiosClient.js          # Axios instance dùng chung — đổi baseURL khi tích hợp
├── assets/                     # Đặt icon.png, font, ảnh ở đây
├── components/
│   ├── ActivityIndicatorLoadingPage.js
│   ├── Back.js
│   ├── Dropdown.js
│   └── HeaderComponent.js
├── navigation/
│   └── BottomNavigation.js     # Bottom tabs: Home / Explore / Profile
├── reducers/
│   ├── index.js
│   ├── authReducer.js          # LOGIN / LOGOUT / REFRESH / UPDATE
│   └── userReducer.js          # UPDATE_USER / CLEAR_USER
├── resources/
│   ├── Colors.js               # Bảng màu chung
│   └── Themes.js
├── screens/
│   ├── splashscreen/
│   ├── loginscreen/
│   ├── registerscreen/
│   ├── homescreen/
│   ├── profilescreen/
│   └── emptyscreen/
└── utils/
    └── dateUtils.js
```

## Bắt đầu

```bash
cd SmartMeal
npm install
npx expo start
```

> Lưu ý: cần thêm file `assets/icon.png` (hoặc đổi đường dẫn trong `app.json`) trước khi build.

## Luồng điều hướng

- `Splash` → `Login` → `Register` (optional) → `MainScreen` (BottomNavigation)
- `MainScreen` tabs: `Home`, `Explore`, `Profile`
- Auth state lưu trong Redux + persist qua AsyncStorage, app sẽ tự bỏ qua Splash khi `user.first_login === false`.

## Thêm screen mới

1. Tạo folder `screens/<tên>/index.js` (và `style.js` nếu cần).
2. Import vào `App.js` và đăng ký `<Stack.Screen />`, hoặc thêm vào `navigation/BottomNavigation.js` nếu là tab.
3. Dùng `Colors` từ `resources/Colors.js` để giữ đồng bộ theme.

## Gắn API

- Sửa `baseURL` trong `api/axiosClient.js`.
- Tạo file API mới trong `api/`, ví dụ `mealApi.js`, theo pattern `axiosClient.get/post`.
- Bỏ comment phần inject `Authorization` header trong `axiosClient.js` khi đã có auth token.
