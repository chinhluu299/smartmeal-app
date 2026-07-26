import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  Image,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Modal,
  Pressable,
  FlatList,
  StyleSheet,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useDispatch, useSelector } from "react-redux";
import Toast from "react-native-toast-message";
import Ionicons from "react-native-vector-icons/Ionicons";
import { Colors } from "../../resources/Colors";
import workoutApi from "../../api/workoutApi";
import exerciseApi, { getExerciseImageUrl } from "../../api/exerciseApi";
import { toDateKey } from "../../utils/nutrition";

const DARK = Colors.primary_3;
const MUTED = "#8C9491";
const BG = "#F4FBFA";

// Thứ trong tuần (0=T2 … 6=CN) — khớp quy ước weekday của backend.
const WEEKDAYS = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];
const WEEKDAY_SPREAD = {
  1: [0], 2: [0, 3], 3: [0, 2, 4], 4: [0, 1, 3, 4],
  5: [0, 1, 2, 4, 5], 6: [0, 1, 2, 3, 4, 5], 7: [0, 1, 2, 3, 4, 5, 6],
};
const defaultSpread = (n) =>
  WEEKDAY_SPREAD[Math.max(1, Math.min(7, n))] || [0, 2, 4];

const BODY_PART_VI = {
  chest: "Ngực",
  back: "Lưng",
  shoulders: "Vai",
  "upper arms": "Tay trên",
  "lower arms": "Cẳng tay",
  "upper legs": "Đùi",
  "lower legs": "Bắp chân",
  waist: "Bụng / eo",
  cardio: "Cardio",
};

const BMI_VI = {
  underweight: "Thiếu cân",
  normal: "Bình thường",
  overweight: "Thừa cân",
  obese: "Béo phì",
  unknown: "—",
};

// Bỏ tiền tố [Txx] cho dễ đọc trong app (tag vẫn còn trong theory/ để tra cứu).
const stripTag = (s) => s.replace(/^\[T\d+\]\s*/, "");

