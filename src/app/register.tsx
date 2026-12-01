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
  ActivityIndicator,
  useWindowDimensions,
  TextInputProps,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { BlurView } from "expo-blur";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { createUserWithEmailAndPassword, updateProfile } from "firebase/auth";
import { auth, db } from "../config/firebaseConfig"; // <- your firebase config file exporting `auth`
import { doc, setDoc } from "firebase/firestore";
import { registerUser } from "@/service/userService";

const C = {
  bg: "#07070B",
  text: "#FFFFFF",
  muted: "rgba(255,255,255,0.55)",
  border: "rgba(255,255,255,0.10)",
  glass: "rgba(255,255,255,0.05)",
  accent: "#A78BFA",
  accent2: "#22D3EE",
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
    <Pressable onPressIn={() => to(0.96)} onPressOut={() => to(1)} onPress={onPress}>
      <Animated.View style={[style, { transform: [{ scale }] }]}>{children}</Animated.View>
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
    Animated.timing(focus, { toValue: focused ? 1 : 0, duration: 200, useNativeDriver: false }).start();
  }, [focused, value]);

  const labelTop = anim.interpolate({ inputRange: [0, 1], outputRange: [19, 9] });
  const labelSize = anim.interpolate({ inputRange: [0, 1], outputRange: [16, 11.5] });
  const borderColor = focus.interpolate({ inputRange: [0, 1], outputRange: [C.border, C.accent] });
  const glow = focus.interpolate({ inputRange: [0, 1], outputRange: [0, 0.55] });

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
          style={{ position: "absolute", top: labelTop, fontSize: labelSize, color: focused ? C.accent : C.muted }}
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

/* ---------- Firebase error messages ---------- */
const friendlyError = (code?: string) => {
  switch (code) {
    case "auth/email-already-in-use":
      return "This email is already registered. Try signing in.";
    case "auth/invalid-email":
      return "Please enter a valid email address.";
    case "auth/weak-password":
      return "Password is too weak. Use at least 6 characters.";
    case "auth/network-request-failed":
      return "Network error. Check your connection and try again.";
    case "auth/too-many-requests":
      return "Too many attempts. Please try again later.";
    default:
      return "Something went wrong. Please try again.";
  }
};

