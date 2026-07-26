import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  Image,
  ScrollView,
  ActivityIndicator,
  TouchableOpacity,
  Linking,
  StyleSheet,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useDispatch, useSelector } from "react-redux";
import Toast from "react-native-toast-message";
import Ionicons from "react-native-vector-icons/Ionicons";
import Back from "../../components/Back";
import { Colors } from "../../resources/Colors";
import recipeApi from "../../api/recipeApi";
import dailyLogApi from "../../api/dailyLogApi";
import { toDateKey } from "../../utils/nutrition";

const DARK = Colors.primary_3;
const MUTED = "#8C9491";
const ACCENT = Colors.orange;
const BG = "#F4FBFA";

// Các bữa để ghi nhật ký (giá trị khớp backend: breakfast/lunch/dinner).
const MEALS = [
  { key: "breakfast", label: "Sáng" },
  { key: "lunch", label: "Trưa" },
  { key: "dinner", label: "Tối" },
];

const defaultMeal = () => {
  const h = new Date().getHours();
  if (h < 11) return "breakfast";
  if (h < 16) return "lunch";
  return "dinner";
};

// 4 macro hiển thị (khớp bộ khoá Edamam backend trả về).
const MACROS = [
  { key: "ENERC_KCAL", label: "Calo", unit: "kcal", color: Colors.orange },
  { key: "PROCNT", label: "Đạm", unit: "g", color: Colors.primary_2 },
  { key: "FAT", label: "Béo", unit: "g", color: Colors.brown },
  { key: "CHOCDF", label: "Carb", unit: "g", color: Colors.dark },
];

const fmt = (v) => (v == null ? "—" : Math.round(v));

// Nhân dinh dưỡng mỗi khẩu phần với số khẩu phần được ghi.
const scaleByServings = (nutrition, count) => {
  const out = {};
  Object.keys(nutrition || {}).forEach((k) => {
    out[k] = Math.round((nutrition[k] || 0) * count * 100) / 100;
  });
  return out;
};

