import { Tabs } from "expo-router";
import { StyleSheet, Text, View } from "react-native";

const ACCENT = "#ff5a1f";
const BG = "#0a0a0f";
const INACTIVE = "rgba(240,236,228,0.3)";

function TabIcon({ focused, label, icon }: { focused: boolean; label: string; icon: string }) {
  return (
    <View style={tabStyles.iconWrap}>
      <Text style={[tabStyles.iconText, { color: focused ? ACCENT : INACTIVE }]}>{icon}</Text>
      <Text style={[tabStyles.labelText, { color: focused ? ACCENT : INACTIVE }]}>{label}</Text>
    </View>
  );
}

const tabStyles = StyleSheet.create({
  iconWrap: {
    alignItems: "center",
    justifyContent: "center",
    paddingTop: 4,
  },
  iconText: {
    fontSize: 20,
  },
  labelText: {
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 0.5,
    marginTop: 2,
  },
});

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: "#111116",
          borderTopColor: "rgba(240,236,228,0.08)",
          borderTopWidth: 1,
          height: 64,
          paddingBottom: 8,
        },
        tabBarActiveTintColor: ACCENT,
        tabBarInactiveTintColor: INACTIVE,
        tabBarShowLabel: false,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Preview Quiz",
          tabBarIcon: ({ focused }) => (
            <TabIcon focused={focused} label="Preview Quiz" icon="▶" />
          ),
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: "Quiz Settings",
          tabBarIcon: ({ focused }) => (
            <TabIcon focused={focused} label="Quiz Settings" icon="⚙" />
          ),
        }}
      />
    </Tabs>
  );
}