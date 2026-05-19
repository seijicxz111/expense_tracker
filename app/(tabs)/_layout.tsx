import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import { useEffect, useRef } from "react";
import { Animated, View } from "react-native";
import { useTheme } from "react-native-paper";

type TabIconProps = {
  color: string;
  focused: boolean;
  name: keyof typeof MaterialCommunityIcons.glyphMap;
};

function AnimatedTabIcon({ color, focused, name }: TabIconProps) {
  const scale = useRef(new Animated.Value(focused ? 1.12 : 1)).current;
  const opacity = useRef(new Animated.Value(focused ? 1 : 0.72)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(scale, {
        toValue: focused ? 1.12 : 1,
        damping: 16,
        stiffness: 260,
        mass: 0.7,
        useNativeDriver: true
      }),
      Animated.timing(opacity, {
        toValue: focused ? 1 : 0.72,
        duration: 160,
        useNativeDriver: true
      })
    ]).start();
  }, [focused, opacity, scale]);

  return (
    <Animated.View style={{ opacity, transform: [{ scale }] }}>
      <MaterialCommunityIcons name={name} color={color} size={24} />
    </Animated.View>
  );
}

function AnimatedAddIcon({ focused }: { focused: boolean }) {
  const scale = useRef(new Animated.Value(focused ? 1.08 : 1)).current;

  useEffect(() => {
    Animated.spring(scale, {
      toValue: focused ? 1.08 : 1,
      damping: 14,
      stiffness: 280,
      mass: 0.7,
      useNativeDriver: true
    }).start();
  }, [focused, scale]);

  return (
    <Animated.View style={{ transform: [{ scale }] }}>
      <View className="h-11 w-11 items-center justify-center rounded-full bg-ink">
        <MaterialCommunityIcons name="plus" color="#ffffff" size={24} />
      </View>
    </Animated.View>
  );
}

export default function TabLayout() {
  const theme = useTheme();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: theme.colors.primary,
        tabBarInactiveTintColor: "#050505",
        tabBarShowLabel: false,
        tabBarItemStyle: {
          alignItems: "center",
          justifyContent: "center",
          paddingTop: 8
        },
        tabBarStyle: {
          backgroundColor: "#ffffff",
          borderTopColor: "transparent",
          elevation: 0,
          height: 72,
          paddingBottom: 14,
          paddingHorizontal: 22,
          paddingTop: 10,
          shadowOpacity: 0
        }
      }}
    >
      <Tabs.Screen
        name="scan"
        options={{
          title: "Scan",
          tabBarIcon: ({ color, focused }) => <AnimatedTabIcon name="receipt-text-outline" color={color} focused={focused} />
        }}
      />
      <Tabs.Screen
        name="history"
        options={{
          title: "History",
          tabBarIcon: ({ color, focused }) => <AnimatedTabIcon name="wallet-outline" color={color} focused={focused} />
        }}
      />
      <Tabs.Screen
        name="add"
        options={{
          title: "Add",
          tabBarIcon: ({ focused }) => <AnimatedAddIcon focused={focused} />
        }}
      />
      <Tabs.Screen
        name="dashboard"
        options={{
          title: "Dashboard",
          tabBarIcon: ({ color, focused }) => <AnimatedTabIcon name="chart-box-outline" color={color} focused={focused} />
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: "Settings",
          tabBarIcon: ({ color, focused }) => <AnimatedTabIcon name="cog-outline" color={color} focused={focused} />
        }}
      />
    </Tabs>
  );
}
