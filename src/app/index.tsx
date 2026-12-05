import React, { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Animated,
  Easing,
  useWindowDimensions,
  TextInputProps,
  Alert,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { BlurView } from "expo-blur";
import { Ionicons } from "@expo/vector-icons";
import { Redirect, router } from "expo-router";
import { signInWithEmailAndPassword, signOut } from "firebase/auth";
import { auth, db } from "@/config/firebaseConfig";
import { doc, getDoc } from "firebase/firestore";
import { useAuth } from "@/context/AuthContext";
import AsyncStorage from "@react-native-async-storage/async-storage";

const C = {
  bg: "#07070B",
  text: "#FFFFFF",
  muted: "rgba(255,255,255,0.55)",
  border: "rgba(255,255,255,0.10)",
  glass: "rgba(255,255,255,0.05)",
  accent: "#A78BFA",
  accent2: "#22D3EE",
  accent3: "#F472B6",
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
    Animated.spring(scale, {
      toValue: v,
      useNativeDriver: true,
      speed: 40,
      bounciness: 6,
    }).start();
  return (
    <Pressable
      onPressIn={() => to(0.96)}
      onPressOut={() => to(1)}
      onPress={onPress}
    >
      <Animated.View style={[style, { transform: [{ scale }] }]}>
        {children}
      </Animated.View>
    </Pressable>
  );
}

/* ---------- Floating label input ---------- */
function FloatingInput({
  label,
  icon,
  value,
  right,
  ...props
}: TextInputProps & {
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  value: string;
  right?: React.ReactNode;
}) {
  const [focused, setFocused] = useState(false);
  const anim = useRef(new Animated.Value(value ? 1 : 0)).current;
  const focus = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(anim, {
      toValue: focused || value ? 1 : 0,
      duration: 180,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
    Animated.timing(focus, {
      toValue: focused ? 1 : 0,
      duration: 200,
      useNativeDriver: false,
    }).start();
  }, [focused, value]);

  const labelTop = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [19, 9],
  });
  const labelSize = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [16, 11.5],
  });
  const borderColor = focus.interpolate({
    inputRange: [0, 1],
    outputRange: [C.border, C.accent],
  });
  const glow = focus.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 0.55],
  });

  return (
    <Animated.View
      style={[
        styles.inputBox,
        {
          borderColor,
          shadowColor: C.accent,
          shadowOpacity: glow,
          shadowRadius: 14,
          shadowOffset: { width: 0, height: 0 },
        },
      ]}
    >
      <Ionicons name={icon} size={20} color={focused ? C.accent : C.muted} />
      <View style={{ flex: 1, marginLeft: 12, justifyContent: "center" }}>
        <Animated.Text
          pointerEvents="none"
          style={{
            position: "absolute",
            top: labelTop,
            fontSize: labelSize,
            color: focused ? C.accent : C.muted,
          }}
        >
          {label}
        </Animated.Text>
        <TextInput
          {...props}
          value={value}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          style={styles.textInput}
          selectionColor={C.accent}
        />
      </View>
      {right}
    </Animated.View>
  );
}

/* ---------- Floating book covers ---------- */
function BookStack() {
  const float = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(float, {
          toValue: 1,
          duration: 2600,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(float, {
          toValue: 0,
          duration: 2600,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ]),
    ).start();
  }, []);
  const y = float.interpolate({ inputRange: [0, 1], outputRange: [0, -10] });

  const Book = ({
    colors,
    rotate,
    left,
    top,
    icon,
    z,
  }: {
    colors: [string, string];
    rotate: string;
    left: number;
    top: number;
    icon: keyof typeof Ionicons.glyphMap;
    z: number;
  }) => (
    <LinearGradient
      colors={colors}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[styles.book, { left, top, zIndex: z, transform: [{ rotate }] }]}
    >
      <Ionicons name={icon} size={22} color="rgba(255,255,255,0.9)" />
      <View style={{ gap: 5 }}>
        <View style={[styles.bookLine, { width: 44 }]} />
        <View style={[styles.bookLine, { width: 30, opacity: 0.5 }]} />
      </View>
    </LinearGradient>
  );

  return (
    <Animated.View style={[styles.stack, { transform: [{ translateY: y }] }]}>
      <Book
        colors={["#7C3AED", "#22D3EE"]}
        rotate="-14deg"
        left={6}
        top={22}
        icon="planet-outline"
        z={1}
      />
      <Book
        colors={["#F472B6", "#FB923C"]}
        rotate="12deg"
        left={118}
        top={22}
        icon="heart-outline"
        z={1}
      />
      <Book
        colors={["#A78BFA", "#F472B6"]}
        rotate="0deg"
        left={62}
        top={0}
        icon="sparkles-outline"
        z={2}
      />
    </Animated.View>
  );
}

