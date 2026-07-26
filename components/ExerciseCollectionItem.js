import React from "react";
import {
  StyleSheet,
  TouchableOpacity,
  Image,
  View,
  Text,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Ionicons from "react-native-vector-icons/Ionicons";
import { Colors } from "../resources/Colors";

const DARK = Colors.primary_3;
const ACCENT = Colors.primary_2;
const MUTED = "#7A8C8A";
const BORDER = "#E2EEEC";

/**
 * type 2 -> hàng bài tập (ảnh gif + tên + chevron), dùng ở list & search.
 * mặc định -> ô lưới nhóm cơ (ảnh nền + overlay + nhãn), dùng ở màn Workout.
 */
const ExerciseCollectionItem = ({ image, title, press, type }) => {
  if (type === 2) {
    return (
      <TouchableOpacity
        style={styles.rowCard}
        onPress={press}
        activeOpacity={0.85}
      >
        <View style={styles.rowThumbWrap}>
          <Image style={styles.rowThumb} source={image} resizeMode="cover" />
        </View>
        <View style={styles.rowBody}>
          <Text style={styles.rowTitle} numberOfLines={2}>
            {title}
          </Text>
        </View>
        <View style={styles.rowChevron}>
          <Ionicons name="chevron-forward" size={18} color={ACCENT} />
        </View>
      </TouchableOpacity>
    );
  }

  return (
    <TouchableOpacity style={styles.tile} onPress={press} activeOpacity={0.9}>
      <Image style={styles.tileImage} source={image} resizeMode="cover" />
      <LinearGradient
        colors={["rgba(5,65,66,0)", "rgba(5,65,66,0.78)"]}
        style={styles.tileOverlay}
      />
      <View style={styles.tileFooter}>
        <Text style={styles.tileTitle} numberOfLines={1}>
          {title}
        </Text>
        <View style={styles.tileArrow}>
          <Ionicons name="arrow-forward" size={14} color="#fff" />
        </View>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  // ----- Grid tile (nhóm cơ) -----
  tile: {
    flex: 1,
    height: 150,
    margin: 6,
    borderRadius: 22,
    overflow: "hidden",
    backgroundColor: "#0E2F31",
  },
  tileImage: {
    ...StyleSheet.absoluteFillObject,
    width: undefined,
    height: undefined,
  },
  tileOverlay: {
    ...StyleSheet.absoluteFillObject,
  },
  tileFooter: {
    position: "absolute",
    left: 14,
    right: 14,
    bottom: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  tileTitle: {
    flex: 1,
    color: "#fff",
    fontSize: 15,
    fontWeight: "800",
    textTransform: "capitalize",
    letterSpacing: 0.2,
  },
  tileArrow: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: "rgba(255,255,255,0.22)",
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 8,
  },

  // ----- Row card (bài tập) -----
  rowCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    borderRadius: 20,
    padding: 10,
    marginHorizontal: 16,
    marginVertical: 6,
    borderWidth: 1,
    borderColor: BORDER,
    shadowColor: "#0E2F31",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 2,
  },
  rowThumbWrap: {
    width: 72,
    height: 72,
    borderRadius: 16,
    overflow: "hidden",
    backgroundColor: "#EAF4F3",
  },
  rowThumb: {
    width: "100%",
    height: "100%",
  },
  rowBody: {
    flex: 1,
    marginLeft: 14,
  },
  rowTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: DARK,
    textTransform: "capitalize",
  },
  rowChevron: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#EAF4F3",
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 8,
  },
  rowMeta: {
    fontSize: 12,
    color: MUTED,
    marginTop: 4,
  },
});

export default ExerciseCollectionItem;
