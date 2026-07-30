import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Image,
  Keyboard,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useDispatch, useSelector } from "react-redux";
import Toast from "react-native-toast-message";
import Ionicons from "react-native-vector-icons/Ionicons";
import { Colors } from "../../resources/Colors";
import foodApi from "../../api/foodApi";
import dailyLogApi from "../../api/dailyLogApi";
import { toDateKey, scaleNutrients, formatDayLabel } from "../../utils/nutrition";

const DARK = Colors.primary_3;
const MUTED = "#8C9491";
const BG = "#F4FBFA";

// Các bữa để ghi nhật ký (giá trị khớp backend: breakfast/lunch/dinner).
const MEALS = [
  { key: "breakfast", label: "Sáng" },
  { key: "lunch", label: "Trưa" },
  { key: "dinner", label: "Tối" },
];

// 4 macro hiển thị (khớp bộ khoá Edamam mà backend trả về).
const MACROS = [
  { key: "ENERC_KCAL", label: "Calo", unit: "kcal", color: Colors.orange },
  { key: "PROCNT", label: "Đạm", unit: "g", color: Colors.primary_2 },
  { key: "FAT", label: "Béo", unit: "g", color: Colors.brown },
  { key: "CHOCDF", label: "Carb", unit: "g", color: Colors.dark },
];

// Gợi ý bữa mặc định theo giờ hiện tại.
const defaultMeal = () => {
  const h = new Date().getHours();
  if (h < 11) return "breakfast";
  if (h < 16) return "lunch";
  return "dinner";
};

const SEARCH_DEBOUNCE_MS = 450;
const MIN_QUERY_LENGTH = 2;

