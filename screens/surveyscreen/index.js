import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { useDispatch, useSelector } from "react-redux";
import { Colors } from "../../resources/Colors";
import { styles } from "./style";
import macroApi from "../../api/macroApi";
import ActivityIndicatorLoadingPage from "../../components/ActivityIndicatorLoadingPage";
import {
  calculateTdeeLocal,
  calculateMacrosLocal,
} from "../../utils/nutrition";

// Survey questions: collects body metrics + goal (same flow as Nutrition-Warrior).
// "input" questions expect a numeric value, "choice" questions a single selection.
const surveys = [
  { key: "sex", question: "What is your sex?", type: "choice", answers: ["Male", "Female"] },
  { key: "age", question: "How old are you?", type: "input", unit: "years" },
  { key: "height", question: "What is your height?", type: "input", unit: "cm" },
  { key: "weight", question: "What is your weight?", type: "input", unit: "kg" },
  {
    key: "activity",
    question: "How active are you?",
    type: "choice",
    answers: ["Less Active", "Not Sure", "More Active"],
  },
  { key: "overweight", question: "Are you overweight?", type: "choice", answers: ["Yes", "No"] },
  {
    key: "goal",
    question: "What is your goal?",
    type: "choice",
    answers: ["Lose Fat", "Gain Muscle", "Maintain"],
  },
];

// Giá trị mặc định (đề xuất) cho phần tinh chỉnh macro — bám theo range của
// Nutrition Warrior, chọn mốc "khuyến nghị" ở giữa.
const DEFAULTS = {
  proteinPerKgLose: 2.2, // Lose Fat cần đạm cao hơn để giữ cơ
  proteinPerKgOther: 1.8,
  proteinForOverweight: 120, // g/ngày (cố định cho người thừa cân)
  deficit: 10,
  surplus: 10,
  fat: 25,
};

