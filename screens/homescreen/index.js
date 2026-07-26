import React, { useMemo, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
} from "react-native";
import Svg, { Circle } from "react-native-svg";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useNavigation, useFocusEffect } from "@react-navigation/native";
import { useSelector, useDispatch } from "react-redux";
import Ionicons from "react-native-vector-icons/Ionicons";
import { Colors } from "../../resources/Colors";
import authApi from "../../api/authApi";
import { summarizeDay, buildWeek } from "../../utils/nutrition";

const BG = "#FAF7F1";
const ACCENT = Colors.orange;
const DARK = Colors.primary_3;
const MUTED = "#8C9491";

const CalorieRing = ({ value, goal, size = 220, stroke = 18 }) => {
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
          stroke="#E6E2D7"
          strokeWidth={stroke}
          fill="none"
        />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={ACCENT}
          strokeWidth={stroke}
          strokeLinecap="round"
          fill="none"
          strokeDasharray={`${circumference} ${circumference}`}
          strokeDashoffset={offset}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>
      <View style={styles.ringCenter}>
        <Text style={styles.ringValue}>{value.toLocaleString()}</Text>
        <Text style={styles.ringGoal}>of {goal.toLocaleString()} kcal</Text>
      </View>
    </View>
  );
};

const MacroCol = ({ label, value, goal }) => (
  <View style={styles.macroCol}>
    <Text style={styles.macroLabel}>{label}</Text>
    <Text style={styles.macroValue}>
      {value}
      <Text style={styles.macroGoal}>/{goal}</Text>
    </Text>
  </View>
);

const ActionTile = ({ icon, label, bg, onPress }) => (
  <TouchableOpacity
    activeOpacity={0.85}
    onPress={onPress}
    style={[styles.tile, { backgroundColor: bg }]}
  >
    <Ionicons name={icon} size={26} color={DARK} />
    <Text style={styles.tileLabel}>{label}</Text>
  </TouchableOpacity>
);

const WeekDot = ({ day, pct, active }) => (
  <View style={styles.weekItem}>
    <Text style={[styles.weekDay, active && { color: ACCENT, fontWeight: "800" }]}>
      {day}
    </Text>
    <View
      style={[
        styles.weekBar,
        active && { backgroundColor: "#FBD9C7", borderColor: ACCENT },
      ]}
    >
      <View
        style={[
          styles.weekBarFill,
          { height: `${Math.min(Math.max(pct, 8), 100)}%`, backgroundColor: active ? ACCENT : "#CFC9BC" },
        ]}
      />
    </View>
  </View>
);

