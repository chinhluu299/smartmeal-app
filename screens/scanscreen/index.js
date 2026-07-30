import React, { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Animated,
  Easing,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import Ionicons from "react-native-vector-icons/Ionicons";
import Toast from "react-native-toast-message";
import { Colors } from "../../resources/Colors";
import detectionApi from "../../api/detectionApi";

let CameraView = null;
let useCameraPermissions = null;
try {
  const cam = require("expo-camera");
  CameraView = cam.CameraView;
  useCameraPermissions = cam.useCameraPermissions;
} catch (e) {
  // expo-camera not installed yet
}

// Nạp mềm giống expo-camera: thiếu thư viện thì nút chọn ảnh báo lỗi thay vì
// làm sập cả màn hình.
let ImagePicker = null;
try {
  ImagePicker = require("expo-image-picker");
} catch (e) {
  // expo-image-picker not installed yet
}

const ACCENT = Colors.primary_2;
const DARK = Colors.primary_3;
const BG = "#F4FBFA";

const ScanScreen = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const cameraRef = useRef(null);
  const [permission, requestPermission] = useCameraPermissions
    ? useCameraPermissions()
    : [null, () => {}];

  const [flash, setFlash] = useState("off");
  const [capturing, setCapturing] = useState(false);
  const [picking, setPicking] = useState(false);
  const [frameHeight, setFrameHeight] = useState(0);

  // Đang chụp hoặc đang xử lý ảnh chọn từ máy -> khoá cả hai nút để không chạy
  // hai lượt nhận diện chồng nhau (mỗi lượt đều điều hướng sang màn kết quả).
  const busy = capturing || picking;

  const scanAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (
      useCameraPermissions &&
      permission &&
      !permission.granted &&
      permission.canAskAgain
    ) {
      requestPermission();
    }
  }, [permission]);

  useEffect(() => {
    const scanLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(scanAnim, {
          toValue: 1,
          duration: 2200,
          easing: Easing.inOut(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(scanAnim, {
          toValue: 0,
          duration: 2200,
          easing: Easing.inOut(Easing.cubic),
          useNativeDriver: true,
        }),
      ])
    );
    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1400,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0,
          duration: 1400,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
      ])
    );
    scanLoop.start();
    pulseLoop.start();
    return () => {
      scanLoop.stop();
      pulseLoop.stop();
    };
  }, []);

  // Nhận diện 1 ảnh rồi mở màn kết quả. Dùng chung cho cả ảnh chụp và ảnh chọn
  // từ máy để hai đường đi cho ra đúng một kết quả.
  const runDetection = async (uri, file) => {
    const res = await detectionApi.detectIngredients(uri, file);
    // Thay thế (replace) màn camera bằng màn kết quả thay vì push chồng lên,
    // để back từ kết quả về thẳng trang chủ và không tích tụ nhiều màn scan.
    navigation.replace("ScanResult", {
      imageUri: uri,
      ingredients: res.data?.ingredients || [],
      referenceObject: res.data?.reference_object || null,
    });
  };

  const onShutter = async () => {
    if (!cameraRef.current || busy) return;
    try {
      setCapturing(true);
      const photo = await cameraRef.current.takePictureAsync({
        quality: 0.8,
        skipProcessing: true,
      });
      await runDetection(photo.uri);
    } catch (e) {
      console.warn("Capture/detect failed", e);
      Toast.show({ type: "error", text1: "Không nhận diện được ảnh, thử lại nhé" });
    } finally {
      setCapturing(false);
    }
  };

  const onPickFromGallery = async () => {
    if (busy) return;
    if (!ImagePicker) {
      Toast.show({ type: "error", text1: "Thiếu thư viện expo-image-picker" });
      return;
    }
    try {
      // Android cần quyền đọc thư viện ảnh; iOS dùng PHPicker nên thường không
      // hỏi, `granted` vẫn trả true.
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        Toast.show({
          type: "error",
          text1: "Cần quyền truy cập thư viện ảnh",
          text2: "Bật quyền trong Cài đặt rồi thử lại nhé",
        });
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        quality: 0.8,
        // Backend giải mã bằng cv2.imdecode - KHÔNG đọc được HEIC (định dạng
        // mặc định của ảnh chụp trên iPhone). "compatible" buộc iOS chuyển sang
        // JPEG trước khi trả về; trên Android tuỳ chọn này vô hại.
        preferredAssetRepresentationMode:
          ImagePicker.UIImagePickerPreferredAssetRepresentationMode?.Compatible,
      });
      if (result.canceled) return;

      const asset = result.assets?.[0];
      if (!asset?.uri) return;

      setPicking(true);
      await runDetection(asset.uri, {
        name: asset.fileName || "photo.jpg",
        type: asset.mimeType || "image/jpeg",
      });
    } catch (e) {
      console.warn("Pick/detect failed", e);
      Toast.show({ type: "error", text1: "Không nhận diện được ảnh, thử lại nhé" });
    } finally {
      setPicking(false);
    }
  };

  const renderViewfinderContent = () => {
    if (!CameraView) {
      return (
        <View style={styles.viewfinderFallback}>
          <Ionicons name="camera-outline" size={48} color="#9BB9B7" />
          <Text style={styles.fallbackText}>
            Install expo-camera to enable the live feed
          </Text>
          <Text style={styles.fallbackHint}>npx expo install expo-camera</Text>
        </View>
      );
    }
    if (!permission) {
      return (
        <View style={styles.viewfinderFallback}>
          <ActivityIndicator color={ACCENT} />
        </View>
      );
    }
    if (!permission.granted) {
      return (
        <View style={styles.viewfinderFallback}>
          <Ionicons name="lock-closed-outline" size={40} color="#9BB9B7" />
          <Text style={styles.fallbackText}>Camera permission needed</Text>
          <TouchableOpacity
            onPress={requestPermission}
            style={styles.permBtn}
            activeOpacity={0.85}
          >
            <Text style={styles.permBtnText}>Grant access</Text>
          </TouchableOpacity>
        </View>
      );
    }
    return (
      <CameraView
        ref={cameraRef}
        style={StyleSheet.absoluteFill}
        facing="back"
        enableTorch={flash === "on"}
      />
    );
  };

  const beamTranslate = scanAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, Math.max(0, frameHeight - 4)],
  });
  const beamOpacity = scanAnim.interpolate({
    inputRange: [0, 0.1, 0.9, 1],
    outputRange: [0.2, 1, 1, 0.2],
  });
  const pulseScale = pulseAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.06],
  });
  const pulseOpacity = pulseAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.35, 0],
  });

  return (
    <View style={[styles.container, { paddingTop: insets.top + 8 }]}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.iconBtn}
          activeOpacity={0.7}
        >
          <Ionicons name="chevron-back" size={22} color={DARK} />
        </TouchableOpacity>
        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text style={styles.title}>Scan fridge</Text>
          <Text style={styles.subtitle}>point at the open fridge</Text>
        </View>
        <TouchableOpacity
          onPress={() => setFlash((f) => (f === "on" ? "off" : "on"))}
          style={[
            styles.iconBtn,
            flash === "on" && { backgroundColor: ACCENT, borderColor: ACCENT },
          ]}
          activeOpacity={0.7}
        >
          <Ionicons
            name={flash === "on" ? "flash" : "flash-outline"}
            size={20}
            color={flash === "on" ? "#fff" : DARK}
          />
        </TouchableOpacity>
      </View>

      <View style={styles.viewfinderWrap}>
        <View
          style={styles.frame}
          onLayout={(e) => setFrameHeight(e.nativeEvent.layout.height)}
        >
          <View style={styles.viewfinderInner}>
            {renderViewfinderContent()}

            <Animated.View
              pointerEvents="none"
              style={[
                styles.beam,
                {
                  transform: [{ translateY: beamTranslate }],
                  opacity: beamOpacity,
                },
              ]}
            >
              <LinearGradient
                colors={[
                  "rgba(0,162,153,0)",
                  "rgba(0,162,153,0.6)",
                  "rgba(135,209,210,1)",
                  "rgba(0,162,153,0.6)",
                  "rgba(0,162,153,0)",
                ]}
                start={{ x: 0, y: 0.5 }}
                end={{ x: 1, y: 0.5 }}
                style={styles.beamLine}
              />
              <LinearGradient
                colors={["rgba(0,162,153,0.25)", "rgba(0,162,153,0)"]}
                style={styles.beamGlow}
              />
            </Animated.View>

            <Animated.View
              pointerEvents="none"
              style={[
                styles.pulseRing,
                {
                  transform: [{ scale: pulseScale }],
                  opacity: pulseOpacity,
                },
              ]}
            />
          </View>

          <View style={[styles.corner, styles.cornerTL]} />
          <View style={[styles.corner, styles.cornerTR]} />
          <View style={[styles.corner, styles.cornerBL]} />
          <View style={[styles.corner, styles.cornerBR]} />

          <View style={styles.statusChip}>
            <View style={styles.statusDot} />
            <Text style={styles.statusText}>Scanning…</Text>
          </View>
        </View>
      </View>


      <View style={[styles.controls, { paddingBottom: insets.bottom + 20 }]}>
        <TouchableOpacity
          style={[styles.galleryBtn, busy && styles.btnDisabled]}
          activeOpacity={0.7}
          onPress={onPickFromGallery}
          disabled={busy}
          accessibilityLabel="Chọn ảnh từ máy"
        >
          {picking ? (
            <ActivityIndicator color={ACCENT} />
          ) : (
            <Ionicons name="image-outline" size={22} color={DARK} />
          )}
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.shutterOuter, busy && styles.btnDisabled]}
          activeOpacity={0.85}
          onPress={onShutter}
          disabled={busy}
        >
          <LinearGradient
            colors={[ACCENT, DARK]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.shutterInner}
          >
            {capturing ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Ionicons name="scan" size={26} color="#fff" />
            )}
          </LinearGradient>
        </TouchableOpacity>

        {/* Khoảng trống cân bằng với nút chọn ảnh bên trái để nút chụp nằm
            đúng giữa màn hình. */}
        <View style={styles.controlSpacer} />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: BG,
    paddingHorizontal: 20,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 14,
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 14,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#E2EEEC",
  },
  title: {
    fontSize: 22,
    fontWeight: "800",
    color: DARK,
  },
  subtitle: {
    fontSize: 12,
    color: "#7A8C8A",
    marginTop: 2,
  },
  viewfinderWrap: {
    flex: 1,
    marginTop: 4,
    marginBottom: 28,
  },
  frame: {
    flex: 1,
    borderRadius: 28,
    // backgroundColor: DARK,
    padding: 6,
    position: "relative",
    shadowColor: ACCENT,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.18,
    shadowRadius: 18,
    elevation: 10,
  },
  viewfinderInner: {
    flex: 1,
    borderRadius: 22,
    backgroundColor: "#0E2F31",
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
  },
  beam: {
    position: "absolute",
    left: 0,
    right: 0,
    top: 0,
    height: 4,
  },
  beamLine: {
    height: 2,
    width: "100%",
    borderRadius: 1,
  },
  beamGlow: {
    height: 38,
    width: "100%",
    marginTop: -1,
  },
  pulseRing: {
    position: "absolute",
    top: 16,
    left: 16,
    right: 16,
    bottom: 16,
    borderRadius: 18,
    borderWidth: 2,
    borderColor: ACCENT,
  },
  viewfinderFallback: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
  },
  fallbackText: {
    marginTop: 12,
    fontSize: 13,
    color: "#B4D2D0",
    textAlign: "center",
  },
  fallbackHint: {
    marginTop: 6,
    fontSize: 11,
    color: "#7FA5A3",
    fontFamily: Platform.select({ ios: "Menlo", android: "monospace" }),
  },
  permBtn: {
    marginTop: 14,
    backgroundColor: ACCENT,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 12,
  },
  permBtnText: {
    color: "#fff",
    fontWeight: "700",
    fontSize: 13,
  },
  corner: {
    position: "absolute",
    width: 26,
    height: 26,
    borderColor: ACCENT,
  },
  cornerTL: {
    top: -3,
    left: -3,
    borderTopWidth: 4,
    borderLeftWidth: 4,
    borderTopLeftRadius: 18,
  },
  cornerTR: {
    top: -3,
    right: -3,
    borderTopWidth: 4,
    borderRightWidth: 4,
    borderTopRightRadius: 18,
  },
  cornerBL: {
    bottom: -3,
    left: -3,
    borderBottomWidth: 4,
    borderLeftWidth: 4,
    borderBottomLeftRadius: 18,
  },
  cornerBR: {
    bottom: -3,
    right: -3,
    borderBottomWidth: 4,
    borderRightWidth: 4,
    borderBottomRightRadius: 18,
  },
  statusChip: {
    position: "absolute",
    top: 14,
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(5, 65, 66, 0.7)",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: ACCENT,
    marginRight: 6,
  },
  statusText: {
    color: "#E5F5F3",
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.4,
  },
  controls: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  btnDisabled: {
    opacity: 0.55,
  },
  // Rộng đúng bằng galleryBtn: hàng điều khiển dùng space-between nên cần một
  // ô trống đối xứng ở bên phải thì nút chụp mới nằm chính giữa.
  controlSpacer: {
    width: 50,
  },
  galleryBtn: {
    width: 50,
    height: 50,
    borderRadius: 16,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#E2EEEC",
  },
  shutterOuter: {
    width: 82,
    height: 82,
    borderRadius: 41,
    backgroundColor: "#fff",
    borderWidth: 3,
    borderColor: ACCENT,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: ACCENT,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 14,
    elevation: 10,
  },
  shutterInner: {
    width: 66,
    height: 66,
    borderRadius: 33,
    alignItems: "center",
    justifyContent: "center",
  },
});

export default ScanScreen;
