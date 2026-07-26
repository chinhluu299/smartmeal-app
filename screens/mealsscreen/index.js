import React, { useCallback, useMemo } from "react";
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useFocusEffect } from "@react-navigation/native";
import { useDispatch, useSelector } from "react-redux";
import Ionicons from "react-native-vector-icons/Ionicons";
import { Colors } from "../../resources/Colors";
import authApi from "../../api/authApi";
import { findDailyLog, toDateKey, summarizeDay } from "../../utils/nutrition";

const DARK = Colors.primary_3;
const MUTED = "#8C9491";
const BG = "#F4FBFA";

const MEAL_SECTIONS = [
  { key: "breakfast", label: "Bữa sáng", icon: "sunny-outline" },
  { key: "lunch", label: "Bữa trưa", icon: "partly-sunny-outline" },
  { key: "dinner", label: "Bữa tối", icon: "moon-outline" },
];

const MACROS = [
  { key: "protein", label: "Đạm" },
  { key: "carbs", label: "Carb" },
  { key: "fat", label: "Béo" },
];

const kcalOf = (item) => Math.round(item?.nutrients?.ENERC_KCAL || 0);

const MealsScreen = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const dispatch = useDispatch();
  const user = useSelector((state) => state.rootReducer.user);

  // Mở màn tìm thực phẩm, ghim sẵn bữa đang bấm "+".
  const addFoodTo = (mealKey) => navigation.navigate("FoodSearch", { meal: mealKey });

  const dateKey = toDateKey();
  const log = findDailyLog(user?.daily_logs, dateKey);
  const { goals, intake } = useMemo(() => summarizeDay(user), [user]);

  const todayLabel = useMemo(() => {
    const d = new Date();
    return d.toLocaleDateString("vi-VN", {
      weekday: "long",
      day: "numeric",
      month: "long",
    });
  }, []);

  // Lấy daily_logs mới nhất từ backend mỗi khi vào màn.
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

  const isEmpty =
    !log ||
    MEAL_SECTIONS.every((m) => (log[m.key] || []).length === 0);

  return (
    <View style={[styles.container, { paddingTop: insets.top + 8 }]}>
      <ScrollView
        contentContainerStyle={{ paddingBottom: 120, paddingHorizontal: 20 }}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.headerRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>Nhật ký hôm nay</Text>
            <Text style={styles.date}>{todayLabel}</Text>
          </View>
          <TouchableOpacity
            style={styles.addTopBtn}
            onPress={() => addFoodTo(null)}
            activeOpacity={0.8}
          >
            <Ionicons name="add" size={18} color="#fff" />
            <Text style={styles.addTopBtnText}>Thêm món</Text>
          </TouchableOpacity>
        </View>

        {/* Tổng trong ngày */}
        <View style={styles.summaryCard}>
          <View style={styles.summaryTop}>
            <View>
              <Text style={styles.summaryCal}>
                {intake.calories}
                <Text style={styles.summaryCalGoal}> / {goals.calories} kcal</Text>
              </Text>
              <Text style={styles.summaryLabel}>Đã nạp hôm nay</Text>
            </View>
            <Ionicons name="restaurant" size={26} color="rgba(255,255,255,0.85)" />
          </View>
          <View style={styles.summaryMacros}>
            {MACROS.map((m) => (
              <View key={m.key} style={styles.summaryMacroCol}>
                <Text style={styles.summaryMacroValue}>
                  {intake[m.key]}
                  <Text style={styles.summaryMacroGoal}>/{goals[m.key]}g</Text>
                </Text>
                <Text style={styles.summaryMacroLabel}>{m.label}</Text>
              </View>
            ))}
          </View>
          {log?.calories_burned ? (
            <View style={styles.burnedRow}>
              <Ionicons name="flame" size={15} color="#FFD9B0" />
              <Text style={styles.burnedRowText}>
                Vận động: {Math.round(log.calories_burned)} kcal tiêu hao
              </Text>
            </View>
          ) : null}
        </View>

        {isEmpty ? (
          <View style={styles.emptyBox}>
            <Ionicons name="fast-food-outline" size={40} color="#B7C6C4" />
            <Text style={styles.emptyText}>
              Chưa có món nào hôm nay.{"\n"}Quét tủ lạnh, hoặc tìm thực phẩm theo tên
              để thêm vào bữa.
            </Text>
            <TouchableOpacity
              style={styles.emptyBtn}
              onPress={() => addFoodTo(null)}
              activeOpacity={0.85}
            >
              <Ionicons name="search" size={16} color="#fff" />
              <Text style={styles.emptyBtnText}>Tìm thực phẩm</Text>
            </TouchableOpacity>
          </View>
        ) : (
          MEAL_SECTIONS.map((section) => {
            const items = log[section.key] || [];
            const subtotal = items.reduce((s, it) => s + kcalOf(it), 0);
            return (
              <View key={section.key} style={styles.mealBlock}>
                <View style={styles.mealHeader}>
                  <View style={styles.mealHeaderLeft}>
                    <Ionicons name={section.icon} size={16} color={Colors.primary_2} />
                    <Text style={styles.mealTitle}>{section.label}</Text>
                  </View>
                  <View style={styles.mealHeaderRight}>
                    <Text style={styles.mealSubtotal}>{subtotal} kcal</Text>
                    <TouchableOpacity
                      style={styles.mealAddBtn}
                      onPress={() => addFoodTo(section.key)}
                      hitSlop={8}
                    >
                      <Ionicons name="add" size={16} color={Colors.primary_2} />
                    </TouchableOpacity>
                  </View>
                </View>

                {items.length === 0 ? (
                  <Text style={styles.mealEmpty}>Chưa có món</Text>
                ) : (
                  items.map((it, idx) => (
                    <View key={`${section.key}-${idx}`} style={styles.foodRow}>
                      <View style={styles.foodInfo}>
                        <Text style={styles.foodName} numberOfLines={1}>
                          {it.label || it.knownAs || "Món ăn"}
                        </Text>
                        {it.serving_grams != null ? (
                          <Text style={styles.foodGrams}>
                            {Math.round(it.serving_grams)} g
                          </Text>
                        ) : it.servings != null ? (
                          <Text style={styles.foodGrams}>
                            {it.servings} khẩu phần
                          </Text>
                        ) : null}
                      </View>
                      <Text style={styles.foodKcal}>{kcalOf(it)} kcal</Text>
                    </View>
                  ))
                )}
              </View>
            );
          })
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: BG,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  addTopBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 12,
    backgroundColor: Colors.primary_2,
  },
  addTopBtnText: {
    color: "#fff",
    fontSize: 12,
    fontWeight: "800",
  },
  title: {
    fontSize: 24,
    fontWeight: "900",
    color: DARK,
    marginTop: 8,
  },
  date: {
    fontSize: 13,
    color: MUTED,
    marginTop: 2,
    textTransform: "capitalize",
  },
  summaryCard: {
    backgroundColor: Colors.primary_3,
    borderRadius: 20,
    padding: 18,
    marginTop: 18,
  },
  summaryTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  summaryCal: {
    color: "#fff",
    fontSize: 28,
    fontWeight: "900",
  },
  summaryCalGoal: {
    fontSize: 14,
    fontWeight: "700",
    color: "rgba(255,255,255,0.7)",
  },
  summaryLabel: {
    color: "rgba(255,255,255,0.7)",
    fontSize: 12,
    marginTop: 2,
    fontWeight: "600",
  },
  summaryMacros: {
    flexDirection: "row",
    marginTop: 16,
    gap: 10,
  },
  summaryMacroCol: {
    flex: 1,
    backgroundColor: "rgba(255,255,255,0.12)",
    borderRadius: 12,
    paddingVertical: 10,
    alignItems: "center",
  },
  summaryMacroValue: {
    color: "#fff",
    fontSize: 15,
    fontWeight: "800",
  },
  summaryMacroGoal: {
    fontSize: 11,
    fontWeight: "600",
    color: "rgba(255,255,255,0.7)",
  },
  summaryMacroLabel: {
    color: "rgba(255,255,255,0.7)",
    fontSize: 11,
    marginTop: 3,
    fontWeight: "600",
  },
  burnedRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 12,
  },
  burnedRowText: {
    color: "rgba(255,255,255,0.85)",
    fontSize: 12,
    fontWeight: "700",
  },
  emptyBox: {
    alignItems: "center",
    marginTop: 60,
    paddingHorizontal: 30,
  },
  emptyText: {
    marginTop: 14,
    fontSize: 14,
    color: MUTED,
    textAlign: "center",
    lineHeight: 21,
  },
  emptyBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 18,
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 12,
    backgroundColor: Colors.primary_3,
  },
  emptyBtnText: {
    color: "#fff",
    fontSize: 13,
    fontWeight: "800",
  },
  mealBlock: {
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 16,
    marginTop: 14,
    borderWidth: 1,
    borderColor: "#ECE6D8",
  },
  mealHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  mealHeaderLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  mealTitle: {
    fontSize: 15,
    fontWeight: "800",
    color: DARK,
  },
  mealHeaderRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  mealSubtotal: {
    fontSize: 13,
    fontWeight: "800",
    color: Colors.primary_2,
  },
  mealAddBtn: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#E6F4F3",
  },
  mealEmpty: {
    fontSize: 13,
    color: MUTED,
    fontStyle: "italic",
  },
  foodRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: "#F1F0EA",
  },
  foodInfo: {
    flex: 1,
    marginRight: 12,
  },
  foodName: {
    fontSize: 14,
    color: DARK,
    fontWeight: "600",
  },
  foodGrams: {
    fontSize: 12,
    color: MUTED,
    fontWeight: "600",
    marginTop: 2,
  },
  foodKcal: {
    fontSize: 13,
    fontWeight: "700",
    color: MUTED,
  },
});

export default MealsScreen;
