import React, { useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  Image,
  ScrollView,
  ActivityIndicator,
  TouchableOpacity,
  TextInput,
  StyleSheet,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useDispatch, useSelector } from "react-redux";
import Toast from "react-native-toast-message";
import Ionicons from "react-native-vector-icons/Ionicons";
import Back from "../../components/Back";
import RecipeCard from "../../components/RecipeCard";
import { Colors } from "../../resources/Colors";
import recipeApi from "../../api/recipeApi";
import dailyLogApi from "../../api/dailyLogApi";
import { toDateKey, scaleNutrients } from "../../utils/nutrition";

const DARK = Colors.primary_3;
const MUTED = "#8C9491";
const BG = "#F4FBFA";

// Các bữa để ghi nhật ký (giá trị khớp backend: breakfast/lunch/dinner).
const MEALS = [
  { key: "breakfast", label: "Sáng" },
  { key: "lunch", label: "Trưa" },
  { key: "dinner", label: "Tối" },
];

// Gợi ý bữa mặc định theo giờ hiện tại.
const defaultMeal = () => {
  const h = new Date().getHours();
  if (h < 11) return "breakfast";
  if (h < 16) return "lunch";
  return "dinner";
};

// Tên vật tham chiếu (tiếng Anh, từ model gốc COCO) -> tiếng Việt hiển thị.
const REFERENCE_OBJECT_LABELS = {
  fork: "cái nĩa",
  knife: "con dao",
  spoon: "cái thìa",
  cup: "cái cốc",
  bowl: "cái bát",
};

// 4 macro hiển thị (khớp bộ khoá Edamam mà backend trả về).
const MACROS = [
  { key: "ENERC_KCAL", label: "Calo", unit: "kcal", color: Colors.orange },
  { key: "PROCNT", label: "Đạm", unit: "g", color: Colors.primary_2 },
  { key: "FAT", label: "Béo", unit: "g", color: Colors.brown },
  { key: "CHOCDF", label: "Carb", unit: "g", color: Colors.dark },
];

const fmt = (v) => (v == null ? "—" : Math.round(v));

