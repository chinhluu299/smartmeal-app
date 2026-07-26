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
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    marginBottom: 10,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 14,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: BORDER,
  },
  kicker: {
    fontSize: 11,
    fontWeight: "800",
    color: MUTED,
    letterSpacing: 1.4,
  },
  title: {
    fontSize: 24,
    fontWeight: "800",
    color: DARK,
    textTransform: "capitalize",
    marginTop: 2,
  },
  countBadge: {
    minWidth: 30,
    textAlign: "center",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: "#E0F2F1",
    color: ACCENT,
    fontWeight: "800",
    fontSize: 13,
    overflow: "hidden",
  },
  list: {
    flex: 1,
  },
  listContent: {
    paddingTop: 6,
    paddingBottom: 24,
  },
  empty: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingBottom: 60,
  },
  emptyText: {
    marginTop: 10,
    color: MUTED,
    fontSize: 14,
    fontWeight: "600",
  },
});
