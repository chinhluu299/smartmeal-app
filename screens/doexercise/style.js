import { StyleSheet, Dimensions } from "react-native";
import { Colors } from "../../resources/Colors";

const width = Dimensions.get("window").width;

const BG = "#F4FBFA";
const DARK = Colors.primary_3;
const ACCENT = Colors.primary_2;
const MUTED = "#7A8C8A";
const BORDER = "#E2EEEC";

export const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: BG,
    paddingHorizontal: 16,
  },

  // Header
  actionBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 14,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: BORDER,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: "800",
    color: DARK,
    textTransform: "capitalize",
    maxWidth: 0.6 * width,
  },
  headerSub: {
    fontSize: 12,
    color: MUTED,
    marginTop: 2,
    fontWeight: "600",
  },

  // Ảnh
  image_card: {
    flex: 1,
    backgroundColor: "#fff",
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: BORDER,
    overflow: "hidden",
    marginBottom: 14,
  },
  image: {
    width: "100%",
    height: "100%",
  },

  // Bottom
  bottomArea: {
    paddingTop: 4,
  },
  startButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: ACCENT,
    borderRadius: 18,
    paddingVertical: 18,
    shadowColor: ACCENT,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 6,
  },
  startButtonText: {
    color: "#fff",
    fontSize: 17,
    fontWeight: "800",
    marginLeft: 8,
  },
  counterRow: {
    flexDirection: "row",
    marginBottom: 12,
  },
  counterCard: {
    flex: 1,
    backgroundColor: "#fff",
    borderRadius: 20,
    paddingVertical: 22,
    alignItems: "center",
    marginHorizontal: 4,
    borderWidth: 1,
    borderColor: BORDER,
  },
  counterCardDark: {
    backgroundColor: DARK,
    borderColor: DARK,
  },
  counterValue: {
    fontSize: 38,
    fontWeight: "800",
    color: DARK,
    marginTop: 8,
  },
  counterUnit: {
    fontSize: 13,
    color: MUTED,
    fontWeight: "600",
    marginTop: 2,
  },
  nextButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: DARK,
    borderRadius: 18,
    paddingVertical: 16,
  },
  nextButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "800",
  },

  // Modal
  modalContainer: {
    flex: 1,
    justifyContent: "center",
    backgroundColor: "rgba(5,30,30,0.55)",
    paddingHorizontal: 24,
  },
  modalContent: {
    backgroundColor: "#fff",
    padding: 22,
    borderRadius: 22,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: DARK,
    marginBottom: 14,
  },
  content_info: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#EFF5F4",
  },
  content_info_title: {
    fontSize: 14,
    fontWeight: "700",
    color: MUTED,
  },
  content_info_value: {
    fontSize: 14,
    fontWeight: "600",
    color: DARK,
    textTransform: "capitalize",
    flexShrink: 1,
    textAlign: "right",
    marginLeft: 16,
  },

  // Lottie + congrats
  lottie: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 1000,
    pointerEvents: "none",
  },
  congrats_container: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(5,30,30,0.55)",
    alignItems: "center",
    justifyContent: "center",
  },
  congrats_card: {
    alignItems: "center",
    width: 0.78 * width,
    paddingVertical: 28,
    paddingHorizontal: 22,
    backgroundColor: "#fff",
    borderRadius: 24,
    elevation: 10,
  },
  congrats_icon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: "#FBEFC0",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  congrats_title: {
    fontSize: 22,
    fontWeight: "800",
    color: DARK,
    marginBottom: 8,
  },
  congrats_text: {
    fontSize: 14,
    fontWeight: "500",
    marginBottom: 20,
    textAlign: "center",
    color: MUTED,
    lineHeight: 20,
  },
  congrats_btn: {
    backgroundColor: ACCENT,
    borderRadius: 999,
    paddingVertical: 13,
    paddingHorizontal: 40,
  },
  congrats_btn_text: {
    color: "#fff",
    fontSize: 15,
    fontWeight: "800",
  },
});