const FoodSearchScreen = ({ navigation, route }) => {
  const insets = useSafeAreaInsets();
  const dispatch = useDispatch();
  const user = useSelector((state) => state.rootReducer.user);

  // Bữa có thể được truyền sẵn khi bấm "+" ở đúng bữa trong nhật ký.
  const [meal, setMeal] = useState(route.params?.meal || defaultMeal());
  // Ngày sẽ ghi vào - theo ngày đang xem ở nhật ký (mặc định hôm nay), nhờ vậy
  // bổ sung được món cho một ngày đã qua nếu hôm đó quên ghi.
  const logDate = route.params?.date || toDateKey();
  const isToday = logDate === toDateKey();

  const [keyword, setKeyword] = useState("");
  const [results, setResults] = useState(null); // null = chưa tìm lần nào
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState(null);

  // Món đang chọn để nhập khẩu phần (kèm dinh dưỡng per-100g đã tra được).
  const [selected, setSelected] = useState(null);
  const [loadingFood, setLoadingFood] = useState(false);
  const [gramInput, setGramInput] = useState("100");
  const [saving, setSaving] = useState(false);

  // Bỏ qua kết quả của request cũ nếu người dùng đã gõ tiếp (tránh nhấp nháy
  // danh sách khi các request về không đúng thứ tự).
  const requestIdRef = useRef(0);

  const runSearch = useCallback(async (text) => {
    const query = text.trim();
    if (query.length < MIN_QUERY_LENGTH) {
      setResults(null);
      setSearching(false);
      setSearchError(null);
      return;
    }
    const requestId = ++requestIdRef.current;
    setSearching(true);
    setSearchError(null);
    try {
      const res = await foodApi.searchFoods(query);
      if (requestId !== requestIdRef.current) return;
      setResults(res.data?.foods || []);
    } catch (e) {
      if (requestId !== requestIdRef.current) return;
      setResults([]);
      setSearchError("Không tìm được, kiểm tra kết nối rồi thử lại nhé");
    } finally {
      if (requestId === requestIdRef.current) setSearching(false);
    }
  }, []);

  // Tìm khi ngừng gõ, thay vì mỗi ký tự - đỡ tốn quota API.
  useEffect(() => {
    const timer = setTimeout(() => runSearch(keyword), SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [keyword, runSearch]);

  const grams = useMemo(() => {
    const n = parseFloat(gramInput);
    return isNaN(n) || n < 0 ? 0 : n;
  }, [gramInput]);

  const per100 = selected?.nutrients_per_100g || null;

  // Dinh dưỡng thực theo gram đang nhập (null nếu không tra được per-100g).
  const preview = useMemo(
    () => (per100 ? scaleNutrients(per100, grams) : null),
    [per100, grams]
  );

  const setGrams = (value) => setGramInput(value.replace(/[^0-9]/g, "").slice(0, 4));

  const stepGrams = (delta) => {
    const cur = parseFloat(gramInput) || 0;
    setGramInput(String(Math.max(0, Math.round(cur + delta))));
  };

  const closeSheet = () => {
    setSelected(null);
    setGramInput("100");
  };

  // Mở khẩu phần cho 1 gợi ý: phải gọi thêm API vì danh sách tìm kiếm không
  // kèm dinh dưỡng (mỗi món là 1 request riêng, quá tốn nếu tải sẵn cả danh sách).
  const openFood = async (item) => {
    Keyboard.dismiss();
    setLoadingFood(true);
    setGramInput("100");
    try {
      const res = await foodApi.getNutrition(item.id);
      setSelected({ ...item, ...res.data });
    } catch (e) {
      Toast.show({ type: "error", text1: "Không lấy được dinh dưỡng của món này" });
    } finally {
      setLoadingFood(false);
    }
  };

  // Dự phòng khi không có gợi ý nào khớp: tra thẳng theo tên người dùng gõ.
  const openByName = async () => {
    Keyboard.dismiss();
    setLoadingFood(true);
    setGramInput("100");
    try {
      const res = await foodApi.getNutritionByName(keyword.trim());
      setSelected(res.data);
    } catch (e) {
      Toast.show({ type: "error", text1: "Không tra được tên này" });
    } finally {
      setLoadingFood(false);
    }
  };

  const handleAdd = async () => {
    if (!user?.id) {
      Toast.show({ type: "error", text1: "Bạn cần đăng nhập để ghi nhật ký" });
      return;
    }
    if (!preview || grams <= 0) return;

    setSaving(true);
    try {
      const food_item = {
        foodId: selected.id != null ? String(selected.id) : null,
        label: selected.name,
        knownAs: selected.name,
        nutrients: preview,
        serving_grams: grams,
        category: "search",
        image: selected.image || null,
      };
      const res = await dailyLogApi.addFood(user.id, logDate, { food_item, meal });
      if (res.data?.success && res.data.data) {
        dispatch({ type: "UPDATE_USER", payload: res.data.data });
      }
      const mealLabel = MEALS.find((m) => m.key === meal)?.label || meal;
      Toast.show({
        type: "success",
        text1: `Đã thêm ${selected.name} vào bữa ${mealLabel}`,
        text2: isToday ? undefined : formatDayLabel(logDate),
      });
      closeSheet();
      navigation.goBack();
    } catch (e) {
      Toast.show({ type: "error", text1: "Ghi nhật ký thất bại, thử lại nhé" });
    } finally {
      setSaving(false);
    }
  };

  const renderItem = ({ item }) => (
    <TouchableOpacity
      style={styles.foodRow}
      activeOpacity={0.7}
      onPress={() => openFood(item)}
    >
      {item.image ? (
        <Image source={{ uri: item.image }} style={styles.foodImage} />
      ) : (
        <View style={[styles.foodImage, styles.foodImagePlaceholder]}>
          <Ionicons name="nutrition-outline" size={20} color={MUTED} />
        </View>
      )}
      <View style={styles.foodInfo}>
        <Text style={styles.foodName} numberOfLines={1}>
          {item.name}
        </Text>
        {item.aisle ? (
          <Text style={styles.foodAisle} numberOfLines={1}>
            {item.aisle.split(";")[0]}
          </Text>
        ) : null}
      </View>
      <Ionicons name="add-circle" size={26} color={Colors.primary_2} />
    </TouchableOpacity>
  );

  const showEmptyState =
    !searching && results !== null && results.length === 0 && !searchError;

  return (
    <View style={[styles.container, { paddingTop: insets.top + 8 }]}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={20} color={DARK} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>Thêm thực phẩm</Text>
          {/* Nhắc rõ đang ghi cho ngày nào khi không phải hôm nay. */}
          {isToday ? null : (
            <Text style={styles.subtitle} numberOfLines={1}>
              Ghi cho {formatDayLabel(logDate)}
            </Text>
          )}
        </View>
      </View>

      {/* Chọn bữa sẽ ghi vào */}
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
              <Text style={[styles.mealChipText, active && styles.mealChipTextActive]}>
                {m.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <View style={styles.searchBox}>
        <Ionicons name="search" size={18} color={MUTED} />
        <TextInput
          style={styles.searchInput}
          placeholder="Gõ tên thực phẩm (vd: chicken breast)"
          placeholderTextColor="#B7C6C4"
          value={keyword}
          onChangeText={setKeyword}
          autoCorrect={false}
          returnKeyType="search"
          onSubmitEditing={() => runSearch(keyword)}
        />
        {keyword.length > 0 ? (
          <TouchableOpacity onPress={() => setKeyword("")}>
            <Ionicons name="close-circle" size={18} color={MUTED} />
          </TouchableOpacity>
        ) : null}
      </View>
      <Text style={styles.hint}>Cơ sở dữ liệu thực phẩm dùng tên tiếng Anh.</Text>

      {searching ? (
        <ActivityIndicator style={{ marginTop: 28 }} color={Colors.primary_2} />
      ) : null}

      {searchError ? <Text style={styles.errorText}>{searchError}</Text> : null}

      {showEmptyState ? (
        <View style={styles.emptyBox}>
          <Ionicons name="search-outline" size={36} color="#B7C6C4" />
          <Text style={styles.emptyText}>
            Không có gợi ý nào cho “{keyword.trim()}”.
          </Text>
          <TouchableOpacity style={styles.byNameBtn} onPress={openByName}>
            <Text style={styles.byNameBtnText}>Tra dinh dưỡng theo tên này</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      {results !== null && results.length > 0 ? (
        <FlatList
          data={results}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderItem}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
          showsVerticalScrollIndicator={false}
        />
      ) : null}

      {results === null && !searching ? (
        <View style={styles.emptyBox}>
          <Ionicons name="restaurant-outline" size={40} color="#B7C6C4" />
          <Text style={styles.emptyText}>
            Gõ tên món để tìm dinh dưỡng{"\n"}rồi thêm thẳng vào bữa ăn.
          </Text>
        </View>
      ) : null}

      {loadingFood ? (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator color={Colors.primary_2} size="large" />
        </View>
      ) : null}

      {/* Bảng nhập khẩu phần cho món đã chọn */}
      <Modal
        visible={!!selected}
        transparent
        animationType="slide"
        onRequestClose={closeSheet}
      >
        <Pressable style={styles.sheetBackdrop} onPress={closeSheet}>
          <Pressable style={[styles.sheet, { paddingBottom: insets.bottom + 20 }]} onPress={() => {}}>
            <View style={styles.sheetHandle} />
            <View style={styles.sheetHeader}>
              {selected?.image ? (
                <Image source={{ uri: selected.image }} style={styles.sheetImage} />
              ) : null}
              <Text style={styles.sheetTitle} numberOfLines={2}>
                {selected?.name}
              </Text>
            </View>

            {per100 ? (
              <>
                <Text style={styles.sheetLabel}>Khối lượng</Text>
                <View style={styles.gramRow}>
                  <TouchableOpacity
                    style={styles.gramBtn}
                    onPress={() => stepGrams(-10)}
                  >
                    <Ionicons name="remove" size={18} color={DARK} />
                  </TouchableOpacity>
                  <View style={styles.gramInputWrap}>
                    <TextInput
                      style={styles.gramInput}
                      value={gramInput}
                      onChangeText={setGrams}
                      keyboardType="number-pad"
                      maxLength={4}
                    />
                    <Text style={styles.gramUnit}>g</Text>
                  </View>
                  <TouchableOpacity
                    style={styles.gramBtn}
                    onPress={() => stepGrams(10)}
                  >
                    <Ionicons name="add" size={18} color={DARK} />
                  </TouchableOpacity>
                </View>

                <View style={styles.quickRow}>
                  {[50, 100, 150, 200].map((g) => (
                    <TouchableOpacity
                      key={g}
                      style={[styles.quickChip, grams === g && styles.quickChipActive]}
                      onPress={() => setGramInput(String(g))}
                    >
                      <Text
                        style={[
                          styles.quickChipText,
                          grams === g && styles.quickChipTextActive,
                        ]}
                      >
                        {g}g
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>

                <View style={styles.macroRow}>
                  {MACROS.map((m) => (
                    <View key={m.key} style={styles.macroCol}>
                      <Text style={[styles.macroValue, { color: m.color }]}>
                        {Math.round(preview?.[m.key] || 0)}
                      </Text>
                      <Text style={styles.macroLabel}>
                        {m.label}
                        {m.unit === "g" ? " (g)" : ""}
                      </Text>
                    </View>
                  ))}
                </View>

                <TouchableOpacity
                  style={[
                    styles.addBtn,
                    (grams <= 0 || saving) && styles.addBtnDisabled,
                  ]}
                  onPress={handleAdd}
                  disabled={grams <= 0 || saving}
                >
                  {saving ? (
                    <ActivityIndicator color="#fff" />
                  ) : (
                    <Text style={styles.addBtnText}>
                      Thêm vào bữa {MEALS.find((m) => m.key === meal)?.label}
                    </Text>
                  )}
                </TouchableOpacity>
              </>
            ) : (
              <View style={styles.noDataBox}>
                <Ionicons name="alert-circle-outline" size={30} color={Colors.orange} />
                <Text style={styles.noDataText}>
                  Chưa có dữ liệu dinh dưỡng cho món này.{"\n"}Thử một tên tiếng Anh
                  khác nhé.
                </Text>
              </View>
            )}
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: BG,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 20,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#ECE6D8",
  },
  title: {
    fontSize: 20,
    fontWeight: "900",
    color: DARK,
  },
  subtitle: {
    fontSize: 12,
    color: Colors.orange,
    fontWeight: "700",
    marginTop: 2,
    textTransform: "capitalize",
  },
  mealRow: {
    flexDirection: "row",
    gap: 8,
    paddingHorizontal: 20,
    marginTop: 16,
  },
  mealChip: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 12,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#ECE6D8",
    alignItems: "center",
  },
  mealChipActive: {
    backgroundColor: Colors.primary_3,
    borderColor: Colors.primary_3,
  },
  mealChipText: {
    fontSize: 13,
    fontWeight: "700",
    color: MUTED,
  },
  mealChipTextActive: {
    color: "#fff",
  },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginHorizontal: 20,
    marginTop: 14,
    paddingHorizontal: 14,
    height: 46,
    borderRadius: 14,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#ECE6D8",
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: DARK,
    padding: 0,
  },
  hint: {
    fontSize: 11,
    color: MUTED,
    marginTop: 6,
    marginHorizontal: 22,
  },
  errorText: {
    fontSize: 13,
    color: Colors.error,
    textAlign: "center",
    marginTop: 24,
    paddingHorizontal: 30,
  },
  emptyBox: {
    alignItems: "center",
    marginTop: 50,
    paddingHorizontal: 34,
  },
  emptyText: {
    marginTop: 14,
    fontSize: 14,
    color: MUTED,
    textAlign: "center",
    lineHeight: 21,
  },
  byNameBtn: {
    marginTop: 16,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: Colors.primary_2,
  },
  byNameBtnText: {
    color: "#fff",
    fontSize: 13,
    fontWeight: "800",
  },
  foodRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: "#fff",
    borderRadius: 14,
    padding: 12,
    marginHorizontal: 20,
    marginTop: 10,
    borderWidth: 1,
    borderColor: "#ECE6D8",
  },
  foodImage: {
    width: 44,
    height: 44,
    borderRadius: 10,
    backgroundColor: "#F1F0EA",
  },
  foodImagePlaceholder: {
    alignItems: "center",
    justifyContent: "center",
  },
  foodInfo: {
    flex: 1,
  },
  foodName: {
    fontSize: 14,
    fontWeight: "700",
    color: DARK,
    textTransform: "capitalize",
  },
  foodAisle: {
    fontSize: 12,
    color: MUTED,
    marginTop: 2,
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(244,251,250,0.6)",
    alignItems: "center",
    justifyContent: "center",
  },
  sheetBackdrop: {
    flex: 1,
    backgroundColor: "rgba(5,65,66,0.4)",
    justifyContent: "flex-end",
  },
  sheet: {
    backgroundColor: "#fff",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 10,
  },
  sheetHandle: {
    alignSelf: "center",
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: "#E2E5E4",
    marginBottom: 14,
  },
  sheetHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  sheetImage: {
    width: 46,
    height: 46,
    borderRadius: 12,
    backgroundColor: "#F1F0EA",
  },
  sheetTitle: {
    flex: 1,
    fontSize: 17,
    fontWeight: "900",
    color: DARK,
    textTransform: "capitalize",
  },
  sheetLabel: {
    fontSize: 12,
    fontWeight: "700",
    color: MUTED,
    marginTop: 18,
    marginBottom: 8,
  },
  gramRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  gramBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: "#F1F0EA",
    alignItems: "center",
    justifyContent: "center",
  },
  gramInputWrap: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#ECE6D8",
  },
  gramInput: {
    fontSize: 18,
    fontWeight: "800",
    color: DARK,
    textAlign: "center",
    minWidth: 54,
    padding: 0,
  },
  gramUnit: {
    fontSize: 14,
    fontWeight: "700",
    color: MUTED,
  },
  quickRow: {
    flexDirection: "row",
    gap: 8,
    marginTop: 10,
  },
  quickChip: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: "#F4FBFA",
    borderWidth: 1,
    borderColor: "#ECE6D8",
    alignItems: "center",
  },
  quickChipActive: {
    backgroundColor: Colors.primary_2,
    borderColor: Colors.primary_2,
  },
  quickChipText: {
    fontSize: 12,
    fontWeight: "700",
    color: MUTED,
  },
  quickChipTextActive: {
    color: "#fff",
  },
  macroRow: {
    flexDirection: "row",
    gap: 8,
    marginTop: 18,
  },
  macroCol: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: "#F4FBFA",
  },
  macroValue: {
    fontSize: 17,
    fontWeight: "900",
  },
  macroLabel: {
    fontSize: 11,
    color: MUTED,
    fontWeight: "600",
    marginTop: 2,
  },
  addBtn: {
    marginTop: 18,
    height: 50,
    borderRadius: 14,
    backgroundColor: Colors.primary_3,
    alignItems: "center",
    justifyContent: "center",
  },
  addBtnDisabled: {
    opacity: 0.5,
  },
  addBtnText: {
    color: "#fff",
    fontSize: 15,
    fontWeight: "800",
  },
  noDataBox: {
    alignItems: "center",
    paddingVertical: 26,
    paddingHorizontal: 20,
  },
  noDataText: {
    marginTop: 10,
    fontSize: 13,
    color: MUTED,
    textAlign: "center",
    lineHeight: 20,
  },
});

export default FoodSearchScreen;
