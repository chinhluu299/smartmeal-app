import React from "react";
import {
  StyleSheet,
  ActivityIndicator,
  View,
  Dimensions,
} from "react-native";
import { Colors } from "../resources/Colors";

const screenWidth = Dimensions.get("window").width;
const screenHeight = Dimensions.get("window").height;

const ActivityIndicatorLoadingPage = ({ isBusy, type }) => {
  if (!isBusy) return null;
  return (
    <View style={styles.container}>
      <View style={type == 1 ? styles.background : styles.background_2} />
      <ActivityIndicator size="large" color={Colors.primary} animating={isBusy} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: "absolute",
    width: screenWidth,
    height: screenHeight,
    zIndex: 10000,
    justifyContent: "center",
    alignItems: "center",
    flex: 1,
  },
  background: {
    position: "absolute",
    width: screenWidth,
    height: screenHeight,
    backgroundColor: "black",
    opacity: 0.75,
  },
  background_2: {
    position: "absolute",
    width: screenWidth,
    height: screenHeight,
    backgroundColor: "#FFF",
  },
});

export default ActivityIndicatorLoadingPage;
