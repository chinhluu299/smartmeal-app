import React, { useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  TextInput,
  FlatList,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { styles } from "./style";
import { ExerciseColletionsBodyPart } from "../../static/ExerciseCollections";
import ExerciseCollectionItem from "../../components/ExerciseCollectionItem";
import { useNavigation } from "@react-navigation/native";
import { useSelector } from "react-redux";
import exerciseApi, { getExerciseImageUrl } from "../../api/exerciseApi";
import { Ionicons } from "@expo/vector-icons";
import ActivityIndicatorLoadingPage from "../../components/ActivityIndicatorLoadingPage";
import Toast from "react-native-toast-message";

const ExerciseScreen = () => {
  const data = ExerciseColletionsBodyPart;
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const hasSchedule = useSelector(
    (state) => (state.rootReducer.user?.workout_schedule?.sessions || []).length > 0
  );
  const [filteredData, setFilteredData] = useState([]);
  const [searchText, setSearchText] = useState("");
  const [search, setSearch] = useState(false);
  const [isBusy, setIsBusy] = useState(false);

  const handleSearch = async () => {
    const keyword = searchText.trim();
    if (!keyword) return;
    setIsBusy(true);
    try {
      const response = await exerciseApi.getExercisesByName(keyword);
      if (response.data.success && response.data.data.length > 0) {
        setFilteredData(response.data.data);
        setSearch(true);
      } else {
        setSearch(false);
        setFilteredData([]);
        Toast.show({ type: "info", text1: "No exercises found" });
      }
    } catch (error) {
      setFilteredData([]);
      Toast.show({ type: "error", text1: error.message });
    }
    setIsBusy(false);
  };

  const clearSearch = () => {
    setSearch(false);
    setSearchText("");
    setFilteredData([]);
  };

  const onPressHandleSearchItem = (item) => {
    navigation.navigate("ExerciseDetail", { data: item }, { reset: true });
  };
  const onPressHandle = (title) => {
    navigation.navigate("ExerciseList", { title: title }, { reset: true });
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top + 8 }]}>
      <ActivityIndicatorLoadingPage type={1} isBusy={isBusy} />

      {/* Header */}
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle}>Workout</Text>
          <Text style={styles.headerSub}>
            {search ? "Search results" : "Pick a muscle group to train"}
          </Text>
        </View>
        {/* <TouchableOpacity
          style={styles.headerIcon}
          activeOpacity={0.7}
          onPress={() => navigation.goBack()}
        >
          <Ionicons name="close" size={20} color="#054142" />
        </TouchableOpacity> */}
      </View>

      {/* Search bar */}
      <View style={styles.searchBar}>
        <Ionicons name="search" size={18} color="#7A8C8A" />
        <TextInput
          style={styles.searchInput}
          placeholder="Search exercises (e.g. push up)"
          placeholderTextColor="#9DB2B0"
          value={searchText}
          onChangeText={setSearchText}
          returnKeyType="search"
          onSubmitEditing={handleSearch}
        />
        {searchText.length > 0 ? (
          <TouchableOpacity onPress={clearSearch} hitSlop={10}>
            <Ionicons name="close-circle" size={18} color="#B7C9C7" />
          </TouchableOpacity>
        ) : null}
      </View>

      {!search && hasSchedule && (
        <TouchableOpacity
          style={[styles.planBanner, { backgroundColor: "#054142" }]}
          activeOpacity={0.9}
          onPress={() => navigation.navigate("WorkoutSchedule")}
        >
          <View style={styles.planBannerIcon}>
            <Ionicons name="calendar" size={20} color="#fff" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.planBannerTitle}>Lịch tập tuần của bạn</Text>
            <Text style={styles.planBannerSub}>
              Xem buổi hôm nay & đánh dấu đã tập
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#fff" />
        </TouchableOpacity>
      )}

      {!search && (
        <TouchableOpacity
          style={styles.planBanner}
          activeOpacity={0.9}
          onPress={() => navigation.navigate("WorkoutPlan")}
        >
          <View style={styles.planBannerIcon}>
            <Ionicons name="sparkles" size={20} color="#fff" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.planBannerTitle}>
              {hasSchedule ? "Tạo lại giáo án" : "Gợi ý giáo án cho bạn"}
            </Text>
            <Text style={styles.planBannerSub}>
              Dựa trên chỉ số cơ thể & mục tiêu của bạn
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#fff" />
        </TouchableOpacity>
      )}

      {search ? (
        <View style={styles.resultHeaderRow}>
          <TouchableOpacity
            style={styles.backChip}
            onPress={clearSearch}
            activeOpacity={0.8}
          >
            <Ionicons name="arrow-back" size={16} color="#054142" />
            <Text style={styles.backChipText}>Categories</Text>
          </TouchableOpacity>
          <Text style={styles.resultCount}>
            {filteredData.length} found
          </Text>
        </View>
      ) : null}

      {filteredData.length > 0 && search ? (
        <FlatList
          style={styles.list}
          contentContainerStyle={styles.listContent}
          data={filteredData}
          keyExtractor={(item) => item.id}
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => (
            <ExerciseCollectionItem
              image={{ uri: getExerciseImageUrl(item.id, 180) }}
              title={item.name}
              type={2}
              press={() => onPressHandleSearchItem(item)}
            />
          )}
        />
      ) : (
        <FlatList
          style={styles.list}
          contentContainerStyle={styles.gridContent}
          data={data}
          numColumns={2}
          keyExtractor={(item) => item.id.toString()}
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => (
            <ExerciseCollectionItem
              image={item.image}
              title={item.title}
              press={() => onPressHandle(item.title)}
            />
          )}
        />
      )}
      <Toast position="top" topOffset={insets.top + 10} style={{ zIndex: 1000 }} />
    </View>
  );
};

export default ExerciseScreen;
