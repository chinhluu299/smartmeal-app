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

// Lấy daily log theo ngày trong danh sách daily_logs của user.
export const findDailyLog = (dailyLogs = [], dateKey = toDateKey()) => {
  if (!Array.isArray(dailyLogs)) return null;
  return dailyLogs.find((log) => log?.date === dateKey) || null;
};

// Tổng hợp các chỉ số dinh dưỡng đã nạp / mục tiêu / còn lại cho 1 ngày.
// Trả về mọi giá trị đã làm tròn, an toàn khi user/log rỗng.
export const summarizeDay = (user, dateKey = toDateKey()) => {
  const log = findDailyLog(user?.daily_logs, dateKey);

  const goals = {
    calories: Math.round(user?.caloric_intake_goal || user?.tdee || 0),
    protein: Math.round(user?.daily_protein_goal || 0),
    carbs: Math.round(user?.daily_carb_goal || 0),
    fat: Math.round(user?.daily_fat_goal || 0),
  };

  const intake = {
    calories: Math.round(log?.caloric_intake || 0),
    protein: Math.round(log?.protein_intake || 0),
    carbs: Math.round(log?.carb_intake || 0),
    fat: Math.round(log?.fat_intake || 0),
  };

  return { goals, intake };
};

// Dữ liệu 7 ngày gần nhất cho biểu đồ tuần: % calo nạp so với mục tiêu.
export const buildWeek = (user) => {
  const labels = ["M", "T", "W", "T", "F", "S", "S"]; // Mon..Sun
  const today = new Date();
  // JS getDay(): 0=Sun..6=Sat -> chỉ số Mon-first
  const mondayIndex = (today.getDay() + 6) % 7;
  const monday = new Date(today);
  monday.setDate(today.getDate() - mondayIndex);

  const goalCalories = user?.caloric_intake_goal || user?.tdee || 0;

  return labels.map((day, i) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    const key = toDateKey(d);
    const log = findDailyLog(user?.daily_logs, key);
    const intake = log?.caloric_intake || 0;
    const pct = goalCalories > 0 ? Math.round((intake / goalCalories) * 100) : 0;
    return { day, pct, active: i === mondayIndex };
  });
};
