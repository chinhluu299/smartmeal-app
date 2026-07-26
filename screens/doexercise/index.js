import React, { useState, useEffect, useRef } from "react";
import LottieView from "lottie-react-native";
import {
  TouchableOpacity,
  View,
  Text,
  Image,
  Modal,
  Pressable,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { styles } from "./style";
import { FontAwesome5, Ionicons, MaterialIcons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import Toast from "react-native-toast-message";
import { getExerciseImageUrl } from "../../api/exerciseApi";

const DoExerciseScreen = ({ route }) => {
  const { data } = route.params;
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const confettiRef = useRef(null);
  const [content, setContent] = useState(data);
  const [sets, setSets] = useState(data[0].sets);
  const [selected, setSelected] = useState(0);
  const [setSelect, setSetSelect] = useState(0);
  const [infoModalVisible, setInfoModalVisible] = useState(false);
  const [started, setStarted] = useState(false);
  const [reps, setReps] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const [intervalId, setIntervalId] = useState(null);
  const [completed, setCompleted] = useState(false);

  useEffect(() => {
    setContent(data);
    setSelected(0);
    const current = data[0];
    setSets(current.sets);
  }, []);

  useEffect(() => {
    const current = content[selected];
    setSets(current.sets);
    setSetSelect(0);
  }, [selected]);

  const triggerConfetti = () => {
    confettiRef.current?.reset();
    confettiRef.current?.play();
  };
  const countDownSecond = () => {
    clearInterval(intervalId);
    setIntervalId(
      setInterval(() => {
        setSeconds((prevTime) => {
          if (prevTime > 0) {
            return prevTime - 1;
          } else {
            clearInterval(intervalId);
            return 0;
          }
        });
      }, 1000)
    );
  };
  const endHandler = () => {
    navigation.goBack();
  };
  const startHandler = () => {
    setStarted(true);
    setSeconds(sets[setSelect].duration);
    setReps(sets[setSelect].reps);
    countDownSecond();
  };
  const nextHandler = () => {
    if (setSelect < sets.length - 1) {
      setSetSelect(setSelect + 1);
      setStarted(false);
    } else if (selected < data.length - 1) {
      setSelected(selected + 1);
      setStarted(false);
    } else {
      setCompleted(true);
      setTimeout(() => {
        triggerConfetti();
      }, 200);
    }
  };

  const current = content[selected];

  return (
    <View style={[styles.container, { paddingTop: insets.top + 8 }]}>
      <Modal transparent={true} visible={infoModalVisible} animationType="fade">
        <Pressable
          style={styles.modalContainer}
          onPress={() => setInfoModalVisible(false)}
        >
          <Pressable style={styles.modalContent}>
            <Text style={styles.modalTitle}>Details</Text>
            <View style={styles.content_info}>
              <Text style={styles.content_info_title}>Target</Text>
              <Text style={styles.content_info_value}>
                {current.exercise.target}
              </Text>
            </View>
            <View style={styles.content_info}>
              <Text style={styles.content_info_title}>Body part</Text>
              <Text style={styles.content_info_value}>
                {current.exercise.bodyPart}
              </Text>
            </View>
            <View style={styles.content_info}>
              <Text style={styles.content_info_title}>Equipment</Text>
              <Text style={styles.content_info_value}>
                {current.exercise.equipment}
              </Text>
            </View>
            <View style={[styles.content_info, { borderBottomWidth: 0 }]}>
              <Text style={styles.content_info_title}>Secondary</Text>
              <Text style={styles.content_info_value}>
                {current.exercise.secondaryMuscles &&
                  current.exercise.secondaryMuscles.map((v, i) =>
                    i < current.exercise.secondaryMuscles.length - 1
                      ? v + ", "
                      : v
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
          <Ionicons name="close" size={20} color="#054142" />
        </TouchableOpacity>
        <View style={{ flex: 1, alignItems: "center" }}>
          <Text style={styles.headerTitle} numberOfLines={1}>
            {current.exercise.name}
          </Text>
          <Text style={styles.headerSub}>
            Exercise {selected + 1}/{data.length} · Set {setSelect + 1}/
            {sets.length}
          </Text>
        </View>
        <TouchableOpacity
          style={styles.iconBtn}
          onPress={() => setInfoModalVisible(true)}
          activeOpacity={0.7}
        >
          <Ionicons name="information-circle-outline" size={22} color="#054142" />
        </TouchableOpacity>
      </View>

      {/* Ảnh động */}
      <View style={styles.image_card}>
        <Image
          style={styles.image}
          source={{ uri: getExerciseImageUrl(current.exercise.id) }}
          resizeMode="contain"
        />
      </View>

      {/* Khu vực điều khiển */}
      <View style={[styles.bottomArea, { paddingBottom: insets.bottom + 16 }]}>
        {!started ? (
          <TouchableOpacity
            style={styles.startButton}
            onPress={startHandler}
            activeOpacity={0.9}
          >
            <Ionicons name="play" size={20} color="#fff" />
            <Text style={styles.startButtonText}>Start</Text>
          </TouchableOpacity>
        ) : (
          <>
            <View style={styles.counterRow}>
              <View style={styles.counterCard}>
                <FontAwesome5 name="dumbbell" size={20} color="#00A299" />
                <Text style={styles.counterValue}>{reps}</Text>
                <Text style={styles.counterUnit}>reps</Text>
              </View>
              <View style={[styles.counterCard, styles.counterCardDark]}>
                <FontAwesome5 name="clock" size={20} color="#87D1D2" />
                <Text style={[styles.counterValue, { color: "#fff" }]}>
                  {seconds}
                </Text>
                <Text style={[styles.counterUnit, { color: "#9FD9D9" }]}>
                  seconds
                </Text>
              </View>
            </View>
            <TouchableOpacity
              style={styles.nextButton}
              onPress={nextHandler}
              activeOpacity={0.9}
            >
              <Text style={styles.nextButtonText}>Next</Text>
              <MaterialIcons name="navigate-next" size={22} color="#fff" />
            </TouchableOpacity>
          </>
        )}
      </View>

      {completed && (
        <LottieView
          ref={confettiRef}
          source={require("../../assets/congrat2.json")}
          loop={true}
          style={styles.lottie}
          resizeMode="cover"
        />
      )}
      {completed && (
        <View style={styles.congrats_container}>
          <View style={styles.congrats_card}>
            <View style={styles.congrats_icon}>
              <Ionicons name="trophy" size={32} color="#F28322" />
            </View>
            <Text style={styles.congrats_title}>Congratulations!</Text>
            <Text style={styles.congrats_text}>
              You completed your daily exercise. Great job!
            </Text>
            <TouchableOpacity
              style={styles.congrats_btn}
              onPress={endHandler}
              activeOpacity={0.9}
            >
              <Text style={styles.congrats_btn_text}>Continue</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
      <Toast position="bottom" bottomOffset={30} />
    </View>
  );
};

export default DoExerciseScreen;
