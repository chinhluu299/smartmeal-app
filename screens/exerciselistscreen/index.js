import React, { useState, useEffect } from "react";
import { View, Text, TouchableOpacity, FlatList } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { styles } from "./style";
import ExerciseCollectionItem from "../../components/ExerciseCollectionItem";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import ActivityIndicatorLoadingPage from "../../components/ActivityIndicatorLoadingPage";
import exerciseApi, { getExerciseImageUrl } from "../../api/exerciseApi";
import Toast from "react-native-toast-message";

const ExerciseListScreen = ({ route }) => {
  const { title } = route.params;
  const [data, setData] = useState([]);
  const [isBusy, setIsBusy] = useState(false);
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();

  useEffect(() => {
    const fetchData = async () => {
      setIsBusy(true);
      try {
        var result = await exerciseApi.getExercisesByBodyPart(
          title.toLowerCase()
        );
        if (result.status == 200) {
          var content = result.data;
          if (content.success) {
            setData(content.data);
          }
        }
        setIsBusy(false);
      } catch (error) {
        setIsBusy(false);
        Toast.show({
          type: "error",
          text1: error.message,
        });
      }
    };

    fetchData();
  }, []);

  const onPressHandle = (item) => {
    navigation.navigate("ExerciseDetail", { data: item }, { reset: true });
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top + 8 }]}>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => navigation.goBack()}
          activeOpacity={0.7}
        >
          <Ionicons name="arrow-back" size={20} color="#054142" />
        </TouchableOpacity>
        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text style={styles.kicker}>MUSCLE GROUP</Text>
          <Text style={styles.title}>{title}</Text>
        </View>
        {!isBusy && data.length > 0 ? (
          <Text style={styles.countBadge}>{data.length}</Text>
        ) : null}
      </View>

      <ActivityIndicatorLoadingPage type={1} isBusy={isBusy} />

      {!isBusy && data.length === 0 ? (
        <View style={styles.empty}>
          <Ionicons name="barbell-outline" size={40} color="#B7C9C7" />
          <Text style={styles.emptyText}>No exercises available</Text>
        </View>
      ) : null}

      {!isBusy && (
        <FlatList
          style={styles.list}
          contentContainerStyle={styles.listContent}
          data={data}
          keyExtractor={(item) => item.id}
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => (
            <ExerciseCollectionItem
              image={{ uri: getExerciseImageUrl(item.id, 180) }}
              title={item.name}
              type={2}
              press={() => onPressHandle(item)}
            />
          )}
        />
      )}
      <Toast position="bottom" bottomOffset={30} />
    </View>
  );
};

export default ExerciseListScreen;
