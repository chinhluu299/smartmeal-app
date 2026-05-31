import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { Colors } from "../../resources/Colors";

const EmptyScreen = () => {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Coming soon</Text>
      <Text style={styles.subtitle}>This screen is a placeholder.</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
    justifyContent: "center",
    alignItems: "center",
  },
  title: {
    fontSize: 20,
    fontWeight: "700",
    color: Colors.primary_3,
  },
  subtitle: {
    fontSize: 13,
    color: Colors.light_gray_2,
    marginTop: 6,
  },
});

export default EmptyScreen;