const RecipeDetailScreen = ({ navigation, route }) => {
  const insets = useSafeAreaInsets();
  const { id } = route.params || {};

  const dispatch = useDispatch();
  const user = useSelector((state) => state.rootReducer.user);

  const [recipe, setRecipe] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [meal, setMeal] = useState(defaultMeal());
  const [servingsCount, setServingsCount] = useState(1);
  const [saving, setSaving] = useState(false);

  const nutrition = recipe?.nutrition || null;
  const scaledNutrition = nutrition ? scaleByServings(nutrition, servingsCount) : null;

  const handleAddToLog = async () => {
    if (!user?.id) {
      Toast.show({ type: "error", text1: "Bạn cần đăng nhập để ghi nhật ký" });
      return;
    }
    if (!nutrition) {
      Toast.show({ type: "error", text1: "Món này chưa có dữ liệu dinh dưỡng" });
      return;
    }
    setSaving(true);
    try {
      const food_item = {
        label: recipe.title,
        knownAs: recipe.title,
        nutrients: scaleByServings(nutrition, servingsCount),
        servings: servingsCount,
        category: "recipe",
      };
      const res = await dailyLogApi.addFood(user.id, toDateKey(), { food_item, meal });
      if (res.data?.success && res.data.data) {
        dispatch({ type: "UPDATE_USER", payload: res.data.data });
      }
      const mealLabel = MEALS.find((m) => m.key === meal)?.label || meal;
      Toast.show({
        type: "success",
        text1: `Đã thêm "${recipe.title}" vào bữa ${mealLabel}`,
      });
      navigation.navigate("MainScreen", { screen: "Meals" });
    } catch (e) {
      Toast.show({ type: "error", text1: "Ghi nhật ký thất bại, thử lại nhé" });
    } finally {
      setSaving(false);
    }
  };

  useEffect(() => {
    let active = true;
    recipeApi
      .getRecipeDetail(id)
      .then((res) => {
        if (active) setRecipe(res.data);
      })
      .catch(() => {
        if (active) setError("Không tải được công thức, thử lại nhé");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return (
      <View style={[styles.container, styles.center]}>
        <ActivityIndicator size="large" color={Colors.primary_2} />
      </View>
    );
  }

  if (error || !recipe) {
    return (
      <View style={[styles.container, styles.center, { paddingTop: insets.top }]}>
        <Back backEvent={() => navigation.goBack()} />
        <Text style={styles.emptyText}>{error || "Không tìm thấy công thức"}</Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <Back backEvent={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
        {recipe.image && <Image source={{ uri: recipe.image }} style={styles.photo} />}

        <View style={styles.section}>
          <Text style={styles.title}>{recipe.title}</Text>
          <View style={styles.metaRow}>
            {recipe.readyInMinutes != null && (
              <Text style={styles.metaText}>{recipe.readyInMinutes} phút</Text>
            )}
            {recipe.servings != null && (
              <Text style={styles.metaText}>· {recipe.servings} khẩu phần</Text>
            )}
          </View>

          {nutrition && (
            <>
              <Text style={styles.sectionTitle}>Dinh dưỡng mỗi khẩu phần</Text>
              <View style={styles.nutriCard}>
                {MACROS.map((m) => (
                  <View key={m.key} style={styles.nutriTile}>
                    <Text style={[styles.nutriValue, { color: m.color }]}>
                      {fmt(nutrition[m.key])}
                      <Text style={styles.nutriUnit}> {m.unit}</Text>
                    </Text>
                    <Text style={styles.nutriLabel}>{m.label}</Text>
                  </View>
                ))}
              </View>

              <Text style={styles.sectionTitle}>Ghi vào nhật ký</Text>

              <View style={styles.servingRow}>
                <Text style={styles.servingLabel}>Số khẩu phần</Text>
                <View style={styles.servingControls}>
                  <TouchableOpacity
                    style={styles.servingStep}
                    onPress={() => setServingsCount((c) => Math.max(1, c - 1))}
                    activeOpacity={0.7}
                  >
                    <Ionicons name="remove" size={18} color={Colors.primary_2} />
                  </TouchableOpacity>
                  <Text style={styles.servingCount}>{servingsCount}</Text>
                  <TouchableOpacity
                    style={styles.servingStep}
                    onPress={() => setServingsCount((c) => Math.min(20, c + 1))}
                    activeOpacity={0.7}
                  >
                    <Ionicons name="add" size={18} color={Colors.primary_2} />
                  </TouchableOpacity>
                </View>
              </View>

              {servingsCount > 1 && scaledNutrition && (
                <Text style={styles.scaledNote}>
                  Tổng ghi: {fmt(scaledNutrition.ENERC_KCAL)} kcal ·{" "}
                  {fmt(scaledNutrition.PROCNT)}g đạm · {fmt(scaledNutrition.FAT)}g béo ·{" "}
                  {fmt(scaledNutrition.CHOCDF)}g carb
                </Text>
              )}

              <View style={styles.mealRow}>
                {MEALS.map((m) => {
                  const active = meal === m.key;
                  return (
                    <TouchableOpacity
                      key={m.key}
                      style={[styles.mealChip, active && styles.mealChipActive]}
                      onPress={() => setMeal(m.key)}
                      activeOpacity={0.8}
                    >
                      <Text
                        style={[styles.mealChipText, active && styles.mealChipTextActive]}
                      >
                        {m.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <TouchableOpacity
                style={[styles.logBtn, saving && styles.logBtnDisabled]}
                onPress={handleAddToLog}
                disabled={saving}
                activeOpacity={0.9}
              >
                {saving ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <>
                    <Ionicons name="add-circle-outline" size={18} color="#fff" />
                    <Text style={styles.logBtnText}>Thêm vào nhật ký</Text>
                  </>
                )}
              </TouchableOpacity>
            </>
          )}

          <Text style={styles.sectionTitle}>Nguyên liệu</Text>
          {recipe.ingredients.map((line, idx) => (
            <Text key={idx} style={styles.listItem}>
              •  {line}
            </Text>
          ))}

          <Text style={styles.sectionTitle}>Cách làm</Text>
          {recipe.steps.length > 0 ? (
            recipe.steps.map((step, idx) => (
              <Text key={idx} style={styles.listItem}>
                {idx + 1}. {step}
              </Text>
            ))
          ) : (
            <>
              <Text style={styles.emptyText}>
                Công thức này chưa có hướng dẫn chi tiết từng bước.
              </Text>
              {recipe.sourceUrl && (
                <TouchableOpacity
                  style={styles.linkBtn}
                  activeOpacity={0.85}
                  onPress={() => Linking.openURL(recipe.sourceUrl)}
                >
                  <Ionicons name="open-outline" size={16} color="#fff" />
                  <Text style={styles.linkBtnText}>Xem công thức đầy đủ</Text>
                </TouchableOpacity>
              )}
            </>
          )}
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: BG,
  },
  center: {
    alignItems: "center",
    justifyContent: "center",
  },
  photo: {
    width: "100%",
    height: 280,
  },
  section: {
    paddingHorizontal: 20,
    marginTop: 20,
  },
  title: {
    fontSize: 20,
    fontWeight: "800",
    color: DARK,
  },
  metaRow: {
    flexDirection: "row",
    marginTop: 6,
    marginBottom: 8,
  },
  metaText: {
    fontSize: 13,
    color: MUTED,
    marginRight: 6,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: "800",
    color: DARK,
    marginTop: 18,
    marginBottom: 8,
  },
  listItem: {
    fontSize: 14,
    color: DARK,
    lineHeight: 21,
    marginBottom: 6,
  },
  emptyText: {
    fontSize: 13,
    color: MUTED,
  },
  linkBtn: {
    marginTop: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: ACCENT,
    borderRadius: 999,
    paddingVertical: 14,
    gap: 8,
  },
  linkBtnText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "800",
  },
  nutriCard: {
    flexDirection: "row",
    justifyContent: "space-between",
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: "#ECE6D8",
  },
  nutriTile: {
    flex: 1,
    alignItems: "center",
  },
  nutriValue: {
    fontSize: 18,
    fontWeight: "800",
  },
  nutriUnit: {
    fontSize: 11,
    fontWeight: "700",
    color: MUTED,
  },
  nutriLabel: {
    fontSize: 11,
    color: MUTED,
    marginTop: 2,
  },
  servingRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  servingLabel: {
    fontSize: 14,
    fontWeight: "700",
    color: DARK,
  },
  servingControls: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  servingStep: {
    width: 36,
    height: 36,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: "#D9EFEC",
    backgroundColor: "#F1FAF9",
    alignItems: "center",
    justifyContent: "center",
  },
  servingCount: {
    fontSize: 17,
    fontWeight: "800",
    color: DARK,
    minWidth: 24,
    textAlign: "center",
  },
  scaledNote: {
    fontSize: 12,
    color: MUTED,
    fontWeight: "600",
    marginBottom: 12,
  },
  mealRow: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 14,
  },
  mealChip: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: "#fff",
    borderWidth: 1.5,
    borderColor: "#ECE6D8",
    alignItems: "center",
  },
  mealChipActive: {
    borderColor: Colors.primary_2,
    backgroundColor: "#E7F6F5",
  },
  mealChipText: {
    fontSize: 14,
    fontWeight: "700",
    color: MUTED,
  },
  mealChipTextActive: {
    color: Colors.primary_2,
  },
  logBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: Colors.primary_2,
    borderRadius: 14,
    paddingVertical: 15,
  },
  logBtnDisabled: {
    opacity: 0.6,
  },
  logBtnText: {
    color: "#fff",
    fontSize: 15,
    fontWeight: "800",
  },
});

export default RecipeDetailScreen;
