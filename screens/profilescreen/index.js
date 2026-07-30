import React, { useMemo } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useDispatch, useSelector } from "react-redux";
import { useNavigation } from "@react-navigation/native";
import Ionicons from "react-native-vector-icons/Ionicons";
import { Colors, Theme } from "../../resources/Colors";
import { computeBmi, hasFoodLogged } from "../../utils/nutrition";

// Mục tiêu hiển thị trên hồ sơ, cùng bộ màu macro dùng xuyên suốt app.
const GOAL_ROWS = [
  { key: "caloric_intake_goal", label: "Calo", unit: "kcal", color: Colors.orange },
  { key: "daily_protein_goal", label: "Đạm", unit: "g", color: Colors.primary_2 },
  { key: "daily_carb_goal", label: "Carb", unit: "g", color: Colors.dark },
  { key: "daily_fat_goal", label: "Béo", unit: "g", color: Colors.brown },
];

// Giá trị `goal` lưu trong DB là tiếng Anh (từ survey) -> hiển thị tiếng Việt.
const GOAL_LABELS = {
  "Lose Fat": "Giảm mỡ",
  "Gain Muscle": "Tăng cơ",
  "Maintain": "Giữ dáng",
};

const StatBox = ({ label, value, hint }) => (
  <View style={styles.statBox}>
    <Text style={styles.statLabel}>{label}</Text>
    <Text style={styles.statValue}>{value}</Text>
    {hint ? <Text style={styles.statHint}>{hint}</Text> : null}
  </View>
);

const ActionRow = ({ icon, label, hint, onPress, danger }) => (
  <TouchableOpacity style={styles.actionRow} onPress={onPress} activeOpacity={0.75}>
    <View
      style={[
        styles.actionIcon,
        { backgroundColor: danger ? "#FDECEF" : "#E7F6F5" },
      ]}
    >
      <Ionicons
        name={icon}
        size={17}
        color={danger ? Colors.error : Colors.primary_2}
      />
    </View>
    <View style={{ flex: 1 }}>
      <Text style={[styles.actionLabel, danger && { color: Colors.error }]}>
        {label}
      </Text>
      {hint ? <Text style={styles.actionHint}>{hint}</Text> : null}
    </View>
    <Ionicons name="chevron-forward" size={16} color={Theme.muted} />
  </TouchableOpacity>
);

