import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useFocusEffect } from "@react-navigation/native";
import { useDispatch, useSelector } from "react-redux";
import Ionicons from "react-native-vector-icons/Ionicons";
import Toast from "react-native-toast-message";
import { Colors, Theme } from "../../resources/Colors";
import authApi from "../../api/authApi";
import dailyLogApi from "../../api/dailyLogApi";
import {
  findDailyLog,
  toDateKey,
  summarizeDay,
  parseDateKey,
  shiftDateKey,
  formatDayLabel,
} from "../../utils/nutrition";

const DARK = Theme.text;
const MUTED = Theme.muted;
const BG = Theme.bg;

// Dải ngày để xem lại lịch sử: tối thiểu 30 ngày gần nhất, và luôn kéo dài đủ
// xa để chạm tới log cũ nhất của user.
const MIN_STRIP_DAYS = 30;
// Bề rộng 1 ô ngày + khoảng cách, dùng để tự cuộn ngày đang chọn vào giữa.
const DAY_CELL_WIDTH = 52;
const DAY_CELL_GAP = 8;

const WEEKDAY_SHORT = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];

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

const MealsScreen = ({ navigation, route }) => {
  const insets = useSafeAreaInsets();
  const dispatch = useDispatch();
  const user = useSelector((state) => state.rootReducer.user);

  const todayKey = toDateKey();
  // Ngày đang xem. Giữ nguyên khi rời màn rồi quay lại (vd sau khi thêm món cho
  // một ngày cũ) để không nhảy về hôm nay và giấu mất món vừa ghi.
  const [dateKey, setDateKey] = useState(todayKey);
  const isToday = dateKey === todayKey;

  // Mở sẵn một ngày khi được điều hướng từ biểu đồ tuần ở trang chủ. Xoá param
  // ngay sau khi áp dụng, nếu không những lần bấm tab Meals sau đó sẽ bị kéo
  // ngược về ngày cũ còn sót lại trong params.
  const navDate = route?.params?.date;
  useEffect(() => {
    if (!navDate) return;
    setDateKey(navDate);
    navigation.setParams({ date: undefined });
  }, [navDate, navigation]);

  // Mở màn tìm thực phẩm, ghim sẵn bữa đang bấm "+" và ngày đang xem.
  const addFoodTo = (mealKey) =>
    navigation.navigate("FoodSearch", { meal: mealKey, date: dateKey });

  const log = findDailyLog(user?.daily_logs, dateKey);
  const { goals, intake } = useMemo(() => summarizeDay(user, dateKey), [user, dateKey]);

  const dayLabel = useMemo(() => formatDayLabel(dateKey), [dateKey]);

  // Danh sách ngày của dải lịch sử (cũ -> mới, kết thúc ở hôm nay).
  const stripDays = useMemo(() => {
    const oldest = (user?.daily_logs || [])
      .map((l) => l?.date)
      .filter(Boolean)
      .sort()[0];
    let start = shiftDateKey(todayKey, -(MIN_STRIP_DAYS - 1));
    if (oldest && oldest < start) start = oldest;
    // Luôn kéo dài tới ngày đang chọn, kể cả khi người dùng bấm mũi tên lùi ra
    // ngoài phạm vi mặc định - nếu không ngày đang xem sẽ biến mất khỏi dải.
    if (dateKey < start) start = dateKey;

    const days = [];
    for (let key = start; key <= todayKey; key = shiftDateKey(key, 1)) {
      days.push(key);
    }
    return days;
  }, [user?.daily_logs, todayKey, dateKey]);

  // Ngày nào đã ghi món -> hiện chấm trên dải lịch sử.
  const daysWithFood = useMemo(() => {
    const set = new Set();
    (user?.daily_logs || []).forEach((l) => {
      const hasFood = MEAL_SECTIONS.some((m) => (l?.[m.key] || []).length > 0);
      if (hasFood && l?.date) set.add(l.date);
    });
    return set;
  }, [user?.daily_logs]);

  // Cuộn ngày đang chọn vào giữa dải. Phụ thuộc vào *chỉ số* (một con số) chứ
  // không phải mảng stripDays - mảng được tạo lại mỗi lần refetch user, sẽ làm
  // dải tự cuộn lại và phá thao tác cuộn tay của người dùng.
  const stripRef = useRef(null);
  const stripIndex = useMemo(() => stripDays.indexOf(dateKey), [stripDays, dateKey]);
  useEffect(() => {
    if (stripIndex < 0) return;
    const x = Math.max(
      0,
      stripIndex * (DAY_CELL_WIDTH + DAY_CELL_GAP) - DAY_CELL_WIDTH * 2
    );
    // Chờ dải render xong rồi mới cuộn (lần đầu vào màn).
    const timer = setTimeout(() => stripRef.current?.scrollTo({ x, animated: true }), 60);
    return () => clearTimeout(timer);
  }, [stripIndex]);

  const goPrevDay = () => setDateKey((k) => shiftDateKey(k, -1));
  // Không cho xem/ghi ngày tương lai.
  const goNextDay = () => setDateKey((k) => (k < todayKey ? shiftDateKey(k, 1) : k));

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

  // Món đang chờ server xoá xong -> khoá nút để không bấm hai lần (lần thứ hai
  // sẽ mang chỉ số đã cũ và xoá nhầm món khác).
  const [removing, setRemoving] = useState(null);

  const removeFood = async (mealKey, index, item) => {
    if (!user?.id) return;
    setRemoving(`${mealKey}-${index}`);
    try {
      const res = await dailyLogApi.removeFood(user.id, dateKey, {
        meal: mealKey,
        index,
        label: item.label || "",
      });
      if (res.data?.success && res.data.data) {
        dispatch({ type: "UPDATE_USER", payload: res.data.data });
        Toast.show({ type: "success", text1: "Đã xoá món khỏi nhật ký" });
      } else {
        Toast.show({
          type: "error",
          text1: res.data?.message || "Không xoá được món này",
        });
      }
    } catch (e) {
      Toast.show({ type: "error", text1: "Xoá thất bại, thử lại nhé" });
    } finally {
      setRemoving(null);
    }
  };

  // Xoá là thao tác không hoàn tác được (không lưu lại món vừa xoá) nên hỏi lại.
  const confirmRemove = (mealKey, index, item) => {
    const name = item.label || item.knownAs || "món này";
    Alert.alert("Xoá món", `Xoá "${name}" khỏi nhật ký?`, [
      { text: "Huỷ", style: "cancel" },
      {
        text: "Xoá",
        style: "destructive",
        onPress: () => removeFood(mealKey, index, item),
      },
    ]);
  };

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
            <Text style={styles.title}>
              {isToday ? "Nhật ký hôm nay" : "Nhật ký"}
            </Text>
            <Text style={styles.date}>{dayLabel}</Text>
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

        {/* Dải ngày để xem lại lịch sử */}
        <View style={styles.stripRow}>
          <TouchableOpacity style={styles.navBtn} onPress={goPrevDay} hitSlop={6}>
            <Ionicons name="chevron-back" size={18} color={Colors.primary_2} />
          </TouchableOpacity>

          <ScrollView
            ref={stripRef}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.strip}
          >
            {stripDays.map((key) => {
              const d = parseDateKey(key);
              const selected = key === dateKey;
              return (
                <TouchableOpacity
                  key={key}
                  style={[styles.dayCell, selected && styles.dayCellSel]}
                  onPress={() => setDateKey(key)}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.dayName, selected && styles.dayTextSel]}>
                    {WEEKDAY_SHORT[d.getDay()]}
                  </Text>
                  <Text style={[styles.dayNum, selected && styles.dayTextSel]}>
                    {d.getDate()}
                  </Text>
                  <View
                    style={[
                      styles.dayDot,
                      daysWithFood.has(key) && styles.dayDotFilled,
                      selected && daysWithFood.has(key) && styles.dayDotOnSel,
                      key === todayKey && !daysWithFood.has(key) && styles.dayDotToday,
                    ]}
                  />
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          <TouchableOpacity
            style={[styles.navBtn, isToday && styles.navBtnDisabled]}
            onPress={goNextDay}
            disabled={isToday}
            hitSlop={6}
          >
            <Ionicons
              name="chevron-forward"
              size={18}
              color={isToday ? Theme.disabled : Colors.primary_2}
            />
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
              <Text style={styles.summaryLabel}>
                {isToday ? "Đã nạp hôm nay" : "Đã nạp trong ngày"}
              </Text>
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
              {isToday
                ? "Chưa có món nào hôm nay.\nQuét tủ lạnh, hoặc tìm thực phẩm theo tên để thêm vào bữa."
                : `Ngày này chưa ghi món nào.\nVẫn có thể bổ sung nếu bạn quên ghi hôm đó.`}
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
                  items.map((it, idx) => {
                    const rowKey = `${section.key}-${idx}`;
                    const isRemoving = removing === rowKey;
                    return (
                      <View
                        key={rowKey}
                        style={[styles.foodRow, isRemoving && styles.foodRowBusy]}
                      >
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
                        <TouchableOpacity
                          style={styles.foodDeleteBtn}
                          onPress={() => confirmRemove(section.key, idx, it)}
                          disabled={removing !== null}
                          hitSlop={8}
                        >
                          {isRemoving ? (
                            <ActivityIndicator size="small" color={MUTED} />
                          ) : (
                            <Ionicons
                              name="trash-outline"
                              size={17}
                              color={removing ? Theme.disabled : Theme.danger}
                            />
                          )}
                        </TouchableOpacity>
                      </View>
                    );
                  })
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
  stripRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 16,
  },
  navBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: Theme.border,
  },
  navBtnDisabled: {
    opacity: 0.5,
  },
  strip: {
    gap: DAY_CELL_GAP,
    paddingHorizontal: 4,
    paddingVertical: 2,
  },
  dayCell: {
    width: DAY_CELL_WIDTH,
    paddingVertical: 8,
    borderRadius: 14,
    alignItems: "center",
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: Theme.border,
  },
  dayCellSel: {
    backgroundColor: Colors.primary_3,
    borderColor: Colors.primary_3,
  },
  dayName: {
    fontSize: 11,
    fontWeight: "700",
    color: MUTED,
  },
  dayNum: {
    fontSize: 16,
    fontWeight: "900",
    color: DARK,
    marginTop: 2,
  },
  dayTextSel: {
    color: "#fff",
  },
  dayDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    marginTop: 5,
    backgroundColor: "transparent",
  },
  dayDotFilled: {
    backgroundColor: Colors.primary_2,
  },
  dayDotOnSel: {
    backgroundColor: "#8FE3DD",
  },
  dayDotToday: {
    backgroundColor: Colors.orange,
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
    borderColor: Theme.border,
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
  foodRowBusy: {
    opacity: 0.5,
  },
  foodDeleteBtn: {
    width: 30,
    height: 30,
    marginLeft: 4,
    alignItems: "center",
    justifyContent: "center",
  },
});

export default MealsScreen;
