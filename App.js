import React from "react";
import { StatusBar } from "expo-status-bar";
import { NavigationContainer, DefaultTheme } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { Provider, useSelector } from "react-redux";
import { PersistGate } from "redux-persist/integration/react";

import { persistor, store } from "./app/store";

import SplashScreen from "./screens/splashscreen";
import LoginScreen from "./screens/loginscreen";
import RegisterScreen from "./screens/registerscreen";
import ProfileScreen from "./screens/profilescreen";
import ScanScreen from "./screens/scanscreen";
import ScanResultScreen from "./screens/scanresultscreen";
import RecipeDetailScreen from "./screens/recipedetailscreen";
import FoodSearchScreen from "./screens/foodsearchscreen";
import SurveyScreen from "./screens/surveyscreen";
import ExerciseListScreen from "./screens/exerciselistscreen";
import ExerciseDetailScreen from "./screens/exercisedetailscreen";
import DoExerciseScreen from "./screens/doexercise";
import WorkoutPlanScreen from "./screens/workoutplanscreen";
import WorkoutScheduleScreen from "./screens/workoutschedule";
import BottomNavigation from "./navigation/BottomNavigation";
import Toast from "react-native-toast-message";
import { Theme } from "./resources/Colors";

const Stack = createNativeStackNavigator();

// Nền mặc định của React Navigation là xám rgb(242,242,242) - nó lộ ra ở mọi
// khoảng trống navigator tự vẽ (rõ nhất là dải phía sau thanh tab trong suốt).
// Đổi sang đúng nền của app để không còn mảng xám lạc lõng.
const AppTheme = {
  ...DefaultTheme,
  colors: { ...DefaultTheme.colors, background: Theme.bg },
};

export default function AppWrapper() {
  return (
    <Provider store={store}>
      <PersistGate loading={null} persistor={persistor}>
        <App />
      </PersistGate>
    </Provider>
  );
}

const App = () => {
  const userInfo = useSelector((state) => state.rootReducer.user);

  return (
    <NavigationContainer theme={AppTheme}>
      <StatusBar style="auto" />
      <Stack.Navigator
        initialRouteName={
          userInfo && userInfo.first_login === false ? "MainScreen" : "Splash"
        }
      >
        <Stack.Screen
          name="Splash"
          component={SplashScreen}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="Login"
          component={LoginScreen}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="Register"
          component={RegisterScreen}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="Survey"
          component={SurveyScreen}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="MainScreen"
          component={BottomNavigation}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="Profile"
          component={ProfileScreen}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="Scan"
          component={ScanScreen}
          options={{
            headerShown: false,
            // Toàn màn hình + trượt từ dưới lên (không dùng modal bottom-sheet
            // để tránh các sheet xếp chồng, lộ màn phía sau).
            animation: "slide_from_bottom",
          }}
        />
        <Stack.Screen
          name="ScanResult"
          component={ScanResultScreen}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="RecipeDetail"
          component={RecipeDetailScreen}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="FoodSearch"
          component={FoodSearchScreen}
          options={{ headerShown: false, animation: "slide_from_bottom" }}
        />
        <Stack.Screen
          name="ExerciseList"
          component={ExerciseListScreen}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="ExerciseDetail"
          component={ExerciseDetailScreen}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="DoExercise"
          component={DoExerciseScreen}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="WorkoutPlan"
          component={WorkoutPlanScreen}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="WorkoutSchedule"
          component={WorkoutScheduleScreen}
          options={{ headerShown: false }}
        />
      </Stack.Navigator>
      <Toast />
    </NavigationContainer>
  );
};