const WorkoutPlanScreen = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const user = useSelector((state) => state.rootReducer.user);

  const dispatch = useDispatch();

  const [plan, setPlan] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Thứ trong tuần được gán cho từng buổi (song song với plan.sessions).
  const [weekdays, setWeekdays] = useState([]);
  const [savingSchedule, setSavingSchedule] = useState(false);

  const setWeekday = (sessionIdx, wd) =>
    setWeekdays((prev) => prev.map((w, i) => (i === sessionIdx ? wd : w)));

  const handleSaveSchedule = async () => {
    if (!user?.id || !plan) return;
    setSavingSchedule(true);
    try {
      const sessions = plan.sessions.map((s, i) => ({ ...s, weekday: weekdays[i] ?? 0 }));
      const schedule = {
        goal: plan.profile?.goal || goal,
        split: plan.split,
        days_per_week: plan.days_per_week,
        created_at: toDateKey(),
        sessions,
      };
      const res = await workoutApi.saveSchedule(user.id, schedule);
      if (res.data?.success && res.data.data) {
        dispatch({ type: "UPDATE_USER", payload: res.data.data });
        Toast.show({ type: "success", text1: "Đã lưu lịch tập tuần" });
        navigation.navigate("WorkoutSchedule");
      } else {
        Toast.show({ type: "error", text1: res.data?.message || "Lưu lịch thất bại" });
      }
    } catch (e) {
      Toast.show({ type: "error", text1: "Lưu lịch thất bại, thử lại nhé" });
    } finally {
      setSavingSchedule(false);
    }
  };

  // Đổi bài: slot đang đổi + danh sách bài cùng nhóm cơ để chọn.
  const [swapTarget, setSwapTarget] = useState(null); // {sessionIdx, exerciseIdx, bodyPart}
  const [swapList, setSwapList] = useState([]);
  const [swapLoading, setSwapLoading] = useState(false);

  // Mở bảng chọn bài thay thế cho 1 slot, tải bài cùng bodyPart.
  const openSwap = (sessionIdx, exerciseIdx, ex) => {
    const bodyPart = ex.bodyPart || "";
    setSwapTarget({ sessionIdx, exerciseIdx, bodyPart });
    setSwapList([]);
    setSwapLoading(true);
    exerciseApi
      .getExercisesByBodyPart(bodyPart.toLowerCase())
      .then((res) => {
        const items = res.data?.success ? res.data.data : res.data;
        setSwapList(Array.isArray(items) ? items : []);
      })
      .catch(() => setSwapList([]))
      .finally(() => setSwapLoading(false));
  };

  const closeSwap = () => setSwapTarget(null);

  // Thay bài ở slot đang chọn bằng `newEx`, giữ nguyên liều lượng (set×rep).
  const applySwap = (newEx) => {
    setPlan((prev) => {
      if (!prev || !swapTarget) return prev;
      const sessions = prev.sessions.map((s, si) => {
        if (si !== swapTarget.sessionIdx) return s;
        const exercises = s.exercises.map((e, ei) =>
          ei !== swapTarget.exerciseIdx
            ? e
            : { ...newEx, sets: e.sets, rep_range: e.rep_range, prescription: e.prescription }
        );
        return { ...s, exercises };
      });
      return { ...prev, sessions };
    });
    closeSwap();
  };

  // Id các bài đã có trong buổi đang đổi (để chặn chọn trùng).
  const usedIdsInSession =
    swapTarget && plan
      ? new Set((plan.sessions[swapTarget.sessionIdx]?.exercises || []).map((e) => e.id))
      : new Set();

  const height = user?.height;
  const weight = user?.current_weight || user?.weight;
  const goal = user?.goal || "Maintain";
  const activity = user?.activity || "Not Sure";
  const overweight = user?.overweight === "Yes" || user?.overweight === true;
  const age = user?.age ? parseInt(user.age) : undefined;

  useEffect(() => {
    if (!height || !weight) {
      setLoading(false);
      setError("missing");
      return;
    }
    let active = true;
    setLoading(true);
    workoutApi
      .recommend({
        height: parseFloat(height),
        weight: parseFloat(weight),
        activity_level: activity,
        goal,
        overweight,
        age,
      })
      .then((res) => {
        if (active && res.data?.success) {
          const data = res.data.data;
          setPlan(data);
          // Gán buổi vào các thứ giãn cách (mặc định, người dùng chỉnh được).
          setWeekdays(defaultSpread((data.sessions || []).length));
        } else if (active) setError("failed");
      })
      .catch(() => active && setError("failed"))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [height, weight, goal, activity, overweight, age]);

  const ri = plan?.resistance_intensity;
  const ci = plan?.cardio_intensity;

  return (
    <View style={[styles.container, { paddingTop: insets.top + 8 }]}>
      <View style={styles.topBar}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.iconBtn}
          activeOpacity={0.7}
        >
          <Ionicons name="chevron-back" size={22} color={DARK} />
        </TouchableOpacity>
        <Text style={styles.topTitle}>Giáo án gợi ý</Text>
        <View style={{ width: 40 }} />
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={Colors.primary_2} />
        </View>
      ) : error === "missing" ? (
        <View style={styles.center}>
          <Ionicons name="body-outline" size={40} color="#B7C6C4" />
          <Text style={styles.centerText}>
            Cần chỉ số cơ thể (chiều cao, cân nặng, mục tiêu). Hãy hoàn tất khảo
            sát trước nhé.
          </Text>
          <TouchableOpacity
            style={styles.primaryBtn}
            onPress={() => navigation.navigate("Survey")}
            activeOpacity={0.9}
          >
            <Text style={styles.primaryBtnText}>Làm khảo sát</Text>
          </TouchableOpacity>
        </View>
      ) : error ? (
        <View style={styles.center}>
          <Text style={styles.centerText}>Không tạo được giáo án, thử lại nhé.</Text>
        </View>
      ) : plan ? (
        <ScrollView
          contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 40 }}
          showsVerticalScrollIndicator={false}
        >
          {/* Hồ sơ + BMI */}
          <View style={styles.profileCard}>
            <View style={{ flex: 1 }}>
              <Text style={styles.profileGoal}>{plan.profile.goal}</Text>
              <Text style={styles.profileSub}>
                Trình độ:{" "}
                {plan.profile.experience === "beginner" ? "Người mới" : "Trung cấp"}
              </Text>
            </View>
            <View style={styles.bmiBadge}>
              <Text style={styles.bmiValue}>{plan.profile.bmi ?? "—"}</Text>
              <Text style={styles.bmiCat}>
                {BMI_VI[plan.profile.bmi_category] || plan.profile.bmi_category}
              </Text>
            </View>
          </View>

          {/* Tổng quan tuần */}
          <View style={styles.overviewRow}>
            <Overview icon="calendar-outline" value={`${plan.days_per_week}`} label="buổi/tuần" />
            <Overview icon="grid-outline" value={plan.split} label="cấu trúc" small />
            <Overview
              icon="heart-outline"
              value={`${plan.weekly_cardio_minutes}'`}
              label="cardio/tuần"
            />
          </View>
          {plan.low_impact && (
            <View style={styles.lowImpactTag}>
              <Ionicons name="shield-checkmark-outline" size={14} color="#3F7A4A" />
              <Text style={styles.lowImpactText}>
                Ưu tiên bài tác động thấp (bảo vệ khớp)
              </Text>
            </View>
          )}

          {/* Cường độ kháng lực */}
          <Text style={styles.sectionTitle}>Cường độ tập tạ</Text>
          <View style={styles.metricCard}>
            <Metric label="Số rep" value={`${ri.rep_range[0]}–${ri.rep_range[1]}`} />
            <Metric label="% 1RM" value={`${ri.pct_1rm[0]}–${ri.pct_1rm[1]}%`} />
            <Metric label="Set/bài" value={`${ri.sets[0]}–${ri.sets[1]}`} />
            <Metric label="RPE" value={`${ri.rpe[0]}–${ri.rpe[1]}`} />
          </View>

          {/* Cường độ cardio */}
          <Text style={styles.sectionTitle}>Cường độ cardio</Text>
          <View style={styles.metricCard}>
            <Metric label="% HRR" value={`${ci.hrr_pct[0]}–${ci.hrr_pct[1]}%`} />
            {ci.target_bpm ? (
              <Metric label="Nhịp tim" value={`${ci.target_bpm[0]}–${ci.target_bpm[1]} bpm`} />
            ) : (
              <Metric label="Nhịp tim" value="thêm tuổi" />
            )}
          </View>

          {/* Các buổi */}
          <Text style={styles.sectionTitle}>Lịch tuần</Text>
          <Text style={styles.scheduleHint}>
            Gán mỗi buổi vào thứ trong tuần rồi lưu — app sẽ nhắc bạn tập theo lịch.
          </Text>
          {plan.sessions.map((s, idx) => (
            <View key={idx} style={styles.sessionCard}>
              <View style={styles.sessionHead}>
                <View style={styles.sessionDay}>
                  <Text style={styles.sessionDayText}>{idx + 1}</Text>
                </View>
                <Text style={styles.sessionFocus}>{s.focus}</Text>
                {s.minutes ? (
                  <Text style={styles.sessionMin}>{s.minutes}'</Text>
                ) : null}
              </View>

              {/* Bài tập cụ thể của buổi (buổi kháng lực). */}
              {s.exercises && s.exercises.length > 0 && (
                <View style={styles.exList}>
                  {s.exercises.map((ex, i) => (
                    <View key={ex.id || i} style={styles.exRow}>
                      <TouchableOpacity
                        style={styles.exMain}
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
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={styles.swapBtn}
                        activeOpacity={0.7}
                        onPress={() => openSwap(idx, i, ex)}
                      >
                        <Ionicons name="swap-horizontal" size={17} color={Colors.primary_2} />
                        <Text style={styles.swapBtnText}>Đổi</Text>
                      </TouchableOpacity>
                    </View>
                  ))}
                </View>
              )}

              {/* Nhóm cơ — bấm để xem thêm bài; cũng là fallback nếu chưa có DB bài tập. */}
              <View style={styles.chipsWrap}>
                {s.body_parts.map((bp) => (
                  <TouchableOpacity
                    key={bp}
                    style={styles.bpChip}
                    activeOpacity={0.8}
                    onPress={() =>
                      bp !== "cardio" &&
                      navigation.navigate("ExerciseList", { title: bp })
                    }
                    disabled={bp === "cardio"}
                  >
                    <Text style={styles.bpChipText}>{BODY_PART_VI[bp] || bp}</Text>
                    {bp !== "cardio" && (
                      <Ionicons name="chevron-forward" size={12} color={Colors.primary_2} />
                    )}
                  </TouchableOpacity>
                ))}
              </View>

              {/* Gán buổi vào thứ trong tuần */}
              <View style={styles.weekdayRow}>
                {WEEKDAYS.map((w, wi) => {
                  const active = weekdays[idx] === wi;
                  return (
                    <TouchableOpacity
                      key={wi}
                      style={[styles.wdChip, active && styles.wdChipActive]}
                      activeOpacity={0.8}
                      onPress={() => setWeekday(idx, wi)}
                    >
                      <Text style={[styles.wdChipText, active && styles.wdChipTextActive]}>
                        {w}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          ))}

          <TouchableOpacity
            style={[styles.saveScheduleBtn, savingSchedule && { opacity: 0.6 }]}
            activeOpacity={0.9}
            onPress={handleSaveSchedule}
            disabled={savingSchedule}
          >
            {savingSchedule ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <>
                <Ionicons name="calendar" size={18} color="#fff" />
                <Text style={styles.saveScheduleText}>Lưu vào lịch tuần</Text>
              </>
            )}
          </TouchableOpacity>

          {/* Calo tiêu hao ước tính */}
          <Text style={styles.sectionTitle}>Calo tiêu hao ước tính</Text>
          <View style={styles.metricCard}>
            <Metric
              label="45' tạ"
              value={`${plan.estimated_calories_burned.resistance_45min} kcal`}
            />
            <Metric
              label="30' cardio"
              value={`${plan.estimated_calories_burned.cardio_30min} kcal`}
            />
          </View>

          {/* Vì sao (cơ sở) */}
          <Text style={styles.sectionTitle}>Vì sao có giáo án này</Text>
          <View style={styles.whyCard}>
            {plan.rationale.map((r, i) => (
              <View key={i} style={styles.whyRow}>
                <Ionicons name="checkmark-circle" size={15} color={Colors.primary_2} />
                <Text style={styles.whyText}>{stripTag(r)}</Text>
              </View>
            ))}
            <Text style={styles.progression}>{stripTag(plan.progression)}</Text>
          </View>

          <Text style={styles.disclaimer}>{plan.disclaimer}</Text>
        </ScrollView>
      ) : null}

      {/* Bottom-sheet: chọn bài thay thế cùng nhóm cơ */}
      <Modal
        transparent
        visible={!!swapTarget}
        animationType="slide"
        onRequestClose={closeSwap}
      >
        <Pressable style={styles.sheetBackdrop} onPress={closeSwap}>
          <Pressable style={styles.sheet} onPress={() => {}}>
            <View style={styles.sheetHandle} />
            <Text style={styles.sheetTitle}>
              Đổi bài · {BODY_PART_VI[swapTarget?.bodyPart] || swapTarget?.bodyPart}
            </Text>
            <Text style={styles.sheetHint}>
              Chọn bài khác cho vị trí này (giữ nguyên set × rep).
            </Text>
            {swapLoading ? (
              <ActivityIndicator
                size="large"
                color={Colors.primary_2}
                style={{ marginTop: 30 }}
              />
            ) : swapList.length === 0 ? (
              <Text style={styles.sheetEmpty}>
                Không tải được danh sách bài cho nhóm cơ này.
              </Text>
            ) : (
              <FlatList
                data={swapList}
                keyExtractor={(item) => String(item.id)}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{ paddingBottom: insets.bottom + 20 }}
                renderItem={({ item }) => {
                  const used = usedIdsInSession.has(item.id);
                  return (
                    <TouchableOpacity
                      style={[styles.swapRow, used && styles.swapRowUsed]}
                      activeOpacity={used ? 1 : 0.85}
                      disabled={used}
                      onPress={() => applySwap(item)}
                    >
                      <Image
                        source={{ uri: getExerciseImageUrl(item.id, 180) }}
                        style={styles.exThumb}
                        resizeMode="contain"
                      />
                      <View style={{ flex: 1 }}>
                        <Text style={styles.exName} numberOfLines={1}>
                          {item.name}
                        </Text>
                        <Text style={styles.exMeta} numberOfLines={1}>
                          {item.target || item.bodyPart}
                          {item.equipment ? ` · ${item.equipment}` : ""}
                        </Text>
                      </View>
                      {used ? (
                        <Text style={styles.usedTag}>đã có</Text>
                      ) : (
                        <Ionicons name="add-circle" size={22} color={Colors.primary_2} />
                      )}
                    </TouchableOpacity>
                  );
                }}
              />
            )}
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
};

