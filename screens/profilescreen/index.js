import React from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { useDispatch, useSelector } from "react-redux";
import { useNavigation } from "@react-navigation/native";
import { Colors } from "../../resources/Colors";

const ProfileScreen = () => {
  const navigation = useNavigation();
  const dispatch = useDispatch();
  const user = useSelector((state) => state.rootReducer.user);

  const handleLogout = () => {
    dispatch({ type: "CLEAR_USER" });
    dispatch({ type: "LOGOUT" });
    navigation.reset({ index: 0, routes: [{ name: "Login" }] });
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Profile</Text>

      <View style={styles.card}>
        <Text style={styles.label}>Name</Text>
        <Text style={styles.value}>{user?.name || "—"}</Text>

        <View style={styles.divider} />

        <Text style={styles.label}>Email</Text>
        <Text style={styles.value}>{user?.email || "—"}</Text>
      </View>

      {user?.tdee ? (
        <View style={styles.card}>
          <View style={styles.row}>
            <View style={styles.col}>
              <Text style={styles.label}>Height</Text>
              <Text style={styles.value}>
                {user.height ? `${user.height} cm` : "—"}
              </Text>
            </View>
            <View style={styles.col}>
              <Text style={styles.label}>Weight</Text>
              <Text style={styles.value}>
                {user.current_weight || user.weight
                  ? `${user.current_weight || user.weight} kg`
                  : "—"}
              </Text>
            </View>
            <View style={styles.col}>
              <Text style={styles.label}>Age</Text>
              <Text style={styles.value}>{user.age ? `${user.age}` : "—"}</Text>
            </View>
          </View>

          <View style={styles.divider} />

          <View style={styles.row}>
            <View style={styles.col}>
              <Text style={styles.label}>Goal</Text>
              <Text style={styles.value}>{user.goal || "—"}</Text>
            </View>
            <View style={styles.col}>
              <Text style={styles.label}>Daily Energy</Text>
              <Text style={[styles.value, { color: Colors.primary_2, fontWeight: "800" }]}>
                {user.tdee} kcal
              </Text>
            </View>
          </View>

          <TouchableOpacity
            style={styles.retakeBtn}
            onPress={() => navigation.navigate("Survey")}
          >
            <Text style={styles.retakeText}>Retake survey</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
        <Text style={styles.logoutText}>Log out</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
    padding: 20,
    paddingTop: 70,
  },
  title: {
    fontSize: 22,
    fontWeight: "800",
    color: Colors.primary_3,
    marginBottom: 20,
  },
  card: {
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 18,
    marginBottom: 16,
  },
  row: {
    flexDirection: "row",
  },
  col: {
    flex: 1,
  },
  retakeBtn: {
    marginTop: 16,
    alignSelf: "flex-start",
  },
  retakeText: {
    color: Colors.primary_2,
    fontWeight: "700",
    fontSize: 13,
  },
  label: {
    fontSize: 12,
    color: Colors.light_gray_2,
    fontWeight: "600",
  },
  value: {
    fontSize: 15,
    color: Colors.black,
    marginTop: 4,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.light_gray,
    marginVertical: 14,
  },
  logoutBtn: {
    marginTop: 30,
    backgroundColor: Colors.error,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
  },
  logoutText: {
    color: "#fff",
    fontWeight: "700",
  },
});

export default ProfileScreen;
