import React, { useMemo, useCallback } from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from "react-native";
import Svg, { Circle } from "react-native-svg";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useNavigation, useFocusEffect } from "@react-navigation/native";
import { useSelector, useDispatch } from "react-redux";
import Ionicons from "react-native-vector-icons/Ionicons";
import { Colors } from "../../resources/Colors";
import authApi from "../../api/authApi";
import {
  summarizeDay,
  buildWeek,
  summarizeWeek,
  findDailyLog,
  toDateKey,
  formatDayLabel,
} from "../../utils/nutrition";

const DARK = Colors.primary_3;
const MUTED = "#8C9491";
const BG = "#F4FBFA";
const BORDER = "#ECE6D8";
// Calo dùng màu cam, macro dùng đúng bộ màu của màn kết quả quét để cùng một
// chỉ số luôn mang một màu xuyên suốt app.
const CAL_COLOR = Colors.orange;

const MACROS = [
  { key: "protein", label: "Đạm", color: Colors.primary_2 },
  { key: "carbs", label: "Carb", color: Colors.dark },
  { key: "fat", label: "Béo", color: Colors.brown },
];

const CalorieRing = ({ value, goal, size = 200, stroke = 16 }) => {
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const progress = goal > 0 ? Math.min(value / goal, 1) : 0;
  const offset = circumference * (1 - progress);

  return (
    <View style={{ width: size, height: size, alignItems: "center", justifyContent: "center" }}>
      <Svg width={size} height={size}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="#E3EFEE"
          strokeWidth={stroke}
          fill="none"
        />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={CAL_COLOR}
          strokeWidth={stroke}
          strokeLinecap="round"
          fill="none"
          strokeDasharray={`${circumference} ${circumference}`}
          strokeDashoffset={offset}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>
      <View style={styles.ringCenter}>
        <Text style={styles.ringValue}>{value.toLocaleString("vi-VN")}</Text>
        <Text style={styles.ringGoal}>/ {goal.toLocaleString("vi-VN")} kcal</Text>
      </View>
    </View>
  );
};

// Thanh tiến độ của một macro: phần đã nạp so với mục tiêu.
const MacroBar = ({ label, value, goal, color }) => {
  const pct = goal > 0 ? Math.min(Math.round((value / goal) * 100), 100) : 0;
  return (
    <View style={styles.macroRow}>
      <View style={styles.macroHead}>
        <Text style={styles.macroLabel}>{label}</Text>
        <Text style={styles.macroValue}>
          {value}
          <Text style={styles.macroGoal}> / {goal}g</Text>
        </Text>
      </View>
      <View style={styles.macroTrack}>
        <View style={[styles.macroFill, { width: `${pct}%`, backgroundColor: color }]} />
      </View>
    </View>
  );
};

const StatCard = ({ icon, value, label, color }) => (
  <View style={styles.statCard}>
    <Ionicons name={icon} size={16} color={color} />
    <Text style={styles.statValue}>{value}</Text>
    <Text style={styles.statLabel}>{label}</Text>
  </View>
);

const ActionTile = ({ icon, label, color, onPress }) => (
  <TouchableOpacity activeOpacity={0.85} onPress={onPress} style={styles.tile}>
    <View style={[styles.tileIcon, { backgroundColor: color }]}>
      <Ionicons name={icon} size={19} color="#fff" />
    </View>
    <Text style={styles.tileLabel}>{label}</Text>
  </TouchableOpacity>
);