const Overview = ({ icon, value, label, small }) => (
  <View style={styles.overviewTile}>
    <Ionicons name={icon} size={18} color={Colors.primary_2} />
    <Text style={[styles.overviewValue, small && { fontSize: 13 }]} numberOfLines={1}>
      {value}
    </Text>
    <Text style={styles.overviewLabel}>{label}</Text>
  </View>
);

const Metric = ({ label, value }) => (
  <View style={styles.metricCol}>
    <Text style={styles.metricValue}>{value}</Text>
    <Text style={styles.metricLabel}>{label}</Text>
  </View>
);

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: BG },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    marginBottom: 6,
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
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 40,
  },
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
  profileCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.primary_3,
    borderRadius: 18,
    padding: 18,
    marginTop: 6,
  },
  profileGoal: { color: "#fff", fontSize: 20, fontWeight: "900" },
  profileSub: { color: "rgba(255,255,255,0.75)", fontSize: 13, marginTop: 4, fontWeight: "600" },
  bmiBadge: {
    backgroundColor: "rgba(255,255,255,0.14)",
    borderRadius: 14,
    paddingVertical: 8,
    paddingHorizontal: 14,
    alignItems: "center",
  },
  bmiValue: { color: "#fff", fontSize: 20, fontWeight: "900" },
  bmiCat: { color: "rgba(255,255,255,0.75)", fontSize: 11, fontWeight: "700", marginTop: 2 },
  overviewRow: { flexDirection: "row", gap: 10, marginTop: 14 },
  overviewTile: {
    flex: 1,
    backgroundColor: "#fff",
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#ECE6D8",
  },
  overviewValue: { fontSize: 16, fontWeight: "900", color: DARK, marginTop: 6 },
  overviewLabel: { fontSize: 11, color: MUTED, marginTop: 2, fontWeight: "600" },
  lowImpactTag: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#D9EBDA",
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: 12,
    marginTop: 10,
    alignSelf: "flex-start",
  },
  lowImpactText: { color: "#3F7A4A", fontSize: 12, fontWeight: "700" },
  sectionTitle: {
    fontSize: 15,
    fontWeight: "800",
    color: DARK,
    marginTop: 22,
    marginBottom: 10,
  },
  metricCard: {
    flexDirection: "row",
    backgroundColor: "#fff",
    borderRadius: 14,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: "#ECE6D8",
  },
  metricCol: { flex: 1, alignItems: "center" },
  metricValue: { fontSize: 15, fontWeight: "900", color: Colors.primary_2 },
  metricLabel: { fontSize: 11, color: MUTED, marginTop: 3, fontWeight: "600" },
  sessionCard: {
    backgroundColor: "#fff",
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "#ECE6D8",
  },
  sessionHead: { flexDirection: "row", alignItems: "center", marginBottom: 10 },
  sessionDay: {
    width: 24,
    height: 24,
    borderRadius: 8,
    backgroundColor: "#E7F6F5",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
  },
  sessionDayText: { fontSize: 12, fontWeight: "800", color: Colors.primary_2 },
  sessionFocus: { flex: 1, fontSize: 15, fontWeight: "800", color: DARK },
  sessionMin: { fontSize: 13, fontWeight: "800", color: MUTED },
  exList: { marginBottom: 10, gap: 8 },
  exRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F8FCFB",
    borderWidth: 1,
    borderColor: "#E5F1EF",
    borderRadius: 12,
    padding: 8,
  },
  exMain: { flex: 1, flexDirection: "row", alignItems: "center", gap: 12 },
  exThumb: {
    width: 46,
    height: 46,
    borderRadius: 10,
    backgroundColor: "#fff",
  },
  exName: { fontSize: 14, fontWeight: "700", color: DARK, textTransform: "capitalize" },
  exMeta: { fontSize: 12, color: MUTED, marginTop: 2, fontWeight: "600", textTransform: "capitalize" },
  swapBtn: {
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 10,
    paddingVertical: 4,
    marginLeft: 6,
  },
  swapBtnText: { fontSize: 10, fontWeight: "700", color: Colors.primary_2, marginTop: 2 },
  sheetBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.4)",
    justifyContent: "flex-end",
  },
  sheet: {
    backgroundColor: BG,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    paddingHorizontal: 20,
    paddingTop: 10,
    maxHeight: "80%",
  },
  sheetHandle: {
    alignSelf: "center",
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: "#CBD8D6",
    marginBottom: 14,
  },
  sheetTitle: { fontSize: 17, fontWeight: "800", color: DARK, textTransform: "capitalize" },
  sheetHint: { fontSize: 12.5, color: MUTED, marginTop: 4, marginBottom: 14 },
  sheetEmpty: { fontSize: 13, color: MUTED, textAlign: "center", marginTop: 30 },
  swapRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#ECE6D8",
    borderRadius: 12,
    padding: 10,
    marginBottom: 8,
  },
  swapRowUsed: { opacity: 0.45 },
  usedTag: { fontSize: 11, fontWeight: "700", color: MUTED },
  scheduleHint: { fontSize: 12.5, color: MUTED, marginTop: -4, marginBottom: 10, lineHeight: 18 },
  weekdayRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 12,
    borderTopWidth: 1,
    borderTopColor: "#F1F0EA",
    paddingTop: 12,
  },
  wdChip: {
    width: 34,
    height: 34,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: "#ECE6D8",
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
  },
  wdChipActive: { borderColor: Colors.primary_2, backgroundColor: Colors.primary_2 },
  wdChipText: { fontSize: 12, fontWeight: "700", color: MUTED },
  wdChipTextActive: { color: "#fff" },
  saveScheduleBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: Colors.primary_2,
    borderRadius: 14,
    paddingVertical: 15,
    marginTop: 16,
  },
  saveScheduleText: { color: "#fff", fontSize: 15, fontWeight: "800" },
  chipsWrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  bpChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    backgroundColor: "#F1FAF9",
    borderWidth: 1,
    borderColor: "#D5EDEB",
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  bpChipText: { fontSize: 12, fontWeight: "700", color: DARK },
  whyCard: {
    backgroundColor: "#fff",
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: "#ECE6D8",
  },
  whyRow: { flexDirection: "row", gap: 8, marginBottom: 10 },
  whyText: { flex: 1, fontSize: 13, color: DARK, lineHeight: 19 },
  progression: {
    fontSize: 12.5,
    color: MUTED,
    lineHeight: 19,
    marginTop: 4,
    fontStyle: "italic",
  },
  disclaimer: {
    fontSize: 11.5,
    color: MUTED,
    lineHeight: 17,
    marginTop: 16,
    textAlign: "center",
  },
});

export default WorkoutPlanScreen;