const HomeScreen = () => {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const dispatch = useDispatch();
  const user = useSelector((state) => state.rootReducer.user);

  const today = useMemo(() => {
    const d = new Date();
    const month = d.toLocaleString("en-US", { month: "short" });
    const weekday = d.toLocaleString("en-US", { weekday: "short" });
    return `${month} ${d.getDate()} · ${weekday}`;
  }, []);

  // Chỉ số dinh dưỡng thật: mục tiêu (từ survey) + lượng đã nạp hôm nay
  // (từ daily_logs). Mặc định 0 khi chưa log món nào.
  const { goals, intake } = useMemo(() => summarizeDay(user), [user]);
  const week = useMemo(() => buildWeek(user), [user]);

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
        <View style={styles.header}>
          <View style={{ flex: 1 }}>
            <Text style={styles.headerTitle}>
              Today{user?.name ? `, ${user.name.split(" ")[0]}` : ""}
            </Text>
            <Text style={styles.headerSub}>{today}</Text>
          </View>
          <TouchableOpacity style={styles.headerIcon} activeOpacity={0.7}>
            <Ionicons name="search" size={20} color={DARK} />
          </TouchableOpacity>
          <TouchableOpacity style={[styles.headerIcon, { marginLeft: 10 }]} activeOpacity={0.7}>
            <Ionicons name="notifications-outline" size={20} color={DARK} />
          </TouchableOpacity>
        </View>

        <View style={styles.ringWrap}>
          <CalorieRing value={intake.calories} goal={goals.calories} />
        </View>

        <View style={styles.macrosRow}>
          <MacroCol label="PROTEIN" value={intake.protein} goal={goals.protein} />
          <MacroCol label="CARBS" value={intake.carbs} goal={goals.carbs} />
          <MacroCol label="FAT" value={intake.fat} goal={goals.fat} />
        </View>

        <View style={styles.divider} />

        <View style={styles.tilesRow}>
          <ActionTile
            icon="camera-outline"
            label="Scan fridge"
            bg="#F6DDD3"
            onPress={() => navigation.navigate("Scan")}
          />
          <ActionTile
            icon="add"
            label="Log meal"
            bg="#D9EBDA"
            onPress={() => navigation.navigate("Meals")}
          />
          <ActionTile
            icon="flame-outline"
            label="Workout"
            bg="#FBEFC0"
            onPress={() => navigation.navigate("Workout")}
          />
        </View>

        <View style={styles.recipeCard}>
          <Text style={styles.recipeKicker}>RECIPE PICK</Text>
          <View style={styles.recipeBody}>
            <View style={styles.recipeThumb}>
              <Ionicons name="image-outline" size={26} color="#B6AE9A" />
            </View>
            <View style={{ flex: 1, marginLeft: 14 }}>
              <Text style={styles.recipeTitle}>Garlic shrimp & broccoli</Text>
              <Text style={styles.recipeMeta}>22 min · 480 kcal · 38g protein</Text>
              <View style={styles.chipsRow}>
                <View style={[styles.chip, { backgroundColor: "#D9EBDA" }]}>
                  <Text style={[styles.chipText, { color: "#3F7A4A" }]}>in fridge</Text>
                </View>
                <View style={[styles.chip, styles.chipOutline]}>
                  <Text style={[styles.chipText, { color: DARK }]}>high protein</Text>
                </View>
              </View>
            </View>
          </View>
          <TouchableOpacity activeOpacity={0.9} style={styles.cookBtn}>
            <Text style={styles.cookBtnText}>Cook this</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.weekHeader}>
          <Text style={styles.weekTitle}>This week</Text>
          <TouchableOpacity activeOpacity={0.7}>
            <Text style={styles.weekDetails}>Details ›</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.weekRow}>
          {week.map((d, i) => (
            <WeekDot key={i} day={d.day} pct={d.pct} active={d.active} />
          ))}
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
  header: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
  },
  headerTitle: {
    fontSize: 26,
    fontWeight: "800",
    color: DARK,
  },
  headerSub: {
    fontSize: 12,
    color: MUTED,
    marginTop: 2,
  },
  headerIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#ECE6D8",
  },
  ringWrap: {
    alignItems: "center",
    marginTop: 18,
    marginBottom: 18,
  },
  ringCenter: {
    position: "absolute",
    alignItems: "center",
  },
  ringValue: {
    fontSize: 36,
    fontWeight: "800",
    color: DARK,
    letterSpacing: 1,
  },
  ringGoal: {
    fontSize: 13,
    color: MUTED,
    marginTop: 4,
  },
  macrosRow: {
    flexDirection: "row",
    justifyContent: "space-around",
    marginBottom: 18,
  },
  macroCol: {
    alignItems: "center",
    flex: 1,
  },
  macroLabel: {
    fontSize: 11,
    fontWeight: "700",
    color: MUTED,
    letterSpacing: 1.5,
  },
  macroValue: {
    fontSize: 20,
    fontWeight: "800",
    color: DARK,
    marginTop: 4,
  },
  macroGoal: {
    fontSize: 13,
    fontWeight: "600",
    color: MUTED,
  },
  divider: {
    height: 1,
    backgroundColor: "#E6E2D7",
    marginBottom: 18,
  },
  tilesRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 22,
  },
  tile: {
    flex: 1,
    aspectRatio: 1,
    borderRadius: 20,
    padding: 14,
    justifyContent: "space-between",
    marginHorizontal: 4,
  },
  tileLabel: {
    fontSize: 13,
    fontWeight: "700",
    color: DARK,
  },
  recipeCard: {
    backgroundColor: "#fff",
    borderRadius: 22,
    padding: 16,
    borderWidth: 1,
    borderColor: "#ECE6D8",
    marginBottom: 22,
  },
  recipeKicker: {
    fontSize: 11,
    fontWeight: "800",
    color: MUTED,
    letterSpacing: 1.6,
    marginBottom: 12,
  },
  recipeBody: {
    flexDirection: "row",
    alignItems: "center",
  },
  recipeThumb: {
    width: 76,
    height: 76,
    borderRadius: 16,
    backgroundColor: "#F1ECDF",
    alignItems: "center",
    justifyContent: "center",
  },
  recipeTitle: {
    fontSize: 15,
    fontWeight: "800",
    color: DARK,
  },
  recipeMeta: {
    fontSize: 12,
    color: MUTED,
    marginTop: 4,
  },
  chipsRow: {
    flexDirection: "row",
    marginTop: 10,
  },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    marginRight: 8,
  },
  chipOutline: {
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#E0DACA",
  },
  chipText: {
    fontSize: 11,
    fontWeight: "700",
  },
  cookBtn: {
    marginTop: 16,
    backgroundColor: ACCENT,
    borderRadius: 999,
    paddingVertical: 14,
    alignItems: "center",
    shadowColor: ACCENT,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 6,
  },
  cookBtnText: {
    color: "#fff",
    fontSize: 15,
    fontWeight: "800",
    letterSpacing: 0.3,
  },
  weekHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  weekTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: DARK,
  },
  weekDetails: {
    fontSize: 13,
    fontWeight: "700",
    color: ACCENT,
  },
  weekRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  weekItem: {
    alignItems: "center",
    flex: 1,
  },
  weekDay: {
    fontSize: 12,
    fontWeight: "700",
    color: MUTED,
    marginBottom: 6,
  },
  weekBar: {
    width: 32,
    height: 64,
    borderRadius: 14,
    backgroundColor: "#F1ECDF",
    borderWidth: 1,
    borderColor: "#E6E2D7",
    overflow: "hidden",
    justifyContent: "flex-end",
  },
  weekBarFill: {
    width: "100%",
    borderRadius: 12,
  },
});

export default HomeScreen;
