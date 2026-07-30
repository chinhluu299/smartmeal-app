import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import { useDispatch } from "react-redux";
import { Ionicons } from "@expo/vector-icons";
import Toast from "react-native-toast-message";
import { Colors, Theme } from "../../resources/Colors";
import authApi from "../../api/authApi";
import ActivityIndicatorLoadingPage from "../../components/ActivityIndicatorLoadingPage";

const LoginScreen = () => {
  const navigation = useNavigation();
  const dispatch = useDispatch();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isBusy, setIsBusy] = useState(false);

  const handleLogin = async () => {
    if (!email || !password) {
      Toast.show({ type: "error", text1: "Vui lòng nhập email và mật khẩu" });
      return;
    }
    setIsBusy(true);
    try {
      const res = await authApi.login({ email: email.trim(), password });
      if (res.data?.success) {
        const user = res.data.data;
        dispatch({ type: "UPDATE_USER", payload: user });
        // User đã hoàn tất survey -> vào app; chưa thì làm survey trước.
        if (user.first_login === false) {
          navigation.reset({ index: 0, routes: [{ name: "MainScreen" }] });
        } else {
          navigation.replace("Survey");
        }
      } else {
        Toast.show({
          type: "error",
          text1: res.data?.message || "Đăng nhập thất bại",
        });
      }
    } catch (e) {
      Toast.show({ type: "error", text1: "Không kết nối được máy chủ" });
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      style={styles.container}
    >
      <ActivityIndicatorLoadingPage type={1} isBusy={isBusy} />
      <View style={styles.header}>
        <Text style={styles.title}>Welcome back</Text>
        <Text style={styles.subtitle}>Sign in to continue</Text>
      </View>

      <View style={styles.form}>
        <View style={styles.inputBox}>
          <Ionicons name="mail-outline" size={18} color={Theme.muted} />
          <TextInput
            placeholder="Email"
            placeholderTextColor={Theme.muted}
            value={email}
            onChangeText={setEmail}
            style={styles.input}
            autoCapitalize="none"
            keyboardType="email-address"
          />
        </View>

        <View style={styles.inputBox}>
          <Ionicons name="lock-closed-outline" size={18} color={Theme.muted} />
          <TextInput
            placeholder="Password"
            placeholderTextColor={Theme.muted}
            value={password}
            onChangeText={setPassword}
            style={styles.input}
            secureTextEntry
          />
        </View>

        <TouchableOpacity
          style={styles.btn}
          onPress={handleLogin}
          disabled={isBusy}
        >
          <Text style={styles.btnText}>Sign in</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.linkRow}
          onPress={() => navigation.navigate("Register")}
        >
          <Text style={styles.linkText}>
            Don't have an account?{" "}
            <Text style={{ color: Colors.primary_2, fontWeight: "700" }}>
              Sign up
            </Text>
          </Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Theme.bg,
    paddingHorizontal: 24,
    justifyContent: "center",
  },
  header: {
    marginBottom: 30,
  },
  title: {
    fontSize: 28,
    fontWeight: "800",
    color: Theme.text,
  },
  subtitle: {
    fontSize: 14,
    color: Theme.muted,
    marginTop: 6,
  },
  form: {
    gap: 14,
  },
  inputBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: Theme.card,
    borderWidth: 1,
    borderColor: Theme.border,
    borderRadius: 12,
    paddingHorizontal: 14,
  },
  input: {
    flex: 1,
    fontSize: 14,
    paddingVertical: 14,
    color: Theme.text,
  },
  btn: {
    marginTop: 10,
    backgroundColor: Colors.primary_2,
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: "center",
  },
  btnText: {
    color: "#fff",
    fontWeight: "700",
    fontSize: 15,
  },
  linkRow: {
    marginTop: 18,
    alignItems: "center",
  },
  linkText: {
    color: Theme.muted,
    fontSize: 13,
  },
});

export default LoginScreen;
