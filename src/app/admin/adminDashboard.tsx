import React, { useEffect, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Alert,
  Animated,
  Easing,
  useWindowDimensions,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { signOut } from "firebase/auth";
import { auth } from "@/config/firebaseConfig";

const C = {
  bg: "#07070B",
  text: "#FFFFFF",
  muted: "rgba(255,255,255,0.55)",
  border: "rgba(255,255,255,0.10)",
  glass: "rgba(255,255,255,0.05)",
  accent: "#A78BFA",
  accent2: "#22D3EE",
  pink: "#F472B6",
  danger: "#F87171",
};

/* ---------- Press animation wrapper ---------- */
function PressScale({
  children,
  onPress,
  style,
}: {
  children: React.ReactNode;
  onPress?: () => void;
  style?: any;
}) {
  const scale = useRef(new Animated.Value(1)).current;
  const to = (v: number) =>
    Animated.spring(scale, { toValue: v, useNativeDriver: true, speed: 40, bounciness: 6 }).start();
  return (
    <Pressable onPressIn={() => to(0.97)} onPressOut={() => to(1)} onPress={onPress}>
      <Animated.View style={[style, { transform: [{ scale }] }]}>{children}</Animated.View>
    </Pressable>
  );
}

export default function AdminDashboard() {
  const { width } = useWindowDimensions();

  const enter = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(enter, {
      toValue: 1,
      duration: 900,
      easing: Easing.out(Easing.exp),
      useNativeDriver: true,
    }).start();

    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 1600, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0, duration: 1600, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, []);

  const fade = {
    opacity: enter,
    transform: [{ translateY: enter.interpolate({ inputRange: [0, 1], outputRange: [30, 0] }) }],
  };
  const dotScale = pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.7] });
  const dotOpacity = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.9, 0.25] });

  const handleLogout = async () => {
    try {
      await signOut(auth);
      router.replace("/");
    } catch (error) {
      Alert.alert("Error", "Logout failed");
    }
  };

  const menuItems: {
    title: string;
    desc: string;
    icon: keyof typeof Ionicons.glyphMap;
    colors: [string, string];
    route: string;
  }[] = [
    {
      title: "Manage Books",
      desc: "Add, edit and publish books",
      icon: "library",
      colors: ["#7C3AED", "#22D3EE"],
      route: "/admin/manageBook",
    },
    {
      title: "Manage Users",
      desc: "View and control members",
      icon: "people",
      colors: ["#F472B6", "#FB923C"],
      route: "/admin/manageUser",
    },
  ];

  const stats: {
    label: string;
    value: string;
    icon: keyof typeof Ionicons.glyphMap;
    colors: [string, string];
    bars: number[];
  }[] = [
    { label: "Total Books", value: "120", icon: "library-outline", colors: ["#7C3AED", "#22D3EE"], bars: [0.4, 0.65, 0.5, 0.85, 0.7, 1] },
    { label: "Total Users", value: "85", icon: "people-outline", colors: ["#F472B6", "#FB923C"], bars: [0.55, 0.4, 0.7, 0.6, 0.9, 0.8] },
  ];

  return (
    <View style={styles.root}>
      {/* Aurora background */}
      <LinearGradient
        colors={["rgba(124,58,237,0.55)", "transparent"]}
        style={[styles.orb, { width: width * 1.2, height: width * 1.2, top: -width * 0.5, left: -width * 0.4 }]}
      />
      <LinearGradient
        colors={["rgba(34,211,238,0.30)", "transparent"]}
        style={[styles.orb, { width: width * 1.1, height: width * 1.1, bottom: -width * 0.5, right: -width * 0.5 }]}
      />
      <LinearGradient
        colors={["rgba(244,114,182,0.24)", "transparent"]}
        style={[styles.orb, { width: width * 0.8, height: width * 0.8, top: "40%", right: -width * 0.45 }]}
      />

      <SafeAreaView style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
          <Animated.View style={[styles.container, fade]}>
            {/* Header */}
            <View style={styles.header}>
              <View>
                <View style={styles.pill}>
                  <View style={styles.dotWrap}>
                    <Animated.View style={[styles.dotPulse, { opacity: dotOpacity, transform: [{ scale: dotScale }] }]} />
                    <View style={styles.dot} />
                  </View>
                  <Text style={styles.pillText}>Bookora Admin</Text>
                </View>
                <Text style={styles.title}>Dashboard{"\n"}Overview</Text>
              </View>
              <View style={styles.avatar}>
                <Ionicons name="shield-checkmark" size={22} color={C.accent2} />
              </View>
            </View>

            {/* Welcome hero */}
            <LinearGradient
              colors={["#7C3AED", "#C026D3", "#F472B6"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.welcome}
            >
              <View style={styles.circleBig} />
              <View style={styles.circleSmall} />
              <View style={styles.welcomeIcon}>
                <Ionicons name="sparkles" size={20} color="#fff" />
              </View>
              <Text style={styles.welcomeText}>Welcome, Admin 👋</Text>
              <Text style={styles.description}>Manage your Bookora application</Text>
            </LinearGradient>

            {/* Stats */}
            <View style={styles.statsContainer}>
              {stats.map((s) => (
                <View key={s.label} style={styles.statCard}>
                  <LinearGradient
                    colors={[s.colors[0] + "33", "transparent"]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={StyleSheet.absoluteFill}
                  />
                  <View style={styles.statTop}>
                    <LinearGradient colors={s.colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.statIcon}>
                      <Ionicons name={s.icon} size={20} color="#fff" />
                    </LinearGradient>
                    <View style={styles.bars}>
                      {s.bars.map((h, i) => (
                        <View
                          key={i}
                          style={[
                            styles.bar,
                            { height: 6 + h * 24, backgroundColor: s.colors[i % 2 === 0 ? 0 : 1], opacity: 0.35 + h * 0.65 },
                          ]}
                        />
                      ))}
                    </View>
                  </View>
                  <Text style={styles.statNumber}>{s.value}</Text>
                  <Text style={styles.statLabel}>{s.label}</Text>
                </View>
              ))}
            </View>

            {/* Management */}
            <View style={styles.sectionRow}>
              <Text style={styles.sectionTitle}>Management</Text>
              <Text style={styles.sectionHint}>{menuItems.length} tools</Text>
            </View>

            <View style={{ gap: 12 }}>
              {menuItems.map((item) => (
                <PressScale
                  key={item.title}
                  style={styles.menuItem}
                  onPress={() => router.push(item.route as any)}
                >
                  <LinearGradient
                    colors={item.colors}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.menuIcon}
                  >
                    <Ionicons name={item.icon} size={22} color="#fff" />
                  </LinearGradient>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.menuText}>{item.title}</Text>
                    <Text style={styles.menuDesc}>{item.desc}</Text>
                  </View>
                  <View style={styles.arrow}>
                    <Ionicons name="arrow-forward" size={16} color="#fff" />
                  </View>
                </PressScale>
              ))}
            </View>

            {/* Logout */}
            <PressScale style={styles.logoutButton} onPress={handleLogout}>
              <Ionicons name="log-out-outline" size={20} color={C.danger} />
              <Text style={styles.logoutText}>Logout</Text>
            </PressScale>
          </Animated.View>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg, overflow: "hidden" },
  orb: { position: "absolute", borderRadius: 999 },
  scroll: { padding: 22, paddingBottom: 40 },
  container: { width: "100%", maxWidth: 520, alignSelf: "center" },

  /* header */
  header: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    marginTop: 10,
    marginBottom: 24,
  },
  pill: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: C.glass,
  },
  dotWrap: { width: 14, height: 14, alignItems: "center", justifyContent: "center" },
  dotPulse: { position: "absolute", width: 9, height: 9, borderRadius: 5, backgroundColor: C.accent2 },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: C.accent2 },
  pillText: { color: C.muted, fontSize: 12.5, fontWeight: "600", letterSpacing: 0.3 },
  title: {
    color: C.text,
    fontSize: 38,
    lineHeight: 42,
    fontWeight: "800",
    letterSpacing: -1.4,
    marginTop: 16,
  },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(34,211,238,0.35)",
    backgroundColor: "rgba(34,211,238,0.08)",
  },

  /* welcome hero */
  welcome: {
    padding: 22,
    borderRadius: 30,
    marginBottom: 18,
    overflow: "hidden",
    shadowColor: "#A78BFA",
    shadowOpacity: 0.45,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 12 },
    elevation: 10,
  },
  circleBig: {
    position: "absolute",
    width: 190,
    height: 190,
    borderRadius: 95,
    right: -50,
    top: -60,
    backgroundColor: "rgba(255,255,255,0.14)",
  },
  circleSmall: {
    position: "absolute",
    width: 90,
    height: 90,
    borderRadius: 45,
    right: 50,
    bottom: -40,
    backgroundColor: "rgba(255,255,255,0.10)",
  },
  welcomeIcon: {
    width: 42,
    height: 42,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.22)",
    marginBottom: 18,
  },
  welcomeText: { fontSize: 25, fontWeight: "800", color: "#fff", letterSpacing: -0.6 },
  description: { color: "rgba(255,255,255,0.8)", marginTop: 6, fontSize: 14.5 },

  /* stats */
  statsContainer: { flexDirection: "row", gap: 12, marginBottom: 28 },
  statCard: {
    flex: 1,
    padding: 16,
    borderRadius: 26,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: C.glass,
  },
  statTop: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 16 },
  statIcon: {
    width: 42,
    height: 42,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
  },
  bars: { flexDirection: "row", alignItems: "flex-end", gap: 3, height: 30 },
  bar: { width: 4, borderRadius: 2 },
  statNumber: { fontSize: 34, fontWeight: "800", color: C.text, letterSpacing: -1.2 },
  statLabel: { fontSize: 13, color: C.muted, marginTop: 3 },

  /* section */
  sectionRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 14 },
  sectionTitle: { fontSize: 20, fontWeight: "800", color: C.text, letterSpacing: -0.4 },
  sectionHint: { fontSize: 12.5, color: C.muted, fontWeight: "600" },

  /* menu */
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    padding: 14,
    borderRadius: 26,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: C.glass,
  },
  menuIcon: {
    width: 56,
    height: 56,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOpacity: 0.35,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
  menuText: { fontSize: 16.5, fontWeight: "800", color: C.text, letterSpacing: -0.2 },
  menuDesc: { fontSize: 13, color: C.muted, marginTop: 3 },
  arrow: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: "rgba(255,255,255,0.08)",
  },

  /* logout */
  logoutButton: {
    height: 56,
    borderRadius: 999,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    marginTop: 26,
    borderWidth: 1,
    borderColor: "rgba(248,113,113,0.35)",
    backgroundColor: "rgba(248,113,113,0.10)",
  },
  logoutText: { color: "#FCA5A5", fontSize: 16, fontWeight: "800" },
});