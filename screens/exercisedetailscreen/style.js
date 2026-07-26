import { StyleSheet } from "react-native";
import { Colors } from "../../resources/Colors";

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
    flex: 1,
    textAlign: "center",
    fontSize: 17,
    fontWeight: "800",
    color: DARK,
    textTransform: "capitalize",
    marginHorizontal: 10,
  },

  // Ảnh
  image_card: {
    backgroundColor: "#fff",
    borderRadius: 24,
    height: 320,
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

  // Chips
  chipsRow: {
    flexDirection: "row",
    marginBottom: 10,
  },
  chip: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    borderRadius: 16,
    paddingVertical: 12,
    paddingHorizontal: 14,
    marginHorizontal: 4,
    borderWidth: 1,
    borderColor: BORDER,
  },
  chipLabel: {
    fontSize: 10,
    fontWeight: "800",
    color: MUTED,
    letterSpacing: 0.8,
  },
  chipValue: {
    fontSize: 14,
    fontWeight: "700",
    color: DARK,
    textTransform: "capitalize",
    marginTop: 2,
  },

  // Hướng dẫn
  instructionCard: {
    backgroundColor: DARK,
    borderRadius: 20,
    padding: 18,
    marginHorizontal: 4,
    marginTop: 8,
  },
  instructionLabel: {
    fontSize: 11,
    fontWeight: "800",
    color: "#87D1D2",
    letterSpacing: 1.4,
    marginBottom: 8,
  },
  instructionText: {
    color: "#fff",
    fontSize: 16,
    lineHeight: 24,
    fontWeight: "500",
  },
  hintCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#E0F2F1",
    borderRadius: 16,
    padding: 14,
    marginHorizontal: 4,
    marginTop: 8,
  },
  hintText: {
    marginLeft: 10,
    flex: 1,
    color: DARK,
    fontSize: 13,
    fontWeight: "600",
  },

  // Bottom bar
  bottomBar: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: "row",
    paddingHorizontal: 16,
    paddingTop: 12,
    backgroundColor: BG,
  },
  secondaryBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#fff",
    borderRadius: 16,
    paddingVertical: 15,
    paddingHorizontal: 18,
    borderWidth: 1,
    borderColor: BORDER,
    marginRight: 10,
  },
  secondaryBtnText: {
    color: DARK,
    fontWeight: "700",
    fontSize: 14,
    marginLeft: 8,
  },
  primaryBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: ACCENT,
    borderRadius: 16,
    paddingVertical: 15,
    shadowColor: ACCENT,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 6,
  },
  primaryBtnText: {
    color: "#fff",
    fontWeight: "800",
    fontSize: 15,
    marginLeft: 6,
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
});
