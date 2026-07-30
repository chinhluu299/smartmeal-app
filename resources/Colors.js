// Màu thương hiệu + màu ngữ nghĩa. Bảng xám cũ (background #f1f1f1,
// light_gray, black, third...) đã bị gỡ: đó là "bảng màu thứ ba" khiến các màn
// ngoài luồng tab lệch tông so với phần còn lại. Dùng `Theme` bên dưới cho nền,
// thẻ, viền và chữ; chỉ thêm màu mới vào đây khi nó thực sự mang ý nghĩa riêng.
export const Colors = {
  dark: "#448564",
  error: "#DC143C",
  orange: "#F28322",
  brown: "#CE8B54",

  primary: "#87D1D2",
  primary_2: "#00A299",
  primary_3: "#054142",
};

// Bộ token giao diện dùng chung cho các màn chính. Trước đây mỗi màn tự khai
// báo lại BG/DARK/MUTED nên dễ lệch nhau (profile từng dùng nền xám
// #f1f1f1, home từng dùng nền kem #FAF7F1).
export const Theme = {
  bg: "#F4FBFA",       // nền màn hình
  card: "#FFFFFF",     // nền thẻ
  border: "#ECE6D8",   // viền thẻ
  text: Colors.primary_3,
  muted: "#8C9491",
  track: "#EFF5F4",    // nền thanh tiến độ / ô phụ
  disabled: "#C6D3D1", // chữ/icon/nút đang bị khoá
  danger: "#C25A5A",   // hành động phá huỷ (xoá món khỏi nhật ký)
};