const ProfileScreen = () => {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const dispatch = useDispatch();
  const user = useSelector((state) => state.rootReducer.user);

  const handleLogout = () => {
    dispatch({ type: "CLEAR_USER" });
    dispatch({ type: "LOGOUT" });
    navigation.reset({ index: 0, routes: [{ name: "Login" }] });
  };

  const weight = user?.current_weight || user?.weight;
  const bmi = useMemo(() => computeBmi(user?.height, weight), [user?.height, weight]);

  // Số ngày đã thực sự ghi món - một con số thật, lấy từ daily_logs.
  const daysLogged = useMemo(
    () => (user?.daily_logs || []).filter(hasFoodLogged).length,
    [user?.daily_logs]
  );

  const initial = (user?.name || user?.email || "?").trim().charAt(0).toUpperCase();
  const hasSurvey = !!user?.tdee;

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingTop: insets.top + 8,
          paddingBottom: 130,
        }}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.title}>Hồ sơ</Text>

        {/* Danh tính */}
        <View style={styles.identityCard}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{initial}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.name} numberOfLines={1}>
              {user?.name || "Chưa đặt tên"}
            </Text>
            <Text style={styles.email} numberOfLines={1}>
              {user?.email || "—"}
            </Text>
          </View>
        </View>

        {hasSurvey ? (
          <>
            {/* Chỉ số cơ thể */}
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Chỉ số cơ thể</Text>
              <View style={styles.statRow}>
                <StatBox
                  label="Chiều cao"
                  value={user?.height ? `${Math.round(user.height)}` : "—"}
                  hint="cm"
                />
                <StatBox
                  label="Cân nặng"
                  value={weight ? `${Math.round(weight)}` : "—"}
                  hint="kg"
                />
                <StatBox
                  label="Tuổi"
                  value={user?.age ? `${user.age}` : "—"}
                  hint={user?.age ? "tuổi" : ""}
                />
                <StatBox
                  label="BMI"
                  value={bmi ? `${bmi.value}` : "—"}
                  hint={bmi ? bmi.label : ""}
                />
              </View>
            </View>

            {/* Mục tiêu dinh dưỡng hằng ngày */}
            <View style={styles.card}>
              <View style={styles.cardHead}>
                <Text style={[styles.cardTitle, styles.cardTitleFlush]}>
                  Mục tiêu mỗi ngày
                </Text>
                <View style={styles.goalTag}>
                  <Text style={styles.goalTagText}>
                    {GOAL_LABELS[user?.goal] || user?.goal || "—"}
                  </Text>
                </View>
              </View>

              {GOAL_ROWS.map((g) => (
                <View key={g.key} style={styles.goalRow}>
                  <View style={[styles.goalDot, { backgroundColor: g.color }]} />
                  <Text style={styles.goalLabel}>{g.label}</Text>
                  <Text style={styles.goalValue}>
                    {user?.[g.key] ? Math.round(user[g.key]) : 0}
                    <Text style={styles.goalUnit}> {g.unit}</Text>
                  </Text>
                </View>
              ))}

              <View style={styles.tdeeRow}>
                <Ionicons name="flash-outline" size={14} color={Theme.muted} />
                <Text style={styles.tdeeText}>
                  Năng lượng duy trì (TDEE): {Math.round(user.tdee)} kcal/ngày
                </Text>
              </View>
            </View>
          </>
        ) : (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Chưa có mục tiêu</Text>
            <Text style={styles.emptyText}>
              Làm khảo sát để tính TDEE và mục tiêu calo/đạm/carb/béo mỗi ngày.
            </Text>
            <TouchableOpacity
              style={styles.primaryBtn}
              onPress={() => navigation.navigate("Survey")}
              activeOpacity={0.85}
            >
              <Text style={styles.primaryBtnText}>Bắt đầu khảo sát</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Hoạt động */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Hoạt động</Text>
          <View style={styles.activityRow}>
            <Ionicons name="book-outline" size={16} color={Colors.primary_2} />
            <Text style={styles.activityText}>
              Đã ghi nhật ký {daysLogged} ngày
            </Text>
          </View>
          <View style={styles.activityRow}>
            <Ionicons name="barbell-outline" size={16} color={Colors.dark} />
            <Text style={styles.activityText}>
              {user?.workout_schedule
                ? `Lịch tập tuần: ${
                    user.workout_schedule.days_per_week || "—"
                  } buổi/tuần`
                : "Chưa lưu lịch tập tuần"}
            </Text>
          </View>
        </View>

        {/* Thao tác */}
        <View style={[styles.card, { paddingVertical: 6 }]}>
          {hasSurvey ? (
            <ActionRow
              icon="refresh-outline"
              label="Làm lại khảo sát"
              hint="Cập nhật cân nặng, mục tiêu, mức vận động"
              onPress={() => navigation.navigate("Survey")}
            />
          ) : null}
          {user?.workout_schedule ? (
            <ActionRow
              icon="calendar-outline"
              label="Lịch tập tuần"
              hint="Xem và đánh dấu buổi đã tập"
              onPress={() => navigation.navigate("WorkoutSchedule")}
            />
          ) : null}
          <ActionRow
            icon="log-out-outline"
            label="Đăng xuất"
            onPress={handleLogout}
            danger
          />
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Theme.bg,
  },
  title: {
    fontSize: 24,
    fontWeight: "900",
    color: Theme.text,
    marginTop: 8,
  },
  identityCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    backgroundColor: Colors.primary_3,
    borderRadius: 18,
    padding: 16,
    marginTop: 18,
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: "rgba(255,255,255,0.15)",
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: {
    color: "#fff",
    fontSize: 22,
    fontWeight: "900",
  },
  name: {
    color: "#fff",
    fontSize: 17,
    fontWeight: "800",
  },
  email: {
    color: "rgba(255,255,255,0.7)",
    fontSize: 12,
    marginTop: 3,
    fontWeight: "600",
  },
  card: {
    backgroundColor: Theme.card,
    borderRadius: 18,
    padding: 16,
    marginTop: 14,
    borderWidth: 1,
    borderColor: Theme.border,
  },
  cardHead: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 14,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: "800",
    color: Theme.text,
    marginBottom: 14,
  },
  // Khi tiêu đề nằm trong cardHead thì khoảng cách dưới do cardHead lo, bỏ
  // marginBottom của tiêu đề để không cộng dồn thành khoảng trống thừa.
  cardTitleFlush: {
    marginBottom: 0,
  },
  statRow: {
    flexDirection: "row",
    gap: 8,
  },
  statBox: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: Theme.bg,
  },
  statLabel: {
    fontSize: 10,
    fontWeight: "700",
    color: Theme.muted,
  },
  statValue: {
    fontSize: 18,
    fontWeight: "900",
    color: Theme.text,
    marginTop: 3,
  },
  statHint: {
    fontSize: 10,
    color: Theme.muted,
    marginTop: 1,
    fontWeight: "600",
  },
  goalTag: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: "#E7F6F5",
  },
  goalTagText: {
    fontSize: 11,
    fontWeight: "800",
    color: Colors.primary_2,
  },
  goalRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 9,
    borderTopWidth: 1,
    borderTopColor: "#F1F0EA",
  },
  goalDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  goalLabel: {
    flex: 1,
    fontSize: 13,
    fontWeight: "700",
    color: Theme.text,
  },
  goalValue: {
    fontSize: 14,
    fontWeight: "900",
    color: Theme.text,
  },
  goalUnit: {
    fontSize: 11,
    fontWeight: "600",
    color: Theme.muted,
  },
  tdeeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "#F1F0EA",
  },
  tdeeText: {
    fontSize: 12,
    color: Theme.muted,
    fontWeight: "600",
  },
  emptyText: {
    fontSize: 13,
    color: Theme.muted,
    lineHeight: 20,
  },
  primaryBtn: {
    marginTop: 14,
    height: 46,
    borderRadius: 12,
    backgroundColor: Colors.primary_3,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryBtnText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "800",
  },
  activityRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 6,
  },
  activityText: {
    fontSize: 13,
    color: Theme.text,
    fontWeight: "600",
  },
  actionRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 12,
  },
  actionIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
  },
  actionLabel: {
    fontSize: 14,
    fontWeight: "700",
    color: Theme.text,
  },
  actionHint: {
    fontSize: 11,
    color: Theme.muted,
    marginTop: 2,
    fontWeight: "600",
  },
});

export default ProfileScreen;
