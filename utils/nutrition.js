// Tiện ích tính toán dinh dưỡng dùng chung cho survey & trang chủ.
// Công thức bám theo backend (app/services/macro.py & daily_log.py).

const KG_TO_LBS = 2.20462262;

const ACTIVITY_FACTOR = {
  "Less Active": 14,
  "Not Sure": 16,
  "More Active": 18,
};

// TDEE = weight(kg) * factor * KG_TO_LBS (method-1)
export const calculateTdeeLocal = ({ weight, activity }) => {
  const w = parseFloat(weight) || 0;
  const factor = ACTIVITY_FACTOR[activity] ?? 16;
  return w * factor * KG_TO_LBS;
};

// Mục tiêu macro từ TDEE + goal. Mirror của services/macro.calculate_macros.
export const calculateMacrosLocal = ({
  goal,
  weight,
  tdee,
  overweight = false,
  dailyProteinPerKg = 1.8,
  dailyProteinForOverweight = 0,
  dailyFatPercentage = 25,
  deficitPercentage = 0,
  surplusPercentage = 0,
}) => {
  const w = parseFloat(weight) || 0;
  let caloric = tdee;
  if (goal === "Lose Fat") caloric = tdee * (1 - deficitPercentage / 100);
  else if (goal === "Gain Muscle") caloric = tdee * (1 + surplusPercentage / 100);

  // Người thừa cân: dùng mục tiêu đạm cố định (g/ngày) thay vì theo cân nặng
  // hiện tại — khớp calculate_macros của backend (đã port từ Nutrition Warrior).
  const dailyProtein = overweight
    ? parseFloat(dailyProteinForOverweight) || 0
    : dailyProteinPerKg * w;
  const dailyFat = (caloric * dailyFatPercentage) / 100 / 9;
  const dailyCarb = (caloric - (dailyProtein * 4 + dailyFat * 9)) / 4;

  return {
    goal,
    caloric_intake_goal: caloric,
    daily_protein_goal: dailyProtein,
    daily_fat_goal: dailyFat,
    daily_carb_goal: dailyCarb,
  };
};

// Nhân chỉ số dinh dưỡng per-100g theo khối lượng thực (gram). Khớp đúng công
// thức backend `_scale` trong services/nutrition.py để dinh dưỡng người dùng tự
// chỉnh gram trùng với dinh dưỡng backend đã tính.
export const scaleNutrients = (per100, grams) => {
  const factor = grams / 100;
  const out = {};
  Object.keys(per100 || {}).forEach((k) => {
    out[k] = Math.round((per100[k] || 0) * factor * 100) / 100;
  });
  return out;
};

// Định dạng ngày local thành YYYY-MM-DD (khớp key date của daily_logs).
export const toDateKey = (date = new Date()) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
};

// Đọc ngược YYYY-MM-DD về Date theo giờ địa phương. KHÔNG dùng
// `new Date("2026-07-26")` vì chuỗi dạng này được parse theo UTC -> ở múi giờ
// lệch UTC sẽ ra sai ngày.
export const parseDateKey = (key) => {
  const [y, m, d] = String(key).split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
};

// Dịch một dateKey đi `days` ngày (âm = lùi về quá khứ).
export const shiftDateKey = (key, days) => {
  const d = parseDateKey(key);
  d.setDate(d.getDate() + days);
  return toDateKey(d);
};

// Nhãn ngày đầy đủ tiếng Việt, vd "Chủ Nhật, 26 tháng 7".
export const formatDayLabel = (key) =>
  parseDateKey(key).toLocaleDateString("vi-VN", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });

// Lấy daily log theo ngày trong danh sách daily_logs của user.
export const findDailyLog = (dailyLogs = [], dateKey = toDateKey()) => {
  if (!Array.isArray(dailyLogs)) return null;
  return dailyLogs.find((log) => log?.date === dateKey) || null;
};