const HomeScreen = () => {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const dispatch = useDispatch();
  const user = useSelector((state) => state.rootReducer.user);

  const todayKey = toDateKey();
  const todayLabel = useMemo(() => formatDayLabel(todayKey), [todayKey]);

  // Chỉ số dinh dưỡng thật: mục tiêu (từ survey) + lượng đã nạp hôm nay
  // (từ daily_logs). Mặc định 0 khi chưa log món nào.
  const { goals, intake } = useMemo(() => summarizeDay(user), [user]);
  const week = useMemo(() => buildWeek(user), [user]);
  const weekStats = useMemo(() => summarizeWeek(week), [week]);

  const todayLog = findDailyLog(user?.daily_logs, todayKey);
  const burnedToday = Math.round(todayLog?.calories_burned || 0);
  const remaining = goals.calories - intake.calories;
  // Chưa làm khảo sát -> mục tiêu = 0, khi đó nói "vượt mục tiêu" là vô nghĩa.
  const hasGoal = goals.calories > 0;

  // Cột cao nhất trong tuần dùng làm mốc 100% chiều cao cột, để ngày vượt mục
  // tiêu không bị cắt ngọn (mốc tối thiểu là 100% mục tiêu).
  const chartMax = useMemo(
    () => Math.max(100, ...week.map((d) => d.pct)),
    [week]
  );
  // Vạch mục tiêu nằm ở mốc 100% (pct đã tính theo mục tiêu riêng của từng
  // ngày, nên cùng một chiều cao đại diện đúng mục tiêu của mọi cột).
  const goalLinePct = (100 / chartMax) * 100;

  // Đồng bộ dữ liệu mới nhất từ backend mỗi khi vào màn hình (nếu đã đăng nhập
  // -> có email). Lấy về daily_logs + chỉ số mới rồi cập nhật redux.
  useFocusEffect(
    useCallback(() => {
      if (!user?.email) return;
      let active = true;
      authApi
        .getUserByEmail(user.email)
        .then((res) => {
          if (active && res.data?.success && res.data.data) {
            dispatch({ type: "UPDATE_USER", payload: res.data.data });
          }
        })
        .catch(() => {});
      return () => {
        active = false;
      };
    }, [user?.email, dispatch])
  );

  return (
    <View style={[styles.container, { paddingTop: insets.top + 8 }]}>
      <ScrollView
        contentContainerStyle={{ paddingBottom: 140 }}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.headerTitle}>
          Hôm nay{user?.name ? `, ${user.name.split(" ").slice(-1)[0]}` : ""}
        </Text>
        <Text style={styles.headerSub}>{todayLabel}</Text>

        {/* Vòng calo + số còn lại */}
        <View style={styles.ringWrap}>
          <CalorieRing value={intake.calories} goal={goals.calories} />
          <Text style={styles.remainText}>
            {!hasGoal ? (
              "Chưa có mục tiêu calo — hoàn tất khảo sát để theo dõi"
            ) : remaining >= 0 ? (
              <>
                Còn lại <Text style={styles.remainStrong}>{remaining.toLocaleString("vi-VN")} kcal</Text>
              </>
            ) : (
              <>
                Vượt mục tiêu{" "}
                <Text style={styles.remainStrong}>
                  {Math.abs(remaining).toLocaleString("vi-VN")} kcal
                </Text>
              </>
            )}
          </Text>
        </View>

        {/* Macro hôm nay */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Dinh dưỡng hôm nay</Text>
          {MACROS.map((m) => (
            <MacroBar
              key={m.key}
              label={m.label}
              value={intake[m.key]}
              goal={goals[m.key]}
              color={m.color}
            />
          ))}
          <View style={styles.burnedRow}>
            <Ionicons name="flame" size={14} color={CAL_COLOR} />
            <Text style={styles.burnedText}>
              {burnedToday > 0
                ? `Đã tiêu hao ${burnedToday} kcal qua vận động`
                : "Chưa ghi buổi tập nào hôm nay"}
            </Text>
          </View>
        </View>

        {/* Biểu đồ tuần - chạm vào cột để mở nhật ký ngày đó */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Tuần này</Text>
          <View style={styles.weekRow}>
            {week.map((d) => {
              const heightPct = Math.min((d.pct / chartMax) * 100, 100);
              // Không tô màu "cảnh báo" cho ngày vượt mục tiêu: vượt là tốt hay
              // xấu còn tuỳ mục tiêu (giảm mỡ vs tăng cơ). Vạch mục tiêu bên
              // dưới đã đủ cho người dùng tự thấy cột nào vượt.
              const fillColor = !d.logged
                ? "#E3EFEE"
                : d.isToday
                ? CAL_COLOR
                : Colors.primary_2;
              return (
                <TouchableOpacity
                  key={d.dateKey}
                  style={styles.weekItem}
                  activeOpacity={d.isFuture ? 1 : 0.7}
                  disabled={d.isFuture}
                  onPress={() => navigation.navigate("Meals", { date: d.dateKey })}
                >
                  <Text style={styles.weekKcal}>{d.logged ? d.intake : ""}</Text>
                  <View style={styles.weekBar}>
                    <View
                      style={[
                        styles.weekBarFill,
                        {
                          height: `${Math.max(heightPct, d.logged ? 6 : 3)}%`,
                          backgroundColor: fillColor,
                        },
                      ]}
                    />
                    {/* Vạch mục tiêu: cột vượt qua vạch = hôm đó nạp quá mục tiêu */}
                    <View style={[styles.goalLine, { bottom: `${goalLinePct}%` }]} />
                  </View>
                  <Text
                    style={[
                      styles.weekDay,
                      d.isToday && { color: CAL_COLOR, fontWeight: "800" },
                      d.isFuture && { color: "#C6D3D1" },
                    ]}
                  >
                    {d.day}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <View style={styles.statsRow}>
            <StatCard
              icon="checkmark-circle-outline"
              value={`${weekStats.daysLogged}/7`}
              label="Ngày đã ghi"
              color={Colors.primary_2}
            />
            <StatCard
              icon="restaurant-outline"
              value={weekStats.avgIntake.toLocaleString("vi-VN")}
              label="TB kcal/ngày"
              color={CAL_COLOR}
            />
            <StatCard
              icon="flame-outline"
              value={weekStats.totalBurned.toLocaleString("vi-VN")}
              label="Kcal tiêu hao"
              color={Colors.dark}
            />
          </View>
        </View>

        {/* Lối tắt tới các luồng chính */}
        <View style={styles.tilesRow}>
          <ActionTile
            icon="camera-outline"
            label="Quét tủ lạnh"
            color={Colors.primary_2}
            onPress={() => navigation.navigate("Scan")}
          />
          <ActionTile
            icon="add"
            label="Ghi món ăn"
            color={CAL_COLOR}
            onPress={() => navigation.navigate("Meals")}
          />
          <ActionTile
            icon="barbell-outline"
            label="Tập luyện"
            color={Colors.dark}
            onPress={() => navigation.navigate("Workout")}
          />
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: BG,
    paddingHorizontal: 20,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: "900",
    color: DARK,
    marginTop: 8,
  },
  headerSub: {
    fontSize: 13,
    color: MUTED,
    marginTop: 2,
    textTransform: "capitalize",
  },
  ringWrap: {
    alignItems: "center",
    marginTop: 18,
  },
  ringCenter: {
    position: "absolute",
    alignItems: "center",
  },
  ringValue: {
    fontSize: 36,
    fontWeight: "900",
    color: DARK,
  },
  ringGoal: {
    fontSize: 13,
    color: MUTED,
    marginTop: 4,
    fontWeight: "600",
  },
  remainText: {
    marginTop: 14,
    fontSize: 13,
    color: MUTED,
    fontWeight: "600",
  },
  remainStrong: {
    color: DARK,
    fontWeight: "900",
  },
  card: {
    backgroundColor: "#fff",
    borderRadius: 18,
    padding: 16,
    marginTop: 18,
    borderWidth: 1,
    borderColor: BORDER,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: "800",
    color: DARK,
    marginBottom: 14,
  },
  macroRow: {
    marginBottom: 14,
  },
  macroHead: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "baseline",
    marginBottom: 6,
  },
  macroLabel: {
    fontSize: 13,
    fontWeight: "700",
    color: DARK,
  },
  macroValue: {
    fontSize: 13,
    fontWeight: "800",
    color: DARK,
  },
  macroGoal: {
    fontSize: 12,
    fontWeight: "600",
    color: MUTED,
  },
  macroTrack: {
    height: 7,
    borderRadius: 4,
    backgroundColor: "#EFF5F4",
    overflow: "hidden",
  },
  macroFill: {
    height: "100%",
    borderRadius: 4,
  },
  burnedRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "#F1F0EA",
  },
  burnedText: {
    fontSize: 12,
    color: MUTED,
    fontWeight: "600",
  },
  weekRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  weekItem: {
    alignItems: "center",
    flex: 1,
  },
  weekKcal: {
    fontSize: 9,
    fontWeight: "700",
    color: MUTED,
    marginBottom: 4,
    height: 12,
  },
  weekBar: {
    width: 26,
    height: 70,
    borderRadius: 10,
    backgroundColor: "#F4FBFA",
    borderWidth: 1,
    borderColor: "#E9F1F0",
    overflow: "hidden",
    justifyContent: "flex-end",
  },
  weekBarFill: {
    width: "100%",
    borderRadius: 9,
  },
  goalLine: {
    position: "absolute",
    left: 0,
    right: 0,
    height: 1.5,
    backgroundColor: "rgba(5,65,66,0.35)",
  },
  weekDay: {
    fontSize: 11,
    fontWeight: "700",
    color: MUTED,
    marginTop: 6,
  },
  statsRow: {
    flexDirection: "row",
    gap: 8,
    marginTop: 16,
  },
  statCard: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: "#F4FBFA",
  },
  statValue: {
    fontSize: 16,
    fontWeight: "900",
    color: DARK,
    marginTop: 4,
  },
  statLabel: {
    fontSize: 10,
    fontWeight: "600",
    color: MUTED,
    marginTop: 2,
  },
  tilesRow: {
    flexDirection: "row",
    gap: 10,
    marginTop: 18,
  },
  tile: {
    flex: 1,
    backgroundColor: "#fff",
    borderRadius: 16,
    paddingVertical: 14,
    alignItems: "center",
    gap: 8,
    borderWidth: 1,
    borderColor: BORDER,
  },
  tileIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
  },
  tileLabel: {
    fontSize: 12,
    fontWeight: "700",
    color: DARK,
    textAlign: "center",
  },
});

export default HomeScreen;
