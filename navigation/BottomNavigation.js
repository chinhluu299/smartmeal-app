import * as React from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import Ionicons from "react-native-vector-icons/Ionicons";
import { Colors } from "../resources/Colors";

import HomeScreen from "../screens/homescreen";
import ProfileScreen from "../screens/profilescreen";
import MealsScreen from "../screens/mealsscreen";
import ExerciseScreen from "../screens/exercisescreen";

const Tab = createBottomTabNavigator();

const TABS = [
  { name: "Home", icon: "home", iconOutline: "home-outline", label: "Home" },
  {
    name: "Meals",
    icon: "restaurant",
    iconOutline: "restaurant-outline",
    label: "Meals",
  },
  { name: "__scan__", isScan: true },
  {
    name: "Workout",
    icon: "barbell",
    iconOutline: "barbell-outline",
    label: "Workout",
  },
  {
    name: "Me",
    icon: "person",
    iconOutline: "person-outline",
    label: "Me",
  },
];

function CustomTabBar({ state, descriptors, navigation }) {
  const insets = useSafeAreaInsets();

  return (
    // box-none: dải bọc chỉ là khung trong suốt, để thao tác chạm rơi xuống nội
    // dung phía dưới; chỉ thanh bar và nút camera mới nhận chạm.
    <View
      pointerEvents="box-none"
      style={[styles.barWrapper, { paddingBottom: Math.max(insets.bottom, 10) }]}
    >
      <View style={styles.bar}>
        {TABS.map((tab, idx) => {
          if (tab.isScan) {
            return (
              <View key="scan-slot" style={styles.scanSlot}>
                <TouchableOpacity
                  activeOpacity={0.85}
                  style={styles.fab}
                  onPress={() => navigation.navigate("Scan")}
                >
                  <View style={styles.fabInner}>
                    <Ionicons name="camera" size={26} color="#fff" />
                  </View>
                </TouchableOpacity>
              </View>
            );
          }

          const routeIndex = state.routes.findIndex((r) => r.name === tab.name);
          if (routeIndex === -1) return <View key={tab.name} style={styles.tab} />;

          const isFocused = state.index === routeIndex;
          const onPress = () => {
            const event = navigation.emit({
              type: "tabPress",
              target: state.routes[routeIndex].key,
              canPreventDefault: true,
            });
            if (!isFocused && !event.defaultPrevented) {
              navigation.navigate(tab.name);
            }
          };

          return (
            <TouchableOpacity
              key={tab.name}
              accessibilityRole="button"
              onPress={onPress}
              style={styles.tab}
              activeOpacity={0.7}
            >
              <Ionicons
                name={isFocused ? tab.icon : tab.iconOutline}
                size={22}
                color={isFocused ? Colors.primary_2 : "#9AA3A1"}
              />
              <Text
                style={[
                  styles.tabLabel,
                  { color: isFocused ? Colors.primary_2 : "#9AA3A1" },
                ]}
              >
                {tab.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

function BottomNavigation() {
  return (
    <Tab.Navigator
      initialRouteName="Home"
      tabBar={(props) => <CustomTabBar {...props} />}
      screenOptions={{ headerShown: false }}
    >
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Meals" component={MealsScreen} />
      <Tab.Screen name="Workout" component={ExerciseScreen} />
      <Tab.Screen name="Me" component={ProfileScreen} />
    </Tab.Navigator>
  );
}

const styles = StyleSheet.create({
  barWrapper: {
    // Bottom tabs dựng tab bar thành *phần tử anh em* của vùng màn hình trong
    // một flex column, nên mặc định nó CHIẾM CHỖ THẬT và không hề nổi lên trên:
    // dải phía sau thanh bar trong suốt lộ ra nền của navigator (mặc định là
    // xám rgb(242,242,242)). Cho position:absolute để thanh bar ra khỏi luồng
    // flex -> vùng màn hình cao full và nền của chính màn hình chạy xuống dưới
    // thanh bar. Các màn trong tab đều đã chừa paddingBottom cho phần này.
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "transparent",
    paddingHorizontal: 14,
    // Chừa chỗ cho nút camera nhô lên (top: -28). Thiếu paddingTop thì nút nằm
    // ngoài biên của khung bọc và trên Android sẽ không bấm được nửa trên.
    paddingTop: 34,
  },
  bar: {
    flexDirection: "row",
    backgroundColor: "#FFFFFF",
    borderRadius: 28,
    height: 64,
    alignItems: "center",
    paddingHorizontal: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 12,
  },
  tab: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 6,
  },
  tabLabel: {
    fontSize: 10,
    fontWeight: "600",
    marginTop: 3,
  },
  scanSlot: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  fab: {
    position: "absolute",
    top: -28,
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#fff",
    shadowColor: Colors.primary_2,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.35,
    shadowRadius: 14,
    elevation: 14,
  },
  fabInner: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: Colors.primary_2,
    alignItems: "center",
    justifyContent: "center",
  },
});

export default BottomNavigation;
