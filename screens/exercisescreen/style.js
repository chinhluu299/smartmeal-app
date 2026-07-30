import { StyleSheet } from "react-native";
import { Colors } from "../../resources/Colors";

const BG = "#F4FBFA";
const DARK = Colors.primary_3;
const MUTED = "#7A8C8A";
const BORDER = "#E2EEEC";

export const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: BG,
    paddingHorizontal: 16,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
  },
  headerTitle: {
    fontSize: 26,
    fontWeight: "800",
    color: DARK,
  },
  headerSub: {
    fontSize: 13,
    color: MUTED,
    marginTop: 2,
  },
  headerIcon: {
    width: 40,
    height: 40,
    borderRadius: 14,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: BORDER,
  },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    borderRadius: 16,
    paddingHorizontal: 14,
    height: 50,
    borderWidth: 1,
    borderColor: BORDER,
    marginBottom: 8,
  },
  searchInput: {
    flex: 1,
    marginLeft: 10,
    fontSize: 15,
    color: DARK,
  },
  resultHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 8,
    marginBottom: 2,
    paddingHorizontal: 2,
  },
  backChip: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#E0F2F1",
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
  },
  backChipText: {
    marginLeft: 6,
    color: DARK,
    fontWeight: "700",
    fontSize: 13,
  },
  resultCount: {
    fontSize: 12,
    color: MUTED,
    fontWeight: "600",
  },
  list: {
    flex: 1,
  },
  // Thanh tab nổi đè lên nội dung -> chừa chỗ để hàng cuối không bị che.
  listContent: {
    paddingTop: 8,
    paddingBottom: 120,
  },
  gridContent: {
    paddingTop: 8,
    paddingBottom: 120,
    paddingHorizontal: 6,
  },
  planBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: Colors.primary_2,
    borderRadius: 16,
    paddingVertical: 14,
    paddingHorizontal: 16,
    marginHorizontal: 20,
    marginTop: 4,
    marginBottom: 8,
  },
  planBannerIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: "rgba(255,255,255,0.2)",
    alignItems: "center",
    justifyContent: "center",
  },
  planBannerTitle: {
    color: "#fff",
    fontSize: 15,
    fontWeight: "800",
  },
  planBannerSub: {
    color: "rgba(255,255,255,0.85)",
    fontSize: 12,
    marginTop: 2,
    fontWeight: "600",
  },
});
