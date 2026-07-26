import React, { useCallback, useMemo, useState } from "react";
import {
  View,
  Text,
  Image,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useFocusEffect } from "@react-navigation/native";
import { useDispatch, useSelector } from "react-redux";
import Toast from "react-native-toast-message";
import Ionicons from "react-native-vector-icons/Ionicons";
import { Colors } from "../../resources/Colors";
import authApi from "../../api/authApi";
import dailyLogApi from "../../api/dailyLogApi";
import { getExerciseImageUrl } from "../../api/exerciseApi";
import { toDateKey, findDailyLog } from "../../utils/nutrition";

const DARK = Colors.primary_3;
const MUTED = "#8C9491";
const BG = "#F4FBFA";

const WEEKDAYS = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];
const WEEKDAYS_FULL = [
  "Thứ Hai", "Thứ Ba", "Thứ Tư", "Thứ Năm", "Thứ Sáu", "Thứ Bảy", "Chủ Nhật",
];

// weekday 0=T2 … 6=CN (khớp backend). getDay(): 0=CN..6=T7.
const todayWeekday = () => (new Date().getDay() + 6) % 7;

const sessionKey = (s) => `${s.weekday}-${s.focus}`;

const WorkoutScheduleScreen = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const dispatch = useDispatch();
  const user = useSelector((state) => state.rootReducer.user);

  const schedule = user?.workout_schedule;
  const sessions = schedule?.sessions || [];

  const todayWd = todayWeekday();
  const [selectedWd, setSelectedWd] = useState(todayWd);
  const [marking, setMarking] = useState(false);

  // Đồng bộ user (trạng thái đã tập) mỗi khi vào màn.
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

  // Ngày (YYYY-MM-DD) của thứ `wd` trong TUẦN HIỆN TẠI (tính từ Thứ Hai).
  const dateKeyForWd = (wd) => {
    const today = new Date();
    const monday = new Date(today);
    monday.setDate(today.getDate() - todayWd);
    const d = new Date(monday);
    d.setDate(monday.getDate() + wd);
    return toDateKey(d);
  };

  const sessionsByWd = useMemo(() => {
    const m = {};
    sessions.forEach((s) => {
      const wd = s.weekday ?? 0;
      (m[wd] = m[wd] || []).push(s);
    });
    return m;
  }, [sessions]);

  const daySessions = sessionsByWd[selectedWd] || [];
  const selectedDateKey = dateKeyForWd(selectedWd);
  const todayKey = toDateKey();
  const isFuture = selectedDateKey > todayKey;
  const selectedLog = findDailyLog(user?.daily_logs, selectedDateKey);
  const doneKeys = new Set((selectedLog?.workouts || []).map((w) => w.key));

  const markDone = async (s) => {
    const key = sessionKey(s);
    if (doneKeys.has(key) || !user?.id) return;
    setMarking(true);
    try {
      const workout = {
        focus: s.focus,
        type: s.type || "resistance",
        calories_burned: s.est_calories || 0,
        minutes: s.minutes || (s.type === "cardio" ? 30 : 45),
        exercises_count: (s.exercises || []).length || null,
        key,
      };
      const res = await dailyLogApi.addWorkout(user.id, selectedDateKey, workout);
      if (res.data?.success && res.data.data) {
        dispatch({ type: "UPDATE_USER", payload: res.data.data });
        Toast.show({
          type: "success",
          text1: `Đã ghi buổi ${s.focus} · +${Math.round(workout.calories_burned)} kcal`,
        });
      } else {
        Toast.show({ type: "error", text1: res.data?.message || "Ghi thất bại" });
      }
    } catch (e) {
      Toast.show({ type: "error", text1: "Ghi buổi tập thất bại, thử lại nhé" });
    } finally {
      setMarking(false);
    }
  };

  // ----- Chưa có lịch -----
  if (!schedule || sessions.length === 0) {
    return (
      <View style={[styles.container, { paddingTop: insets.top + 8 }]}>
        <TopBar navigation={navigation} title="Lịch tập tuần" />
        <View style={styles.center}>
          <Ionicons name="calendar-outline" size={44} color="#B7C6C4" />
          <Text style={styles.centerText}>
            Bạn chưa có lịch tập tuần. Tạo giáo án và lưu vào lịch để bắt đầu.
          </Text>
          <TouchableOpacity
            style={styles.primaryBtn}
            activeOpacity={0.9}
            onPress={() => navigation.navigate("WorkoutPlan")}
          >
            <Text style={styles.primaryBtnText}>Tạo lịch tập</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top + 8 }]}>
      <TopBar
        navigation={navigation}
        title="Lịch tập tuần"
        right={
          <TouchableOpacity
            style={styles.iconBtn}
            activeOpacity={0.7}
            onPress={() => navigation.navigate("WorkoutPlan")}
          >
            <Ionicons name="create-outline" size={20} color={DARK} />
          </TouchableOpacity>
        }
      />

      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 40 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Dải 7 ngày trong tuần */}
        <View style={styles.weekStrip}>
          {WEEKDAYS.map((w, wi) => {
            const has = (sessionsByWd[wi] || []).length > 0;
            const isSel = wi === selectedWd;
            const isToday = wi === todayWd;
            const wdLog = findDailyLog(user?.daily_logs, dateKeyForWd(wi));
            const wdDone =
              has &&
              (sessionsByWd[wi] || []).every((s) =>
                (wdLog?.workouts || []).some((x) => x.key === sessionKey(s))
              );
            return (
              <TouchableOpacity
                key={wi}
                style={[styles.dayCol, isSel && styles.dayColSel]}
                activeOpacity={0.8}
                onPress={() => setSelectedWd(wi)}
              >
                <Text style={[styles.dayLabel, isSel && styles.dayLabelSel]}>{w}</Text>
                <View
                  style={[
                    styles.dayDot,
                    has ? styles.dayDotActive : styles.dayDotRest,
                    wdDone && styles.dayDotDone,
                    isSel && has && !wdDone && styles.dayDotSel,
                  ]}
                >
                  {wdDone ? (
                    <Ionicons name="checkmark" size={13} color="#fff" />
                  ) : has ? (
                    <Ionicons
                      name="barbell"
                      size={12}
                      color={isSel ? "#fff" : Colors.primary_2}
                    />
                  ) : null}
                </View>
                {isToday ? <View style={styles.todayMark} /> : <View style={styles.todaySpacer} />}
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Tiêu đề ngày đang chọn */}
        <View style={styles.dayHeader}>
          <Text style={styles.dayHeaderTitle}>
            {WEEKDAYS_FULL[selectedWd]}
            {selectedWd === todayWd ? " · hôm nay" : ""}
          </Text>
          <Text style={styles.dayHeaderDate}>{selectedDateKey}</Text>
        </View>

        {daySessions.length === 0 ? (
          <View style={styles.restCard}>
            <Ionicons name="bed-outline" size={26} color={Colors.primary_2} />
            <Text style={styles.restText}>Ngày nghỉ — để cơ hồi phục.</Text>
          </View>
        ) : (
          daySessions.map((s, si) => {
            const done = doneKeys.has(sessionKey(s));
            return (
              <View key={si} style={styles.sessionCard}>
                <View style={styles.sessionHead}>
                  <Text style={styles.sessionFocus}>{s.focus}</Text>
                  {s.est_calories ? (
                    <Text style={styles.sessionCal}>~{Math.round(s.est_calories)} kcal</Text>
                  ) : null}
                </View>

                {s.type === "cardio" ? (
                  <Text style={styles.cardioMeta}>
                    Cardio {s.minutes ? `${s.minutes} phút` : ""} — giữ nhịp tim mục tiêu.
                  </Text>
                ) : (s.exercises || []).length > 0 ? (
                  <View style={styles.exList}>
                    {s.exercises.map((ex, i) => (
                      <TouchableOpacity
                        key={ex.id || i}
                        style={styles.exRow}
                        activeOpacity={0.85}
                        onPress={() => navigation.navigate("ExerciseDetail", { data: ex })}
                      >
                        <Image
                          source={{ uri: getExerciseImageUrl(ex.id, 180) }}
                          style={styles.exThumb}
                          resizeMode="contain"
                        />
                        <View style={{ flex: 1 }}>
                          <Text style={styles.exName} numberOfLines={1}>
                            {ex.name}
                          </Text>
                          <Text style={styles.exMeta} numberOfLines={1}>
                            {ex.prescription}
                            {ex.equipment ? ` · ${ex.equipment}` : ""}
                          </Text>
                        </View>
                        <Ionicons name="chevron-forward" size={16} color={Colors.primary_2} />
                      </TouchableOpacity>
                    ))}
                  </View>
                ) : (
                  <Text style={styles.cardioMeta}>
                    {(s.body_parts || []).join(", ")}
                  </Text>
                )}

                {done ? (
                  <View style={styles.doneTag}>
                    <Ionicons name="checkmark-circle" size={18} color="#3F7A4A" />
                    <Text style={styles.doneTagText}>Đã hoàn thành hôm nay</Text>
                  </View>
                ) : (
                  <TouchableOpacity
                    style={[styles.doneBtn, (isFuture || marking) && { opacity: 0.5 }]}
                    activeOpacity={0.9}
                    disabled={isFuture || marking}
                    onPress={() => markDone(s)}
                  >
                    {marking ? (
                      <ActivityIndicator color="#fff" />
                    ) : (
                      <>
                        <Ionicons name="checkmark-done" size={18} color="#fff" />
                        <Text style={styles.doneBtnText}>
                          {isFuture ? "Chưa tới ngày tập" : "Hoàn thành buổi"}
                        </Text>
                      </>
                    )}
                  </TouchableOpacity>
                )}
              </View>
            );
          })
        )}

        {/* Tổng calo tiêu hao đã ghi trong ngày đang chọn */}
        {selectedLog?.calories_burned ? (
          <View style={styles.burnedCard}>
            <Ionicons name="flame" size={18} color={Colors.orange} />
            <Text style={styles.burnedText}>
              Đã tiêu hao {Math.round(selectedLog.calories_burned)} kcal trong ngày này
            </Text>
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
};

const TopBar = ({ navigation, title, right }) => (
  <View style={styles.topBar}>
    <TouchableOpacity
      onPress={() => navigation.goBack()}
      style={styles.iconBtn}
      activeOpacity={0.7}
    >
      <Ionicons name="chevron-back" size={22} color={DARK} />
    </TouchableOpacity>
    <Text style={styles.topTitle}>{title}</Text>
    {right || <View style={{ width: 40 }} />}
  </View>
);

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: BG },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    marginBottom: 8,
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 14,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#E2EEEC",
  },
  topTitle: { fontSize: 17, fontWeight: "800", color: DARK },
  center: { flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 40 },
  centerText: {
    marginTop: 14,
    fontSize: 14,
    color: MUTED,
    textAlign: "center",
    lineHeight: 21,
  },
  primaryBtn: {
    marginTop: 18,
    backgroundColor: Colors.primary_2,
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: 14,
  },
  primaryBtnText: { color: "#fff", fontWeight: "800", fontSize: 15 },
  weekStrip: {
    flexDirection: "row",
    justifyContent: "space-between",
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 10,
    borderWidth: 1,
    borderColor: "#ECE6D8",
    marginTop: 4,
  },
  dayCol: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 6,
    borderRadius: 12,
  },
  dayColSel: { backgroundColor: "#E7F6F5" },
  dayLabel: { fontSize: 12, fontWeight: "700", color: MUTED, marginBottom: 8 },
  dayLabelSel: { color: Colors.primary_2 },
  dayDot: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
  },
  dayDotActive: { backgroundColor: "#E7F6F5", borderWidth: 1.5, borderColor: Colors.primary_2 },
  dayDotSel: { backgroundColor: Colors.primary_2, borderColor: Colors.primary_2 },
  dayDotRest: { backgroundColor: "#F1F0EA" },
  dayDotDone: { backgroundColor: "#3F7A4A", borderWidth: 0 },
  todayMark: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: Colors.orange,
    marginTop: 6,
  },
  todaySpacer: { height: 11 },
  dayHeader: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "space-between",
    marginTop: 20,
    marginBottom: 12,
  },
  dayHeaderTitle: { fontSize: 17, fontWeight: "800", color: DARK, textTransform: "capitalize" },
  dayHeaderDate: { fontSize: 13, color: MUTED, fontWeight: "600" },
  restCard: {
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 24,
    alignItems: "center",
    gap: 10,
    borderWidth: 1,
    borderColor: "#ECE6D8",
  },
  restText: { fontSize: 14, color: MUTED, fontWeight: "600" },
  sessionCard: {
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#ECE6D8",
  },
  sessionHead: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  sessionFocus: { fontSize: 16, fontWeight: "800", color: DARK, flex: 1 },
  sessionCal: { fontSize: 13, fontWeight: "800", color: Colors.orange },
  cardioMeta: { fontSize: 13, color: MUTED, fontWeight: "600", marginBottom: 12, textTransform: "capitalize" },
  exList: { gap: 8, marginBottom: 12 },
  exRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: "#F8FCFB",
    borderWidth: 1,
    borderColor: "#E5F1EF",
    borderRadius: 12,
    padding: 8,
  },
  exThumb: { width: 46, height: 46, borderRadius: 10, backgroundColor: "#fff" },
  exName: { fontSize: 14, fontWeight: "700", color: DARK, textTransform: "capitalize" },
  exMeta: { fontSize: 12, color: MUTED, marginTop: 2, fontWeight: "600", textTransform: "capitalize" },
  doneBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: Colors.primary_2,
    borderRadius: 12,
    paddingVertical: 13,
  },
  doneBtnText: { color: "#fff", fontSize: 15, fontWeight: "800" },
  doneTag: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "#D9EBDA",
    borderRadius: 12,
    paddingVertical: 12,
  },
  doneTagText: { color: "#3F7A4A", fontSize: 14, fontWeight: "800" },
  burnedCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#FFF3E9",
    borderRadius: 12,
    padding: 14,
    marginTop: 6,
  },
  burnedText: { fontSize: 13, color: "#A85B23", fontWeight: "700" },
});

export default WorkoutScheduleScreen;