const ScanResultScreen = ({ navigation, route }) => {
  const insets = useSafeAreaInsets();
  const { imageUri, ingredients = [], referenceObject = null } = route.params || {};

  const dispatch = useDispatch();
  const user = useSelector((state) => state.rootReducer.user);

  const [meal, setMeal] = useState(defaultMeal());
  const [saving, setSaving] = useState(false);

  // Khối lượng (gram) mỗi nguyên liệu, cho phép người dùng chỉnh vì định lượng
  // nhận diện có thể sai. Lưu dạng chuỗi để nhập liệu mượt; mặc định lấy theo
  // gram ước lượng, nếu chưa ước lượng được thì gợi ý 100g.
  const [gramInputs, setGramInputs] = useState(() =>
    ingredients.map((ing) =>
      ing.estimated_grams != null ? String(Math.round(ing.estimated_grams)) : "100"
    )
  );

  // Chỉ nguyên liệu tra được per-100g mới scale được theo gram.
  const canScale = (ing) => !!ing.nutrients_per_100g;

  const gramsAt = (idx) => {
    const n = parseFloat(gramInputs[idx]);
    return isNaN(n) || n < 0 ? 0 : n;
  };

  const setGrams = (idx, value) => {
    const clean = value.replace(/[^0-9]/g, "").slice(0, 4);
    setGramInputs((prev) => {
      const next = [...prev];
      next[idx] = clean;
      return next;
    });
  };

  const stepGrams = (idx, delta) => {
    setGramInputs((prev) => {
      const next = [...prev];
      const cur = parseFloat(next[idx]) || 0;
      next[idx] = String(Math.max(0, Math.round(cur + delta)));
      return next;
    });
  };

  // Dinh dưỡng thực của 1 nguyên liệu theo gram hiện tại (null nếu không scale được).
  const nutrientsAt = (ing, idx) =>
    canScale(ing) ? scaleNutrients(ing.nutrients_per_100g, gramsAt(idx)) : null;

  // Tổng dinh dưỡng bữa ăn theo gram người dùng đang chỉnh (tính lại trực tiếp).
  const { totals, counted } = useMemo(() => {
    const acc = { totals: {}, counted: 0 };
    ingredients.forEach((ing, idx) => {
      if (canScale(ing) && gramsAt(idx) > 0) {
        const n = scaleNutrients(ing.nutrients_per_100g, gramsAt(idx));
        MACROS.forEach((m) => {
          acc.totals[m.key] = (acc.totals[m.key] || 0) + (n[m.key] || 0);
        });
        acc.counted += 1;
      }
    });
    return acc;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ingredients, gramInputs]);

  const hasNutrition = ingredients.some(canScale);

  // Nguyên liệu đủ dữ liệu + gram > 0 để ghi log.
  const loggable = ingredients
    .map((ing, idx) => ({ ing, idx }))
    .filter(({ ing, idx }) => canScale(ing) && gramsAt(idx) > 0);

  const handleAddToLog = async () => {
    if (!user?.id) {
      Toast.show({ type: "error", text1: "Bạn cần đăng nhập để ghi nhật ký" });
      return;
    }
    if (loggable.length === 0) {
      Toast.show({ type: "error", text1: "Chưa có nguyên liệu nào đủ dữ liệu và gram > 0" });
      return;
    }
    setSaving(true);
    const date = toDateKey();
    let updatedUser = null;
    try {
      // Mỗi nguyên liệu là 1 mục trong bữa; dinh dưỡng tính lại theo gram người
      // dùng đã chỉnh, kèm `serving_grams` để lưu và hiển thị ở nhật ký.
      for (const { ing, idx } of loggable) {
        const grams = gramsAt(idx);
        const food_item = {
          label: ing.name,
          knownAs: ing.name,
          nutrients: scaleNutrients(ing.nutrients_per_100g, grams),
          serving_grams: grams,
          category: "scan",
        };
        const res = await dailyLogApi.addFood(user.id, date, { food_item, meal });
        if (res.data?.success && res.data.data) updatedUser = res.data.data;
      }
      if (updatedUser) dispatch({ type: "UPDATE_USER", payload: updatedUser });
      const mealLabel = MEALS.find((m) => m.key === meal)?.label || meal;
      Toast.show({
        type: "success",
        text1: `Đã thêm ${loggable.length} nguyên liệu vào bữa ${mealLabel}`,
      });
      navigation.navigate("MainScreen", { screen: "Meals" });
    } catch (e) {
      Toast.show({ type: "error", text1: "Ghi nhật ký thất bại, thử lại nhé" });
    } finally {
      setSaving(false);
    }
  };

  const [recipes, setRecipes] = useState([]);
  const [loadingRecipes, setLoadingRecipes] = useState(false);
  const [recipeError, setRecipeError] = useState(null);

  useEffect(() => {
    if (ingredients.length === 0) return;
    let active = true;
    setLoadingRecipes(true);
    setRecipeError(null);
    recipeApi
      .suggestRecipes(ingredients.map((i) => i.name))
      .then((res) => {
        if (active) setRecipes(res.data?.recipes || []);
      })
      .catch(() => {
        if (active) setRecipeError("Không tải được gợi ý món ăn, thử lại nhé");
      })
      .finally(() => {
        if (active) setLoadingRecipes(false);
      });
    return () => {
      active = false;
    };
  }, [ingredients]);

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <Back backEvent={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
        {imageUri && <Image source={{ uri: imageUri }} style={styles.photo} />}

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Nguyên liệu nhận diện được</Text>
          {ingredients.length === 0 ? (
            <Text style={styles.emptyText}>
              Không nhận diện được nguyên liệu nào trong ảnh này.
            </Text>
          ) : (
            <>
              <View style={styles.chipsRow}>
                {ingredients.map((ing, idx) => (
                  <View key={`${ing.name}-${idx}`} style={styles.chip}>
                    <Text style={styles.chipText}>
                      {ing.name} · {Math.round(ing.confidence * 100)}%
                      {ing.estimated_grams != null && ` · ~${Math.round(ing.estimated_grams)}g`}
                    </Text>
                  </View>
                ))}
              </View>
              {referenceObject ? (
                <Text style={styles.noteText}>
                  Ước lượng khối lượng dựa theo{" "}
                  {REFERENCE_OBJECT_LABELS[referenceObject] || referenceObject} trong ảnh.
                </Text>
              ) : (
                ingredients.some((i) => i.estimation_method === "count_fallback") && (
                  <Text style={styles.noteText}>
                    Không thấy vật tham chiếu (thìa/nĩa/dao/cốc/bát) trong ảnh — khối lượng
                    chỉ là ước lượng thô theo số lượng.
                  </Text>
                )
              )}
            </>
          )}
        </View>

        {ingredients.length > 0 && hasNutrition && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Dinh dưỡng ước tính</Text>

            {counted > 0 && (
              <View style={styles.totalCard}>
                <Text style={styles.totalLabel}>Tổng theo khối lượng đã chỉnh</Text>
                <View style={styles.macroRow}>
                  {MACROS.map((m) => (
                    <View key={m.key} style={styles.macroTile}>
                      <Text style={[styles.macroValue, { color: m.color }]}>
                        {fmt(totals[m.key])}
                        <Text style={styles.macroUnit}> {m.unit}</Text>
                      </Text>
                      <Text style={styles.macroLabel}>{m.label}</Text>
                    </View>
                  ))}
                </View>
              </View>
            )}

            <Text style={styles.noteText}>
              Định lượng máy đoán có thể chưa chuẩn — chỉnh khối lượng bên dưới,
              dinh dưỡng và tổng sẽ tự tính lại theo gram.
            </Text>

            {ingredients.map((ing, idx) => {
              const scalable = canScale(ing);
              const live = nutrientsAt(ing, idx);
              return (
                <View key={`nutri-${ing.name}-${idx}`} style={styles.nutriRow}>
                  <View style={styles.nutriHead}>
                    <Text style={styles.nutriName}>{ing.name}</Text>
                    {ing.estimated_grams != null && (
                      <Text style={styles.nutriMeta}>
                        máy đoán ~{Math.round(ing.estimated_grams)}g
                      </Text>
                    )}
                  </View>

                  {scalable ? (
                    <>
                      <View style={styles.gramEditor}>
                        <Text style={styles.gramLabel}>Khối lượng</Text>
                        <View style={styles.gramControls}>
                          <TouchableOpacity
                            style={styles.gramStep}
                            onPress={() => stepGrams(idx, -10)}
                            activeOpacity={0.7}
                          >
                            <Ionicons name="remove" size={18} color={Colors.primary_2} />
                          </TouchableOpacity>
                          <View style={styles.gramInputWrap}>
                            <TextInput
                              style={styles.gramInput}
                              value={gramInputs[idx]}
                              onChangeText={(t) => setGrams(idx, t)}
                              keyboardType="number-pad"
                              maxLength={4}
                              selectTextOnFocus
                              placeholder="0"
                              placeholderTextColor={MUTED}
                            />
                            <Text style={styles.gramUnit}>g</Text>
                          </View>
                          <TouchableOpacity
                            style={styles.gramStep}
                            onPress={() => stepGrams(idx, 10)}
                            activeOpacity={0.7}
                          >
                            <Ionicons name="add" size={18} color={Colors.primary_2} />
                          </TouchableOpacity>
                        </View>
                      </View>

                      {gramsAt(idx) > 0 ? (
                        <View style={styles.nutriMacros}>
                          {MACROS.map((m) => (
                            <Text key={m.key} style={styles.nutriMacro}>
                              <Text style={{ color: m.color, fontWeight: "800" }}>
                                {fmt(live[m.key])}
                              </Text>
                              <Text style={styles.nutriMacroUnit}>
                                {m.unit} {m.label}
                              </Text>
                            </Text>
                          ))}
                        </View>
                      ) : (
                        <Text style={styles.nutriEmpty}>
                          Nhập khối lượng lớn hơn 0 để tính dinh dưỡng.
                        </Text>
                      )}
                    </>
                  ) : (
                    <Text style={styles.nutriEmpty}>
                      Không tra được dinh dưỡng cho nguyên liệu này.
                    </Text>
                  )}
                </View>
              );
            })}

            {counted < ingredients.length && (
              <Text style={styles.noteText}>
                Tổng chỉ gồm nguyên liệu tra được dinh dưỡng và có khối lượng &gt; 0.
              </Text>
            )}
          </View>
        )}

        {loggable.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Ghi vào nhật ký</Text>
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
                  <Text style={styles.logBtnText}>
                    Thêm {loggable.length} nguyên liệu vào nhật ký
                  </Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        )}

        {ingredients.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Gợi ý món ăn</Text>
            {loadingRecipes && (
              <ActivityIndicator
                size="large"
                color={Colors.primary_2}
                style={{ marginTop: 12 }}
              />
            )}
            {!loadingRecipes && recipeError && (
              <Text style={styles.emptyText}>{recipeError}</Text>
            )}
            {!loadingRecipes && !recipeError && recipes.length === 0 && (
              <Text style={styles.emptyText}>
                Chưa tìm được món ăn phù hợp với các nguyên liệu này.
              </Text>
            )}
            {!loadingRecipes &&
              recipes.map((r) => (
                <RecipeCard
                  key={r.id}
                  title={r.title}
                  image={r.image}
                  usedCount={r.usedIngredientCount}
                  missedCount={r.missedIngredientCount}
                  onPress={() => navigation.navigate("RecipeDetail", { id: r.id })}
                />
              ))}
          </View>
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
  photo: {
    width: "100%",
    height: 280,
  },
  section: {
    paddingHorizontal: 20,
    marginTop: 20,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: DARK,
    marginBottom: 12,
  },
  emptyText: {
    fontSize: 13,
    color: MUTED,
  },
  noteText: {
    fontSize: 12,
    color: MUTED,
    fontStyle: "italic",
    marginTop: 10,
  },
  chipsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
  },
  chip: {
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#ECE6D8",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    marginRight: 8,
    marginBottom: 8,
  },
  chipText: {
    fontSize: 12,
    fontWeight: "700",
    color: DARK,
  },
  totalCard: {
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: "#ECE6D8",
    marginBottom: 14,
  },
  totalLabel: {
    fontSize: 12,
    fontWeight: "700",
    color: MUTED,
    marginBottom: 12,
  },
  macroRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  macroTile: {
    flex: 1,
    alignItems: "center",
  },
  macroValue: {
    fontSize: 18,
    fontWeight: "800",
  },
  macroUnit: {
    fontSize: 11,
    fontWeight: "700",
    color: MUTED,
  },
  macroLabel: {
    fontSize: 11,
    color: MUTED,
    marginTop: 2,
  },
  nutriRow: {
    backgroundColor: "#fff",
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: "#ECE6D8",
    marginBottom: 8,
  },
  nutriHead: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  nutriName: {
    fontSize: 14,
    fontWeight: "800",
    color: DARK,
    flexShrink: 1,
  },
  nutriMeta: {
    fontSize: 12,
    fontWeight: "700",
    color: MUTED,
  },
  nutriMacros: {
    flexDirection: "row",
    flexWrap: "wrap",
  },
  nutriMacro: {
    fontSize: 12,
    marginRight: 14,
    marginBottom: 2,
  },
  nutriMacroUnit: {
    fontSize: 11,
    color: MUTED,
  },
  nutriEmpty: {
    fontSize: 12,
    color: MUTED,
    fontStyle: "italic",
  },
  gramEditor: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  gramLabel: {
    fontSize: 12,
    fontWeight: "700",
    color: MUTED,
  },
  gramControls: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  gramStep: {
    width: 34,
    height: 34,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: "#D9EFEC",
    backgroundColor: "#F1FAF9",
    alignItems: "center",
    justifyContent: "center",
  },
  gramInputWrap: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1.5,
    borderColor: "#ECE6D8",
    borderRadius: 10,
    paddingHorizontal: 10,
    minWidth: 78,
    justifyContent: "center",
  },
  gramInput: {
    fontSize: 15,
    fontWeight: "800",
    color: DARK,
    paddingVertical: 6,
    minWidth: 40,
    textAlign: "center",
  },
  gramUnit: {
    fontSize: 12,
    fontWeight: "700",
    color: MUTED,
    marginLeft: 2,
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

export default ScanResultScreen;