/* ---------- Screen ---------- */
export default function Register() {
  const router = useRouter();
  const { width } = useWindowDimensions();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [agree, setAgree] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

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
    transform: [{ translateY: enter.interpolate({ inputRange: [0, 1], outputRange: [30, 0] }) }],
  };

  const strength = Math.min(
    4,
    [password.length >= 8, /[A-Z]/.test(password), /[0-9]/.test(password), /[^A-Za-z0-9]/.test(password)].filter(
      Boolean
    ).length
  );
  const strengthLabels = ["", "Weak", "Fair", "Good", "Strong"];
  const strengthColors = ["transparent", "#F87171", "#FBBF24", "#22D3EE", "#34D399"];

  const handleRegister = async () => {
    setError("");

    if (!name.trim() || !email.trim() || !password || !confirm) {
      setError("Please fill in all fields.");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }
    if (!agree) {
      setError("Please accept the Terms and Privacy Policy.");
      return;
    }

    try {
      setLoading(true);
      await registerUser(name,email.trim(), password,"customer");
    //   go to login
      router.replace("/"); 
    } catch (e: any) {
      await setError(friendlyError(e?.code));
        Alert.alert("Registration Failed", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.root}>
      {/* Aurora background */}
      <LinearGradient
        colors={["rgba(124,58,237,0.55)", "transparent"]}
        style={[styles.orb, { width: width * 1.2, height: width * 1.2, top: -width * 0.5, right: -width * 0.4 }]}
      />
      <LinearGradient
        colors={["rgba(34,211,238,0.32)", "transparent"]}
        style={[styles.orb, { width: width * 1.1, height: width * 1.1, bottom: -width * 0.5, left: -width * 0.5 }]}
      />
      <LinearGradient
        colors={["rgba(244,114,182,0.26)", "transparent"]}
        style={[styles.orb, { width: width * 0.8, height: width * 0.8, top: "40%", left: -width * 0.45 }]}
      />

      <SafeAreaView style={{ flex: 1 }}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
          <ScrollView
            contentContainerStyle={styles.scroll}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <Animated.View style={[styles.container, fade]}>
              {/* Back button */}
              <Pressable onPress={() => router.back()} style={styles.backBtn} hitSlop={10}>
                <Ionicons name="chevron-back" size={22} color="#fff" />
              </Pressable>

              {/* Header */}
              <View style={styles.header}>
                <View style={styles.pill}>
                  <View style={styles.dot} />
                  <Text style={styles.pillText}>Join Pagelight</Text>
                </View>
                <Text style={styles.title}>Create your{"\n"}account</Text>
                <Text style={styles.subtitle}>Start rating and reviewing the books you love.</Text>
              </View>

              {/* Glass card */}
              <BlurView intensity={Platform.OS === "ios" ? 40 : 25} tint="dark" style={styles.card}>
                <View style={{ gap: 14 }}>
                  <FloatingInput
                    label="Full name"
                    icon="person-outline"
                    value={name}
                    onChangeText={setName}
                    autoCapitalize="words"
                  />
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
                      <Pressable onPress={() => setShowPassword(!showPassword)} hitSlop={12}>
                        <Ionicons
                          name={showPassword ? "eye-off-outline" : "eye-outline"}
                          size={20}
                          color="rgba(255,255,255,0.55)"
                        />
                      </Pressable>
                    }
                  />

                  {/* Password strength */}
                  {password.length > 0 && (
                    <View>
                      <View style={styles.strengthRow}>
                        {[1, 2, 3, 4].map((i) => (
                          <View
                            key={i}
                            style={[
                              styles.strengthBar,
                              { backgroundColor: i <= strength ? strengthColors[strength] : "rgba(255,255,255,0.12)" },
                            ]}
                          />
                        ))}
                      </View>
                      <Text style={[styles.strengthText, { color: strengthColors[strength] }]}>
                        {strengthLabels[strength]} password
                      </Text>
                    </View>
                  )}

                  <FloatingInput
                    label="Confirm password"
                    icon="shield-checkmark-outline"
                    value={confirm}
                    onChangeText={setConfirm}
                    secureTextEntry={!showPassword}
                    autoCapitalize="none"
                    right={
                      confirm.length > 0 ? (
                        <Ionicons
                          name={confirm === password ? "checkmark-circle" : "close-circle"}
                          size={20}
                          color={confirm === password ? "#22D3EE" : "#F87171"}
                        />
                      ) : undefined
                    }
                  />
                </View>

                {/* Terms */}
                <Pressable style={styles.checkRow} onPress={() => setAgree(!agree)}>
                  <View style={[styles.checkbox, agree && styles.checkboxOn]}>
                    {agree && <Ionicons name="checkmark" size={14} color="#0B0B12" />}
                  </View>
                  <Text style={styles.checkText}>
                    I agree to the <Text style={styles.checkLink}>Terms</Text> and{" "}
                    <Text style={styles.checkLink}>Privacy Policy</Text>
                  </Text>
                </Pressable>

                {/* Error */}
                {!!error && (
                  <View style={styles.errorBox}>
                    <Ionicons name="alert-circle-outline" size={18} color="#F87171" />
                    <Text style={styles.errorText}>{error}</Text>
                  </View>
                )}

                {/* Create account button */}
                <PressScale onPress={loading ? undefined : handleRegister} style={[styles.primary, loading && { opacity: 0.7 }]}>
                  {loading ? (
                    <ActivityIndicator color="#0B0B12" />
                  ) : (
                    <>
                      <Text style={styles.primaryText}>Create account</Text>
                      <View style={styles.arrow}>
                        <Ionicons name="arrow-forward" size={18} color="#fff" />
                      </View>
                    </>
                  )}
                </PressScale>

                {/* Divider */}
                <View style={styles.dividerRow}>
                  <View style={styles.line} />
                  <Text style={styles.dividerText}>or sign up with</Text>
                  <View style={styles.line} />
                </View>

                {/* Social */}
                <View style={styles.socialRow}>
                  {(["logo-google", "logo-apple", "logo-github"] as const).map((n) => (
                    <PressScale key={n} style={styles.social}>
                      <Ionicons name={n} size={22} color="#fff" />
                    </PressScale>
                  ))}
                </View>
              </BlurView>

              {/* Footer */}
              <View style={styles.footer}>
                <Text style={styles.footerText}>Already have an account? </Text>
                <Pressable onPress={() => router.back()}>
                  <Text style={styles.footerLink}>Sign in</Text>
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
  root: { flex: 1, backgroundColor: "#07070B", overflow: "hidden" },
  orb: { position: "absolute", borderRadius: 999 },
  scroll: { flexGrow: 1, justifyContent: "center", padding: 22 },
  container: { width: "100%", maxWidth: 440, alignSelf: "center" },

  backBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.10)",
    backgroundColor: "rgba(255,255,255,0.06)",
    marginBottom: 18,
  },

  header: { marginBottom: 24 },
  pill: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.10)",
    backgroundColor: "rgba(255,255,255,0.05)",
  },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: "#22D3EE" },
  pillText: { color: "rgba(255,255,255,0.55)", fontSize: 12.5, fontWeight: "600", letterSpacing: 0.3 },
  title: {
    color: "#fff",
    fontSize: 38,
    lineHeight: 42,
    fontWeight: "800",
    letterSpacing: -1.4,
    marginTop: 16,
  },
  subtitle: { color: "rgba(255,255,255,0.55)", fontSize: 15, marginTop: 8 },

  card: {
    borderRadius: 32,
    padding: 20,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.10)",
    backgroundColor: "rgba(255,255,255,0.05)",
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
    color: "#fff",
    fontSize: 16,
    height: 62,
    paddingTop: 20,
    paddingBottom: 0,
  },

  strengthRow: { flexDirection: "row", gap: 6 },
  strengthBar: { flex: 1, height: 4, borderRadius: 2 },
  strengthText: { fontSize: 12, fontWeight: "600", marginTop: 6 },

  checkRow: { flexDirection: "row", alignItems: "center", gap: 12, marginTop: 18, marginBottom: 18 },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 7,
    borderWidth: 1.5,
    borderColor: "rgba(255,255,255,0.3)",
    alignItems: "center",
    justifyContent: "center",
  },
  checkboxOn: { backgroundColor: "#fff", borderColor: "#fff" },
  checkText: { flex: 1, color: "rgba(255,255,255,0.6)", fontSize: 13, lineHeight: 19 },
  checkLink: { color: "#A78BFA", fontWeight: "700" },

  errorBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 12,
    borderRadius: 14,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "rgba(248,113,113,0.35)",
    backgroundColor: "rgba(248,113,113,0.10)",
  },
  errorText: { flex: 1, color: "#FCA5A5", fontSize: 13 },

  primary: {
    height: 58,
    borderRadius: 999,
    backgroundColor: "#fff",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    shadowColor: "#A78BFA",
    shadowOpacity: 0.5,
    shadowRadius: 22,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
  primaryText: { color: "#0B0B12", fontSize: 17, fontWeight: "800", letterSpacing: -0.2 },
  arrow: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "#0B0B12",
    alignItems: "center",
    justifyContent: "center",
  },

  dividerRow: { flexDirection: "row", alignItems: "center", marginVertical: 20 },
  line: { flex: 1, height: 1, backgroundColor: "rgba(255,255,255,0.10)" },
  dividerText: { color: "rgba(255,255,255,0.55)", marginHorizontal: 14, fontSize: 12.5 },

  socialRow: { flexDirection: "row", justifyContent: "center", gap: 14 },
  social: {
    width: 64,
    height: 54,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.10)",
    backgroundColor: "rgba(255,255,255,0.06)",
  },

  footer: { flexDirection: "row", justifyContent: "center", marginTop: 26 },
  footerText: { color: "rgba(255,255,255,0.55)", fontSize: 14 },
  footerLink: { color: "#fff", fontSize: 14, fontWeight: "800" },
});