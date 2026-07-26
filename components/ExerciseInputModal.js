import React, { useState } from "react";
import {
  Modal,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import { FontAwesome5 } from "@expo/vector-icons";
import { Colors } from "../resources/Colors";

// Nhập số sets (reps + duration) rồi bắt đầu tập ngay với bài tập `data`.
// Không lưu vào danh sách / backend (smartmeal chưa có DB user).
const ExerciseInputModal = ({ visible, onClose, data, setVisible }) => {
  const navigation = useNavigation();

  const [exerciseSets, setExerciseSets] = useState([
    { id: 1, reps: "8", duration: "30" },
  ]);

  const handleAddRow = () => {
    const newRow = {
      id: exerciseSets.length + 1,
      reps: "8",
      duration: "30",
    };
    setExerciseSets([...exerciseSets, newRow]);
  };

  const handleStart = () => {
    const sets = exerciseSets.map((set) => ({
      reps: parseInt(set.reps) || 0,
      duration: parseInt(set.duration) || 0,
    }));
    setVisible(false);
    setExerciseSets([{ id: 1, reps: "8", duration: "30" }]);
    navigation.navigate(
      "DoExercise",
      { data: [{ exercise: data, sets }] },
      { reset: true }
    );
  };

  return (
    <Modal transparent={true} visible={visible} animationType="slide">
      <View style={styles.modalContainer}>
        <View style={styles.modalContent}>
          <Text style={styles.modalTitle}>Set up your workout</Text>
          <ScrollView>
            {exerciseSets.map((row) => (
              <View key={row.id} style={styles.rowContainer}>
                <FontAwesome5 name="dumbbell" style={styles.icon} />
                <TextInput
                  style={styles.rowInput}
                  placeholder="Reps"
                  keyboardType="numeric"
                  value={row.reps}
                  onChangeText={(text) => {
                    const updatedSets = [...exerciseSets];
                    updatedSets.find((r) => r.id === row.id).reps = text;
                    setExerciseSets(updatedSets);
                  }}
                />
                <FontAwesome5 name="clock" style={styles.icon} />
                <TextInput
                  style={styles.rowInput}
                  placeholder="Duration (seconds)"
                  keyboardType="numeric"
                  value={row.duration}
                  onChangeText={(text) => {
                    const updatedSets = [...exerciseSets];
                    updatedSets.find((r) => r.id === row.id).duration = text;
                    setExerciseSets(updatedSets);
                  }}
                />
              </View>
            ))}
          </ScrollView>
          <TouchableOpacity style={styles.addRowButton} onPress={handleAddRow}>
            <Text style={styles.addRowButtonText}>Add Set</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.addButton} onPress={handleStart}>
            <Text style={styles.addButtonText}>Start Workout</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.closeButton}
            onPress={() => {
              setExerciseSets([{ id: 1, reps: "8", duration: "30" }]);
              return onClose();
            }}
          >
            <Text style={styles.closeButtonText}>Close</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

const BORDER = "#E2EEEC";
const MUTED = "#7A8C8A";

const styles = StyleSheet.create({
  modalContainer: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(5, 30, 30, 0.55)",
  },
  modalContent: {
    backgroundColor: "white",
    paddingHorizontal: 20,
    paddingTop: 22,
    paddingBottom: 28,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    width: "100%",
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "800",
    marginBottom: 18,
    color: Colors.primary_3,
  },
  addButton: {
    backgroundColor: Colors.primary_2,
    paddingVertical: 16,
    marginTop: 6,
    alignItems: "center",
    borderRadius: 16,
    shadowColor: Colors.primary_2,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 6,
  },
  addButtonText: {
    color: "white",
    fontWeight: "800",
    fontSize: 16,
  },
  closeButton: {
    marginTop: 14,
    alignItems: "center",
  },
  closeButtonText: {
    color: MUTED,
    fontWeight: "700",
  },
  rowContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  rowInput: {
    flex: 1,
    height: 48,
    backgroundColor: "#F4FBFA",
    borderColor: BORDER,
    borderWidth: 1,
    marginHorizontal: 6,
    paddingHorizontal: 14,
    borderRadius: 12,
    fontSize: 15,
    color: Colors.primary_3,
  },
  addRowButton: {
    backgroundColor: "#E0F2F1",
    paddingVertical: 13,
    marginBottom: 4,
    alignItems: "center",
    marginTop: 14,
    borderRadius: 14,
  },
  addRowButtonText: {
    color: Colors.primary_3,
    fontWeight: "800",
  },
  icon: {
    fontSize: 16,
    color: Colors.primary_2,
    verticalAlign: "middle",
  },
});

export default ExerciseInputModal;
