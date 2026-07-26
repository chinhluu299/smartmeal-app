import React from "react";
import { View, Text, Image, TouchableOpacity, StyleSheet } from "react-native";
import Ionicons from "react-native-vector-icons/Ionicons";
import { Colors } from "../resources/Colors";

const ACCENT = Colors.orange;
const DARK = Colors.primary_3;

// Thẻ gợi ý món ăn — dùng chung ngôn ngữ hiển thị với card "Recipe pick" ở Home.
const RecipeCard = ({ title, image, usedCount = 0, missedCount = 0, onPress }) => (
  <View style={styles.card}>
    <View style={styles.body}>
      <View style={styles.thumb}>
        {image ? (
          <Image source={{ uri: image }} style={styles.thumbImage} />
        ) : (
          <Ionicons name="image-outline" size={26} color="#B6AE9A" />
        )}
      </View>
      <View style={{ flex: 1, marginLeft: 14 }}>
        <Text style={styles.title} numberOfLines={2}>
          {title}
        </Text>
        <View style={styles.chipsRow}>
          <View style={[styles.chip, { backgroundColor: "#D9EBDA" }]}>
            <Text style={[styles.chipText, { color: "#3F7A4A" }]}>
              khớp {usedCount} nguyên liệu
            </Text>
          </View>
          {missedCount > 0 && (
            <View style={[styles.chip, styles.chipOutline]}>
              <Text style={[styles.chipText, { color: DARK }]}>
                thiếu {missedCount}
              </Text>
            </View>
          )}
        </View>
      </View>
    </View>
    <TouchableOpacity activeOpacity={0.9} style={styles.cookBtn} onPress={onPress}>
      <Text style={styles.cookBtnText}>Xem công thức</Text>
    </TouchableOpacity>
  </View>
);

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#fff",
    borderRadius: 22,
    padding: 16,
    borderWidth: 1,
    borderColor: "#ECE6D8",
    marginBottom: 16,
  },
  body: {
    flexDirection: "row",
    alignItems: "center",
  },
  thumb: {
    width: 76,
    height: 76,
    borderRadius: 16,
    backgroundColor: "#F1ECDF",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  thumbImage: {
    width: "100%",
    height: "100%",
  },
  title: {
    fontSize: 15,
    fontWeight: "800",
    color: DARK,
  },
  chipsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginTop: 10,
  },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    marginRight: 8,
    marginBottom: 6,
  },
  chipOutline: {
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#E0DACA",
  },
  chipText: {
    fontSize: 11,
    fontWeight: "700",
  },
  cookBtn: {
    marginTop: 16,
    backgroundColor: ACCENT,
    borderRadius: 999,
    paddingVertical: 14,
    alignItems: "center",
    shadowColor: ACCENT,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 6,
  },
  cookBtnText: {
    color: "#fff",
    fontSize: 15,
    fontWeight: "800",
    letterSpacing: 0.3,
  },
});

export default RecipeCard;