// Tổng hợp các chỉ số dinh dưỡng đã nạp / mục tiêu / còn lại cho 1 ngày.
// Trả về mọi giá trị đã làm tròn, an toàn khi user/log rỗng.
export const summarizeDay = (user, dateKey = toDateKey()) => {
  const log = findDailyLog(user?.daily_logs, dateKey);

  // Ngày đã qua: dùng mục tiêu đã chốt trong chính log đó (backend lưu lại khi
  // tạo log) để xem lại đúng mức đặt ra lúc ấy, kể cả khi sau này user đổi mục
  // tiêu. Hôm nay: dùng mục tiêu hiện tại để phản ánh ngay thay đổi vừa chỉnh.
  const isPast = dateKey < toDateKey();
  const goalOf = (logKey, current) =>
    Math.round((isPast && log?.[logKey]) || current || 0);

  const goals = {
    calories: goalOf(
      "caloric_intake_goal",
      user?.caloric_intake_goal || user?.tdee
    ),
    protein: goalOf("daily_protein_goal", user?.daily_protein_goal),
    carbs: goalOf("daily_carb_goal", user?.daily_carb_goal),
    fat: goalOf("daily_fat_goal", user?.daily_fat_goal),
  };

  const intake = {
    calories: Math.round(log?.caloric_intake || 0),
    protein: Math.round(log?.protein_intake || 0),
    carbs: Math.round(log?.carb_intake || 0),
    fat: Math.round(log?.fat_intake || 0),
  };

  return { goals, intake };
};

// BMI + phân loại WHO. Ngưỡng khớp đúng `compute_bmi` trong
// smartmeal-api/app/services/workout.py để hồ sơ và bộ gợi ý giáo án không nói
// hai kiểu khác nhau về cùng một người.
export const computeBmi = (heightCm, weightKg) => {
  const h = (heightCm || 0) / 100;
  if (h <= 0 || !weightKg) return null;
  const bmi = weightKg / (h * h);
  let label;
  if (bmi < 18.5) label = "Thiếu cân";
  else if (bmi < 25) label = "Bình thường";
  else if (bmi < 30) label = "Thừa cân";
  else label = "Béo phì";
  return { value: Math.round(bmi * 10) / 10, label };
};

// Các bữa trong một daily log.
export const MEAL_KEYS = ["breakfast", "lunch", "dinner"];

// Ngày đó có ghi món nào không (log rỗng vẫn được tạo khi ghi buổi tập).
export const hasFoodLogged = (log) =>
  MEAL_KEYS.some((k) => (log?.[k] || []).length > 0);

// Dữ liệu tuần hiện tại (T2 -> CN) cho biểu đồ theo dõi.
// Mỗi ngày dùng mục tiêu riêng của ngày đó qua summarizeDay, nên tuần có đổi
// mục tiêu giữa chừng vẫn so sánh đúng với mức áp dụng lúc ấy.
export const buildWeek = (user) => {
  const labels = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];
  const todayKey = toDateKey();
  const today = new Date();
  // JS getDay(): 0=CN..6=T7 -> chỉ số Mon-first
  const mondayIndex = (today.getDay() + 6) % 7;
  const monday = new Date(today);
  monday.setDate(today.getDate() - mondayIndex);

  return labels.map((day, i) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    const key = toDateKey(d);
    const log = findDailyLog(user?.daily_logs, key);
    const { goals, intake } = summarizeDay(user, key);
    const pct =
      goals.calories > 0 ? Math.round((intake.calories / goals.calories) * 100) : 0;

    return {
      day,
      dateKey: key,
      intake: intake.calories,
      goal: goals.calories,
      burned: Math.round(log?.calories_burned || 0),
      pct,
      logged: hasFoodLogged(log),
      isToday: key === todayKey,
      isFuture: key > todayKey,
    };
  });
};

// Tổng hợp cả tuần cho các ô chỉ số. Trung bình chỉ tính trên những ngày đã
// thực sự ghi món - nếu chia cho cả 7 thì ngày chưa ghi sẽ kéo tụt con số.
export const summarizeWeek = (week = []) => {
  const loggedDays = week.filter((d) => d.logged);
  const avgIntake = loggedDays.length
    ? Math.round(loggedDays.reduce((s, d) => s + d.intake, 0) / loggedDays.length)
    : 0;

  return {
    daysLogged: loggedDays.length,
    avgIntake,
    totalBurned: week.reduce((s, d) => s + d.burned, 0),
  };
};
