import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import { useDispatch } from "react-redux";
import Toast from "react-native-toast-message";
import { Colors, Theme } from "../../resources/Colors";
import Back from "../../components/Back";
import authApi from "../../api/authApi";
import ActivityIndicatorLoadingPage from "../../components/ActivityIndicatorLoadingPage";

const RegisterScreen = () => {
  const navigation = useNavigation();
  const dispatch = useDispatch();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isBusy, setIsBusy] = useState(false);

  const handleRegister = async () => {
    if (!name || !email || !password) {
      Toast.show({ type: "error", text1: "Vui lòng điền đầy đủ thông tin" });
      return;
    }
    setIsBusy(true);
    try {
      const res = await authApi.register({
        name: name.trim(),
        email: email.trim(),
        password,
      });
      if (res.data?.success) {
        dispatch({ type: "UPDATE_USER", payload: res.data.data });
        // Tài khoản mới -> làm survey để chốt chỉ số dinh dưỡng.
        navigation.replace("Survey");
      } else {
        Toast.show({
          type: "error",
          text1: res.data?.message || "Đăng ký thất bại",
        });
      }
    } catch (e) {
      Toast.show({ type: "error", text1: "Không kết nối được máy chủ" });
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <View style={styles.container}>
      <ActivityIndicatorLoadingPage type={1} isBusy={isBusy} />
      <Back backEvent={() => navigation.goBack()} />
      <Text style={styles.title}>Create account</Text>

      <View style={styles.form}>
        <TextInput
          placeholder="Full name"
          placeholderTextColor={Theme.muted}
          value={name}
          onChangeText={setName}
          style={styles.input}
        />
        <TextInput
          placeholder="Email"
          placeholderTextColor={Theme.muted}
          value={email}
          onChangeText={setEmail}
          style={styles.input}
          autoCapitalize="none"
          keyboardType="email-address"
        />
        <TextInput
          placeholder="Password"
          placeholderTextColor={Theme.muted}
          value={password}
          onChangeText={setPassword}
          style={styles.input}
          secureTextEntry
        />

        <TouchableOpacity
          style={styles.btn}
          onPress={handleRegister}
          disabled={isBusy}
        >
          <Text style={styles.btnText}>Sign up</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Theme.bg,
    paddingHorizontal: 24,
    paddingTop: 110,
  },
  title: {
    fontSize: 26,
    fontWeight: "800",
    color: Theme.text,
    marginBottom: 24,
  },
  form: {
    gap: 14,
  },
  input: {
    backgroundColor: Theme.card,
    borderWidth: 1,
    borderColor: Theme.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 14,
    fontSize: 14,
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
});

export default RegisterScreen;
