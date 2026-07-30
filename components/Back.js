import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { StyleSheet, TouchableOpacity } from "react-native";
import { Theme } from "../resources/Colors";

const Back = ({ backEvent }) => {
  return (
    <TouchableOpacity style={styles.back_control} onPress={backEvent}>
      <Ionicons name="arrow-back" style={styles.back_control_icon} />
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  back_control: {
    position: "absolute",
    width: 40,
    height: 40,
    backgroundColor: Theme.card,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 50,
    top: 50,
    left: 20,
    borderWidth: 1,
    borderColor: Theme.border,
  },
  back_control_icon: {
    fontSize: 20,
    fontWeight: "800",
    color: Theme.text,
  },
});

export default Back;
