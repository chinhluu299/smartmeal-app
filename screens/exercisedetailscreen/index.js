import React, { useState, useEffect } from "react";
import {
  TouchableOpacity,
  View,
  Text,
  Image,
  ScrollView,
  Modal,
  Pressable,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { styles } from "./style";
import { FontAwesome, Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { getExerciseImageUrl } from "../../api/exerciseApi";
import Toast from "react-native-toast-message";
import ExerciseInputModal from "../../components/ExerciseInputModal";
import * as Speech from "expo-speech";

const Chip = ({ icon, label, value }) => (
  <View style={styles.chip}>
    <Ionicons name={icon} size={14} color="#00A299" />
    <View style={{ marginLeft: 8 }}>
      <Text style={styles.chipLabel}>{label}</Text>
      <Text style={styles.chipValue} numberOfLines={1}>
        {value || "-"}
      </Text>
    </View>
  </View>
);

const ExerciseDetailScreen = ({ route }) => {
  const { data } = route.params;
  const [isModalVisible, setModalVisible] = useState(false);
  const [infoModalVisible, setInfoModalVisible] = useState(false);
  const [content, setContent] = useState({});
  const [instructions, setInstruction] = useState("");
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const [busy, setBusy] = useState(false);
  const [abortController, setAbortController] = useState(null);

  useEffect(() => {
    setContent(data);
  }, []);

  const speak = async () => {
    const controller = new AbortController();
    setAbortController(controller);
    const { signal } = controller;

    if (!busy) {
      setBusy(true);
      var thingToSay = "";
      let index = -1;
      for (var value of content.instructions) {
        if (signal.aborted) {
          break;
        }
        index++;
        thingToSay = `Step ${index + 1}`;
        thingToSay += value;
        setInstruction(`Step ${index + 1}: ` + value);
        await new Promise((resolve) => {
          Speech.speak(thingToSay, {
            onDone: () => {
              setTimeout(() => {
                resolve();
              }, 1000); // Dừng 1 giây sau khi đọc xong trước khi tiếp tục
            },
          });
        });
      }
      setInstruction("");
      setBusy(false);
    }
  };

  const stopSpeaking = () => {
    Speech.stop();
    if (abortController) {
      abortController.abort();
    }
    setBusy(false);
    setInstruction("");
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top + 8 }]}>
      {/* Modal thông tin chi tiết */}
      <Modal transparent={true} visible={infoModalVisible} animationType="fade">
        <Pressable
          style={styles.modalContainer}
          onPress={() => setInfoModalVisible(false)}
        >
          <Pressable style={styles.modalContent}>
            <Text style={styles.modalTitle}>Details</Text>
            <View style={styles.content_info}>
              <Text style={styles.content_info_title}>Target</Text>
              <Text style={styles.content_info_value}>{content.target}</Text>
            </View>
            <View style={styles.content_info}>
              <Text style={styles.content_info_title}>Body part</Text>
              <Text style={styles.content_info_value}>{content.bodyPart}</Text>
            </View>
            <View style={styles.content_info}>
              <Text style={styles.content_info_title}>Equipment</Text>
              <Text style={styles.content_info_value}>{content.equipment}</Text>
            </View>
            <View style={[styles.content_info, { borderBottomWidth: 0 }]}>
              <Text style={styles.content_info_title}>Secondary</Text>
              <Text style={styles.content_info_value}>
                {content.secondaryMuscles &&
                  content.secondaryMuscles.map((v, i) =>
                    i < content.secondaryMuscles.length - 1 ? v + ", " : v
                  )}
              </Text>
            </View>
          </Pressable>
        </Pressable>
      </Modal>

      {/* Header */}
      <View style={styles.actionBar}>
        <TouchableOpacity
          style={styles.iconBtn}
          onPress={() => navigation.goBack()}
          activeOpacity={0.7}
        >
          <Ionicons name="arrow-back" size={20} color="#054142" />
        </TouchableOpacity>
        <Text style={styles.headerTitle} numberOfLines={1}>
          {content.name}
        </Text>
        <TouchableOpacity
          style={styles.iconBtn}
          onPress={() => setInfoModalVisible(true)}
          activeOpacity={0.7}
        >
          <Ionicons name="information-circle-outline" size={22} color="#054142" />
        </TouchableOpacity>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 160 }}
      >
        {/* Ảnh động bài tập */}
        <View style={styles.image_card}>
          <Image
            style={styles.image}
            source={{ uri: getExerciseImageUrl(content.id) }}
            resizeMode="contain"
          />
        </View>

        {/* Chips thông tin nhanh */}
        <View style={styles.chipsRow}>
          <Chip icon="body-outline" label="BODY PART" value={content.bodyPart} />
          <Chip icon="locate-outline" label="TARGET" value={content.target} />
        </View>
        <View style={styles.chipsRow}>
          <Chip
            icon="barbell-outline"
            label="EQUIPMENT"
            value={content.equipment}
          />
        </View>

        {/* Hướng dẫn đang đọc */}
        {instructions ? (
          <View style={styles.instructionCard}>
            <Text style={styles.instructionLabel}>NOW READING</Text>
            <Text style={styles.instructionText}>{instructions}</Text>
          </View>
        ) : (
          <View style={styles.hintCard}>
            <Ionicons name="volume-high-outline" size={18} color="#00A299" />
            <Text style={styles.hintText}>
              Tap “Instructions” to hear step-by-step guidance.
            </Text>
          </View>
        )}
      </ScrollView>

      {/* Thanh hành động dưới */}
      <View style={[styles.bottomBar, { paddingBottom: insets.bottom + 14 }]}>
        <TouchableOpacity
          style={styles.secondaryBtn}
          onPress={!busy ? speak : stopSpeaking}
          activeOpacity={0.85}
        >
          <FontAwesome name={!busy ? "play" : "pause"} size={14} color="#054142" />
          <Text style={styles.secondaryBtnText}>Instructions</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.primaryBtn}
          onPress={() => setModalVisible(true)}
          activeOpacity={0.9}
        >
          <Ionicons name="add" size={20} color="#fff" />
          <Text style={styles.primaryBtnText}>Start workout</Text>
        </TouchableOpacity>
      </View>

      <ExerciseInputModal
        visible={isModalVisible}
        setVisible={setModalVisible}
        onClose={() => setModalVisible(false)}
        data={content}
      />

      <Toast position="bottom" bottomOffset={90} />
    </View>
  );
};

export default ExerciseDetailScreen;