/* ---------- Screen ---------- */
export default function login() {
  const { width } = useWindowDimensions();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [userLoading, setLoading] = useState(false);
  const [sessionAvailable, setSessionAvailable] = useState(false);

  const { user, role, loading, signInWithGoogle } = useAuth();
  useEffect(() => {
    const checkSession = async () => {
      try {
        const loginTime = await AsyncStorage.getItem("loginTime");

        if (loginTime) {
          const sevenDays = 7 * 24 * 60 * 60 * 1000;
          const elapsedTime = Date.now() - Number(loginTime);

          if (elapsedTime >= sevenDays) {
            await signOut(auth);
            await AsyncStorage.removeItem("loginTime");
          }
        }
      } catch (error) {
        console.log("Session checking error:", error);
      } finally {
        setSessionAvailable(true);
      }
    };

    checkSession();
  }, []);

  const enter = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(enter, {
      toValue: 1,
      duration: 900,
      easing: Easing.out(Easing.exp),
      useNativeDriver: true,
    }).start();
  }, []);
  const fade = {
    opacity: enter,
    transform: [
      {
        translateY: enter.interpolate({
          inputRange: [0, 1],
          outputRange: [30, 0],
        }),
      },
    ],
  };

  const handleLogin = async () => {
    if (!email.trim() || !password) {
      Alert.alert("Validation Error", "Please enter email and password");
      return;
    }
    try {
      console.log("email :", email);
      console.log("email :", password);
      setLoading(true);
      const validUser = await signInWithEmailAndPassword(
        auth,
        email.trim(),
        password,
      );

      const uid = validUser.user.uid;
      const userDoc = await getDoc(doc(db, "users", uid));

      if (!userDoc.exists()) {
        alert("User details not found");
        return;
      }

      const role = userDoc.data().role;

      await AsyncStorage.setItem("loginTime", Date.now().toString());
      setSessionAvailable(true);

      if (role === "admin") {
        router.replace("/admin/adminDashboard");
      } else if (role === "customer") {
        router.replace("/customers/customerDashboard");
      } else {
        Alert.alert("Error", "User role not found");
      }
    } catch (error: any) {
      console.log("Firebase Auth Error Code:", error.code);
      console.log("Firebase Auth Error Message:", error.message);
      console.log("Full Error:", error);
      //   console.log("Login Error:", error);

      //   if (error.code === "auth/invalid-credential") {
      //     Alert.alert("Login Failed", "Invalid email or password");
      //   } else if (error.code === "auth/network-request-failed") {
      //     Alert.alert("Network Error", "Please check your internet connection");
      //   } else {
      //     Alert.alert("Login Failed", "Something went wrong. Please try again.");
      //   }
    } finally {
      //   setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    try {
      const userRole = await signInWithGoogle();

      if (userRole === "customer") {
        router.replace("/customers/customerDashboard");
      } else if (userRole === "admin") {
        router.replace("/admin/adminDashboard");
      } else {
        Alert.alert("Login Error", "User role not found.");
      }
    } catch (error: any) {
      console.log("Google Login Error:", error);

      Alert.alert(
        "Google Sign-In Failed",
        error.message || "Please try again.",
      );
    }
  };

  if (loading || !sessionAvailable) {
    return (
      <View style={{ flex: 1, justifyContent: "center" }}>
        <ActivityIndicator size="large" color="#6C3CE9" />
      </View>
    );
  }

  if (user && role === "admin") {
    return <Redirect href="/admin/adminDashboard" />;
  }

  if (user && role === "customer") {
    return <Redirect href="/customers/customerDashboard" />;
  }
  return (
    <View style={styles.root}>
      {/* Aurora background */}
      <LinearGradient
        colors={["rgba(124,58,237,0.55)", "transparent"]}
        style={[
          styles.orb,
          {
            width: width * 1.2,
            height: width * 1.2,
            top: -width * 0.5,
            left: -width * 0.4,
          },
        ]}
      />
      <LinearGradient
        colors={["rgba(34,211,238,0.35)", "transparent"]}
        style={[
          styles.orb,
          {
            width: width * 1.1,
            height: width * 1.1,
            bottom: -width * 0.5,
            right: -width * 0.5,
          },
        ]}
      />
      <LinearGradient
        colors={["rgba(244,114,182,0.28)", "transparent"]}
        style={[
          styles.orb,
          {
            width: width * 0.8,
            height: width * 0.8,
            top: "35%",
            right: -width * 0.45,
          },
        ]}
      />

      <SafeAreaView style={{ flex: 1 }}>
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === "ios" ? "padding" : "height"}
        >
          <ScrollView
            contentContainerStyle={styles.scroll}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <Animated.View style={[styles.container, fade]}>
              {/* Hero */}
              <View style={{ alignItems: "center" }}>
                <BookStack />
                <View style={styles.pill}>
                  <View style={styles.dot} />
                  <Text style={styles.pillText}>Pagelight · Book Reviews</Text>
                </View>
                <Text style={styles.title}>Read. Rate.{"\n"}Remember.</Text>
                <Text style={styles.subtitle}>
                  Your reading life, beautifully organized.
                </Text>
              </View>

              {/* Glass card */}
              <BlurView
                intensity={Platform.OS === "ios" ? 40 : 25}
                tint="dark"
                style={styles.card}
              >
                <View style={{ gap: 14 }}>
                  <FloatingInput
                    label="Email address"
                    icon="mail-outline"
                    value={email}
                    onChangeText={setEmail}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    autoCorrect={false}
                  />
                  <FloatingInput
                    label="Password"
                    icon="lock-closed-outline"
                    value={password}
                    onChangeText={setPassword}
                    secureTextEntry={!showPassword}
                    autoCapitalize="none"
                    right={
                      <Pressable
                        onPress={() => setShowPassword(!showPassword)}
                        hitSlop={12}
                      >
                        <Ionicons
                          name={
                            showPassword ? "eye-off-outline" : "eye-outline"
                          }
                          size={20}
                          color={C.muted}
                        />
                      </Pressable>
                    }
                  />
                </View>

                <Pressable style={styles.forgot}>
                  <Text style={styles.forgotText}>Forgot password?</Text>
                </Pressable>

                {/* Primary button */}
                <PressScale onPress={handleLogin} style={styles.primary}>
                  <Text style={styles.primaryText}>Sign in</Text>
                  <View style={styles.arrow}>
                    <Ionicons name="arrow-forward" size={18} color="#fff" />
                  </View>
                </PressScale>

                {/* Passkey */}
                <PressScale style={styles.passkey}>
                  <Ionicons name="finger-print" size={22} color={C.accent2} />
                  <Text style={styles.passkeyText}>Continue with Passkey</Text>
                </PressScale>

                {/* Divider */}
                <View style={styles.dividerRow}>
                  <View style={styles.line} />
                  <Text style={styles.dividerText}>or</Text>
                  <View style={styles.line} />
                </View>

                {/* Social */}

                <View style={styles.socialRow}>
                  {(["logo-google"] as const).map(
                    (n) => (
                      <PressScale
                        key={n}
                        style={styles.social}
                        onPress={
                          n === "logo-google" ? handleGoogleLogin : undefined
                        }
                      >
                        <Ionicons name={n} size={22} color="#fff" />
                      </PressScale>
                    ),
                  )}
                </View>
              </BlurView>

              {/* Footer */}
              <View style={styles.footer}>
                <Text style={styles.footerText}>New here? </Text>
                <Pressable onPress={() => router.push("/register")}>
                  <Text style={styles.footerLink}>Create an account</Text>
                </Pressable>
              </View>
            </Animated.View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg, overflow: "hidden" },
  orb: { position: "absolute", borderRadius: 999 },
  scroll: { flexGrow: 1, justifyContent: "center", padding: 22 },
  container: { width: "100%", maxWidth: 440, alignSelf: "center" },

  /* hero */
  stack: { width: 200, height: 150, marginBottom: 14 },
  book: {
    position: "absolute",
    width: 76,
    height: 108,
    borderRadius: 14,
    padding: 10,
    justifyContent: "space-between",
    shadowColor: "#000",
    shadowOpacity: 0.45,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
    elevation: 10,
  },
  bookLine: {
    height: 4,
    borderRadius: 2,
    backgroundColor: "rgba(255,255,255,0.85)",
  },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: C.glass,
  },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: C.accent2 },
  pillText: {
    color: C.muted,
    fontSize: 12.5,
    fontWeight: "600",
    letterSpacing: 0.3,
  },
  title: {
    color: C.text,
    fontSize: 42,
    lineHeight: 46,
    fontWeight: "800",
    letterSpacing: -1.5,
    textAlign: "center",
    marginTop: 18,
  },
  subtitle: {
    color: C.muted,
    fontSize: 15.5,
    marginTop: 10,
    marginBottom: 26,
    textAlign: "center",
  },

  /* card */
  card: {
    borderRadius: 32,
    padding: 20,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: C.glass,
  },
  inputBox: {
    flexDirection: "row",
    alignItems: "center",
    height: 62,
    paddingHorizontal: 16,
    borderRadius: 20,
    borderWidth: 1.2,
    backgroundColor: "rgba(255,255,255,0.04)",
  },
  textInput: {
    color: C.text,
    fontSize: 16,
    height: 62,
    paddingTop: 20,
    paddingBottom: 0,
  },
  forgot: { alignSelf: "flex-end", marginTop: 14, marginBottom: 18 },
  forgotText: { color: C.accent, fontSize: 13, fontWeight: "600" },

  primary: {
    height: 58,
    borderRadius: 999,
    backgroundColor: "#fff",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    shadowColor: C.accent,
    shadowOpacity: 0.5,
    shadowRadius: 22,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
  primaryText: {
    color: "#0B0B12",
    fontSize: 17,
    fontWeight: "800",
    letterSpacing: -0.2,
  },
  arrow: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "#0B0B12",
    alignItems: "center",
    justifyContent: "center",
  },
  passkey: {
    height: 54,
    borderRadius: 999,
    marginTop: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    borderWidth: 1,
    borderColor: "rgba(34,211,238,0.35)",
    backgroundColor: "rgba(34,211,238,0.08)",
  },
  passkeyText: { color: C.text, fontSize: 15, fontWeight: "700" },

  dividerRow: {
    flexDirection: "row",
    alignItems: "center",
    marginVertical: 20,
  },
  line: { flex: 1, height: 1, backgroundColor: C.border },
  dividerText: { color: C.muted, marginHorizontal: 14, fontSize: 12.5 },

  socialRow: { flexDirection: "row", justifyContent: "center", gap: 14 },
  social: {
    width: 64,
    height: 54,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: "rgba(255,255,255,0.06)",
  },

  footer: { flexDirection: "row", justifyContent: "center", marginTop: 26 },
  footerText: { color: C.muted, fontSize: 14 },
  footerLink: { color: C.text, fontSize: 14, fontWeight: "800" },
});
