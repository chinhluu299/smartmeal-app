import { StyleSheet, Dimensions } from "react-native";
import { Colors, Theme } from "../../resources/Colors";

const width = Dimensions.get("window").width;

export const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Theme.bg,
  },
  // top progress bar (one segment per question)
  progress: {
    flexDirection: "row",
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 10,
    gap: 6,
  },
  step_active: {
    backgroundColor: Colors.primary_2,
    height: 6,
    flex: 1,
    borderRadius: 50,
  },
  step_nonactive: {
    backgroundColor: Theme.track,
    height: 6,
    flex: 1,
    borderRadius: 50,
  },
  // question body
  body: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  stepLabel: {
    fontSize: 12,
    fontWeight: "700",
    color: Colors.primary_2,
    letterSpacing: 1,
    marginBottom: 8,
  },
  question: {
    fontSize: 26,
    fontWeight: "800",
    color: Theme.text,
    marginBottom: 24,
  },
  choice: {
    paddingVertical: 18,
    paddingHorizontal: 20,
    backgroundColor: Theme.card,
    borderRadius: 14,
    marginBottom: 12,
    borderWidth: 2,
    borderColor: Theme.border,
  },
  choice_active: {
    paddingVertical: 18,
    paddingHorizontal: 20,
    backgroundColor: Theme.card,
    borderRadius: 14,
    marginBottom: 12,
    borderWidth: 2,
    borderColor: Colors.primary_2,
  },
  choiceText: {
    fontSize: 16,
    color: Theme.text,
    fontWeight: "600",
  },
  choiceText_active: {
    fontSize: 16,
    color: Colors.primary_2,
    fontWeight: "700",
  },
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Theme.card,
    borderWidth: 1,
    borderColor: Theme.border,
    borderRadius: 14,
    paddingHorizontal: 18,
  },
  input: {
    flex: 1,
    fontSize: 20,
    paddingVertical: 18,
    color: Theme.text,
    fontWeight: "600",
  },
  unit: {
    fontSize: 16,
    color: Theme.muted,
    fontWeight: "700",
  },
  // result
  resultWrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 30,
  },
  resultLabel: {
    fontSize: 14,
    color: Theme.muted,
    fontWeight: "600",
    textAlign: "center",
  },
  resultValue: {
    fontSize: 64,
    fontWeight: "900",
    color: Colors.primary_2,
    marginVertical: 6,
  },
  resultUnit: {
    fontSize: 16,
    color: Theme.muted,
    fontWeight: "600",
    marginBottom: 24,
  },
  resultNote: {
    fontSize: 13,
    color: Theme.muted,
    textAlign: "center",
    lineHeight: 20,
  },
  // bottom buttons
  buttons: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingBottom: 30,
    paddingTop: 10,
    gap: 12,
  },
  back_button: {
    width: 54,
    height: 54,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 27,
    backgroundColor: Theme.card,
    borderWidth: 1,
    borderColor: Theme.border,
  },
  next_button: {
    flex: 1,
    height: 54,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Colors.primary_2,
    borderRadius: 27,
    gap: 6,
  },
  next_button_disabled: {
    flex: 1,
    height: 54,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Theme.disabled,
    borderRadius: 27,
    gap: 6,
  },
  next_text: {
    color: "#fff",
    fontWeight: "700",
    fontSize: 16,
  },

  // ----- fine-tune phase -----
  tuneScroll: {
    flex: 1,
  },
  tuneContent: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 24,
  },
  // live preview card
  previewCard: {
    backgroundColor: Colors.primary_3,
    borderRadius: 20,
    padding: 20,
    marginTop: 16,
    marginBottom: 22,
  },
  previewLabel: {
    color: "rgba(255,255,255,0.7)",
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 1,
  },
  previewCal: {
    color: "#fff",
    fontSize: 40,
    fontWeight: "900",
    marginTop: 4,
  },
  previewCalUnit: {
    fontSize: 16,
    fontWeight: "700",
    color: "rgba(255,255,255,0.7)",
  },
  previewMacros: {
    flexDirection: "row",
    marginTop: 16,
    gap: 10,
  },
  previewMacroCol: {
    flex: 1,
    backgroundColor: "rgba(255,255,255,0.12)",
    borderRadius: 14,
    paddingVertical: 12,
    alignItems: "center",
  },
  previewMacroValue: {
    color: "#fff",
    fontSize: 17,
    fontWeight: "800",
  },
  previewMacroLabel: {
    color: "rgba(255,255,255,0.7)",
    fontSize: 11,
    marginTop: 3,
    fontWeight: "600",
  },
  // parameter cards
  tuneCard: {
    backgroundColor: Theme.card,
    borderWidth: 1,
    borderColor: Theme.border,
    borderRadius: 16,
    padding: 16,
    marginBottom: 14,
  },
  tuneHead: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 4,
  },
  tuneLabel: {
    fontSize: 16,
    fontWeight: "800",
    color: Theme.text,
  },
  tuneValue: {
    fontSize: 16,
    fontWeight: "800",
    color: Colors.primary_2,
  },
  tuneHelp: {
    fontSize: 12,
    color: Theme.muted,
    lineHeight: 17,
    marginBottom: 14,
  },
  segmentRow: {
    flexDirection: "row",
    gap: 8,
  },
  segment: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: Theme.track,
    alignItems: "center",
    borderWidth: 2,
    borderColor: "transparent",
  },
  segmentActive: {
    borderColor: Colors.primary_2,
    backgroundColor: Theme.card,
  },
  segmentText: {
    fontSize: 14,
    fontWeight: "700",
    color: Theme.muted,
  },
  segmentTextActive: {
    color: Colors.primary_2,
  },
  // result macros row
  resultMacros: {
    flexDirection: "row",
    justifyContent: "space-around",
    alignSelf: "stretch",
    marginTop: 8,
    marginBottom: 24,
  },
  resultMacroCol: {
    alignItems: "center",
    flex: 1,
  },
  resultMacroValue: {
    fontSize: 22,
    fontWeight: "900",
    color: Theme.text,
  },
  resultMacroLabel: {
    fontSize: 12,
    color: Theme.muted,
    fontWeight: "600",
    marginTop: 2,
  },
});