const SurveyScreen = () => {
  const navigation = useNavigation();
  const dispatch = useDispatch();
  const user = useSelector((state) => state.rootReducer.user);

  // phase: "questions" -> "tune" (tinh chỉnh macro) -> "result"
  const [phase, setPhase] = useState("questions");
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState({});
  const [tdee, setTdee] = useState(null);
  const [macros, setMacros] = useState(null);
  const [isBusy, setIsBusy] = useState(false);

  // Tham số tinh chỉnh macro (thu thập ở phase "tune", truyền lên backend).
  const [proteinPerKg, setProteinPerKg] = useState(DEFAULTS.proteinPerKgOther);
  const [proteinForOverweight, setProteinForOverweight] = useState(
    DEFAULTS.proteinForOverweight
  );
  const [deficitPct, setDeficitPct] = useState(DEFAULTS.deficit);
  const [surplusPct, setSurplusPct] = useState(DEFAULTS.surplus);
  const [fatPct, setFatPct] = useState(DEFAULTS.fat);

  const current = surveys[step];
  const currentAnswer = current ? answers[current.key] : null;
  const isAnswered =
    current?.type === "input"
      ? currentAnswer != null && String(currentAnswer).length > 0
      : currentAnswer != null && currentAnswer !== "";

  const isOverweight = answers.overweight === "Yes";
  const isLose = answers.goal === "Lose Fat";
  const isGain = answers.goal === "Gain Muscle";

  const setAnswer = (value) => {
    setAnswers((prev) => ({ ...prev, [current.key]: value }));
  };

  const handleNumeric = (text) => {
    setAnswer(text.replace(/[^0-9]/g, ""));
  };

  // Bước 1: tính TDEE rồi chuyển sang phase tinh chỉnh macro.
  const goToTune = async () => {
    setIsBusy(true);
    let result;
    try {
      const res = await macroApi.getTdeeMethod1({
        gender: answers.sex,
        height: answers.height,
        weight: answers.weight,
        activity_level: answers.activity,
      });
      result = res.data.tdee;
    } catch (e) {
      // Backend không sẵn sàng -> tính tại chỗ với cùng công thức.
      result = calculateTdeeLocal(answers);
    }
    setTdee(result);
    // Đặt lại giá trị đề xuất theo mục tiêu đã chọn.
    setProteinPerKg(
      answers.goal === "Lose Fat"
        ? DEFAULTS.proteinPerKgLose
        : DEFAULTS.proteinPerKgOther
    );
    setProteinForOverweight(DEFAULTS.proteinForOverweight);
    setDeficitPct(DEFAULTS.deficit);
    setSurplusPct(DEFAULTS.surplus);
    setFatPct(DEFAULTS.fat);
    setIsBusy(false);
    setPhase("tune");
  };

  // Xem trước macro theo tham số hiện tại (đồng bộ, khớp công thức backend).
  const preview = calculateMacrosLocal({
    goal: answers.goal,
    weight: answers.weight,
    tdee: tdee || 0,
    overweight: isOverweight,
    dailyProteinPerKg: proteinPerKg,
    dailyProteinForOverweight: proteinForOverweight,
    dailyFatPercentage: fatPct,
    deficitPercentage: deficitPct,
    surplusPercentage: surplusPct,
  });

  // Các thẻ tinh chỉnh hiện ra tuỳ mục tiêu + tình trạng thừa cân (giống NW).
  const tuneFields = [
    isOverweight
      ? {
          key: "proteinForOverweight",
          label: "Protein / day",
          unit: "g",
          help: "Fixed daily protein target — recommended when body weight is higher.",
          options: [100, 120, 140, 160],
          value: proteinForOverweight,
          set: setProteinForOverweight,
        }
      : {
          key: "proteinPerKg",
          label: "Protein / kg",
          unit: "g",
          help: "Grams of protein per kg of body weight. Higher helps retain muscle.",
          options: isLose ? [1.8, 2.2, 2.7] : [1.6, 1.8, 2.2],
          value: proteinPerKg,
          set: setProteinPerKg,
        },
    ...(isLose
      ? [
          {
            key: "deficit",
            label: "Calorie deficit",
            unit: "%",
            help: "Calories cut below maintenance to lose fat at a steady pace.",
            options: [5, 10, 15],
            value: deficitPct,
            set: setDeficitPct,
          },
        ]
      : []),
    ...(isGain
      ? [
          {
            key: "surplus",
            label: "Calorie surplus",
            unit: "%",
            help: "Calories added above maintenance to support muscle gain.",
            options: [5, 10, 15],
            value: surplusPct,
            set: setSurplusPct,
          },
        ]
      : []),
    {
      key: "fat",
      label: "Fat",
      unit: "%",
      help: "Share of calories from fat. The remainder is allocated to carbs.",
      options: [20, 25, 30],
      value: fatPct,
      set: setFatPct,
    },
  ];

  // Bước 2: tính macro cuối cùng (có tham số) + lưu.
  const saveTargets = async () => {
    setIsBusy(true);
    const overweight = isOverweight;
    const macroPayload = {
      goal: answers.goal,
      weight: parseFloat(answers.weight) || 0,
      tdee,
      overweight,
      daily_protein_per_kg: proteinPerKg,
      daily_protein_for_overweight_people: proteinForOverweight,
      daily_fat_percentage: fatPct,
      deficit_percentage: deficitPct,
      surplus_percentage: surplusPct,
    };
    let m;
    try {
      const res = await macroApi.calculateMacros(macroPayload);
      m = res.data;
    } catch (e) {
      m = calculateMacrosLocal({
        goal: answers.goal,
        weight: answers.weight,
        tdee,
        overweight,
        dailyProteinPerKg: proteinPerKg,
        dailyProteinForOverweight: proteinForOverweight,
        dailyFatPercentage: fatPct,
        deficitPercentage: deficitPct,
        surplusPercentage: surplusPct,
      });
    }

    const goals = {
      tdee: Math.round(tdee),
      goal: answers.goal,
      age: parseInt(answers.age) || null,
      current_weight: parseFloat(answers.weight) || 0,
      height: parseFloat(answers.height) || 0,
      caloric_intake_goal: Math.round(m.caloric_intake_goal || 0),
      daily_protein_goal: Math.round(m.daily_protein_goal || 0),
      daily_carb_goal: Math.round(m.daily_carb_goal || 0),
      daily_fat_goal: Math.round(m.daily_fat_goal || 0),
    };
    setMacros(goals);

    // Lưu vào redux để các màn khác dùng ngay.
    dispatch({
      type: "UPDATE_USER",
      payload: { ...answers, ...goals, first_login: false },
    });

    // Lưu lên backend cho bền vững (nếu đã có id).
    if (user?.id) {
      try {
        await macroApi.updateExpenditure(user.id, goals);
      } catch (e) {
        // Không chặn luồng nếu backend lỗi; dữ liệu vẫn có trong redux.
      }
    }

    setIsBusy(false);
    setPhase("result");
  };

  const handleNext = () => {
    if (!isAnswered) return;
    if (step < surveys.length - 1) setStep(step + 1);
    else goToTune();
  };

  const handleBack = () => {
    if (step > 0) setStep(step - 1);
  };

  const goToApp = () => {
    navigation.reset({ index: 0, routes: [{ name: "MainScreen" }] });
  };

  const progressFilled = phase === "questions" ? step : surveys.length;

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      style={styles.container}
    >
      <ActivityIndicatorLoadingPage type={1} isBusy={isBusy} />

      {/* progress segments */}
      <View style={styles.progress}>
        {surveys.map((_, index) => (
          <View
            key={index}
            style={index <= progressFilled ? styles.step_active : styles.step_nonactive}
          />
        ))}
      </View>

      {phase === "questions" && (
        <View style={styles.body}>
          <Text style={styles.stepLabel}>
            STEP {step + 1} / {surveys.length}
          </Text>
          <Text style={styles.question}>{current.question}</Text>

          {current.type === "choice" ? (
            current.answers.map((option) => {
              const active = currentAnswer === option;
              return (
                <TouchableOpacity
                  key={option}
                  style={active ? styles.choice_active : styles.choice}
                  onPress={() => setAnswer(option)}
                  activeOpacity={0.8}
                >
                  <Text
                    style={active ? styles.choiceText_active : styles.choiceText}
                  >
                    {option}
                  </Text>
                </TouchableOpacity>
              );
            })
          ) : (
            <View style={styles.inputRow}>
              <TextInput
                style={styles.input}
                value={currentAnswer ? String(currentAnswer) : ""}
                onChangeText={handleNumeric}
                keyboardType="numeric"
                placeholder={`Enter a number`}
                placeholderTextColor={Colors.light_gray_2}
              />
              <Text style={styles.unit}>{current.unit}</Text>
            </View>
          )}
        </View>
      )}

      {phase === "tune" && (
        <ScrollView
          style={styles.tuneScroll}
          contentContainerStyle={styles.tuneContent}
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.stepLabel}>FINE-TUNE</Text>
          <Text style={styles.question}>Adjust your targets</Text>

          {/* Live preview */}
          <View style={styles.previewCard}>
            <Text style={styles.previewLabel}>DAILY TARGET</Text>
            <Text style={styles.previewCal}>
              {Math.round(preview.caloric_intake_goal)}
              <Text style={styles.previewCalUnit}> kcal</Text>
            </Text>
            <View style={styles.previewMacros}>
              {[
                { label: "Protein", value: preview.daily_protein_goal },
                { label: "Carbs", value: preview.daily_carb_goal },
                { label: "Fat", value: preview.daily_fat_goal },
              ].map((mm) => (
                <View key={mm.label} style={styles.previewMacroCol}>
                  <Text style={styles.previewMacroValue}>
                    {Math.max(0, Math.round(mm.value))}g
                  </Text>
                  <Text style={styles.previewMacroLabel}>{mm.label}</Text>
                </View>
              ))}
            </View>
          </View>

          {tuneFields.map((f) => (
            <View key={f.key} style={styles.tuneCard}>
              <View style={styles.tuneHead}>
                <Text style={styles.tuneLabel}>{f.label}</Text>
                <Text style={styles.tuneValue}>
                  {f.value}
                  {f.unit}
                </Text>
              </View>
              <Text style={styles.tuneHelp}>{f.help}</Text>
              <View style={styles.segmentRow}>
                {f.options.map((opt) => {
                  const active = f.value === opt;
                  return (
                    <TouchableOpacity
                      key={opt}
                      style={[styles.segment, active && styles.segmentActive]}
                      onPress={() => f.set(opt)}
                      activeOpacity={0.8}
                    >
                      <Text
                        style={[
                          styles.segmentText,
                          active && styles.segmentTextActive,
                        ]}
                      >
                        {opt}
                        {f.unit}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          ))}
        </ScrollView>
      )}

      {phase === "result" && macros && (
        <View style={styles.resultWrap}>
          <Text style={styles.resultLabel}>YOUR DAILY TARGETS</Text>
          <Text style={styles.resultValue}>{macros.caloric_intake_goal}</Text>
          <Text style={styles.resultUnit}>kcal / day</Text>

          <View style={styles.resultMacros}>
            {[
              { label: "Protein", value: macros.daily_protein_goal },
              { label: "Carbs", value: macros.daily_carb_goal },
              { label: "Fat", value: macros.daily_fat_goal },
            ].map((mm) => (
              <View key={mm.label} style={styles.resultMacroCol}>
                <Text style={styles.resultMacroValue}>{mm.value}g</Text>
                <Text style={styles.resultMacroLabel}>{mm.label}</Text>
              </View>
            ))}
          </View>

          <Text style={styles.resultNote}>
            TDEE ≈ {Math.round(tdee)} kcal. You can change these anytime from your
            profile.
          </Text>
        </View>
      )}

      {/* bottom buttons */}
      {phase === "questions" && (
        <View style={styles.buttons}>
          <TouchableOpacity
            style={styles.back_button}
            onPress={handleBack}
            activeOpacity={0.8}
          >
            <Ionicons
              name="arrow-back"
              size={20}
              color={step === 0 ? Colors.light_gray_2 : Colors.primary_3}
            />
          </TouchableOpacity>
          <TouchableOpacity
            style={isAnswered ? styles.next_button : styles.next_button_disabled}
            onPress={handleNext}
            disabled={!isAnswered}
            activeOpacity={0.85}
          >
            <Text style={styles.next_text}>
              {step === surveys.length - 1 ? "Continue" : "Next"}
            </Text>
            <Ionicons name="arrow-forward" size={18} color="#fff" />
          </TouchableOpacity>
        </View>
      )}

      {phase === "tune" && (
        <View style={styles.buttons}>
          <TouchableOpacity
            style={styles.back_button}
            onPress={() => setPhase("questions")}
            activeOpacity={0.8}
          >
            <Ionicons name="arrow-back" size={20} color={Colors.primary_3} />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.next_button}
            onPress={saveTargets}
            activeOpacity={0.85}
          >
            <Text style={styles.next_text}>Save targets</Text>
            <Ionicons name="checkmark" size={18} color="#fff" />
          </TouchableOpacity>
        </View>
      )}

      {phase === "result" && (
        <View style={styles.buttons}>
          <TouchableOpacity
            style={styles.next_button}
            onPress={goToApp}
            activeOpacity={0.85}
          >
            <Text style={styles.next_text}>Get Started</Text>
            <Ionicons name="arrow-forward" size={18} color="#fff" />
          </TouchableOpacity>
        </View>
      )}
    </KeyboardAvoidingView>
  );
};

export default SurveyScreen;
