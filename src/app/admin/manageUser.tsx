import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  Modal,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Animated,
  Easing,
  useWindowDimensions,
  TextInputProps,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { CreateUser, Role, User, UStatus } from "@/DTO/userDTO";
import { getAllUsers, registerUser, updateUser } from "@/service/userService";

/* ---------- Sample data ---------- */

const COVERS: [string, string][] = [
  ["#7C3AED", "#22D3EE"],
  ["#F472B6", "#FB923C"],
  ["#A78BFA", "#F472B6"],
  ["#22D3EE", "#34D399"],
  ["#FB923C", "#FBBF24"],
];

const getRandomCover = (): [string, string] => {
  return COVERS[Math.floor(Math.random() * COVERS.length)];
};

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
  warn: "#FBBF24",
  ok: "#34D399",
};

const ROLE_META: Record<
  Role,
  {
    label: string;
    color: string;
    icon: keyof typeof Ionicons.glyphMap;
  }
> = {
  author: {
    label: "Author",
    color: C.pink,
    icon: "create",
  },
  customer: {
    label: "Customer",
    color: C.accent,
    icon: "person",
  },
  admin:{
    label: "admin",
    color: C.accent2,
    icon: "person",
  }
};

const initials = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");

/* ---------- Press animation ---------- */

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

/* ---------- Floating input ---------- */

function FloatingInput({
  label,
  icon,
  value,
  ...props
}: TextInputProps & {
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  value: string;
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

      <View
        style={{
          flex: 1,
          marginLeft: 12,
          justifyContent: "center",
        }}
      >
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
    </Animated.View>
  );
}

/* ---------- Avatar ---------- */

function Avatar({
  user,
  size = 60,
  online = true,
}: {
  user: User;
  size?: number;
  online?: boolean;
}) {
  return (
    <View style={{ width: size, height: size }}>
      <LinearGradient
        colors={user.colors}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{
          width: size,
          height: size,
          borderRadius: size * 0.36,
          alignItems: "center",
          justifyContent: "center",
          borderWidth: 1,
          borderColor: "rgba(255,255,255,0.35)",
          opacity: user.status === "blocked" ? 0.45 : 1,
        }}
      >
        <Text
          style={{
            color: "#fff",
            fontWeight: "800",
            fontSize: size * 0.34,
            letterSpacing: -0.5,
          }}
        >
          {initials(user.name)}
        </Text>
      </LinearGradient>

      {online && (
        <View
          style={[
            styles.dot,
            {
              backgroundColor: user.status === "active" ? C.ok : C.danger,
              width: size * 0.26,
              height: size * 0.26,
              borderRadius: size * 0.13,
            },
          ]}
        />
      )}
    </View>
  );
}

/* ---------- Role badge ---------- */

function RoleBadge({ role }: { role: Role }) {
  const m = ROLE_META[role];

  return (
    <View
      style={[
        styles.badge,
        {
          backgroundColor: m.color + "1F",
          borderColor: m.color + "55",
        },
      ]}
    >
      <Ionicons name={m.icon} size={11} color={m.color} />

      <Text style={[styles.badgeText, { color: m.color }]}>{m.label}</Text>
    </View>
  );
}

/* ---------- Status badge ---------- */

function StatusBadge({ status }: { status: UStatus }) {
  const color = status === "active" ? C.ok : C.danger;

  return (
    <View
      style={[
        styles.badge,
        {
          backgroundColor: color + "1F",
          borderColor: color + "55",
        },
      ]}
    >
      <View style={[styles.badgeDot, { backgroundColor: color }]} />

      <Text style={[styles.badgeText, { color }]}>
        {status === "active" ? "Active" : "Blocked"}
      </Text>
    </View>
  );
}

/* ---------- User detail popup ---------- */

function UserDetail({
  user,
  onClose,
  onToggleBlock,
}: {
  user: User | null;
  onClose: () => void;
  onToggleBlock: (id: string) => void;
}) {
  const pulse = useRef(new Animated.Value(0)).current;
  const enter = useRef(new Animated.Value(0)).current;

  const open = !!user;

  useEffect(() => {
    if (!open) return;

    enter.setValue(0);

    Animated.timing(enter, {
      toValue: 1,
      duration: 650,
      delay: 150,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();

    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: 2200,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0,
          duration: 2200,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ]),
    );

    loop.start();

    return () => loop.stop();
  }, [open]);

  const rise = {
    opacity: enter,
    transform: [
      {
        translateY: enter.interpolate({
          inputRange: [0, 1],
          outputRange: [20, 0],
        }),
      },
    ],
  };

  const glowScale = pulse.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.2],
  });

  const glowOpacity = pulse.interpolate({
    inputRange: [0, 1],
    outputRange: [0.45, 0.85],
  });

  return (
    <Modal
      visible={open}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={{ flex: 1 }}>
        <Pressable style={styles.backdrop} onPress={onClose} />

        {user && (
          <View style={styles.dSheet}>
            <LinearGradient
              colors={[user.colors[0] + "66", "transparent"]}
              style={styles.dAuroraA}
            />

            <LinearGradient
              colors={[user.colors[1] + "44", "transparent"]}
              style={styles.dAuroraB}
            />

            <LinearGradient
              colors={user.colors}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.dEdge}
            />

            <View style={styles.grabber} />

            <Pressable
              onPress={onClose}
              style={[styles.iconBtn, styles.dClose]}
              hitSlop={10}
            >
              <Ionicons name="close" size={20} color="#fff" />
            </Pressable>

            <ScrollView
              contentContainerStyle={styles.dBody}
              showsVerticalScrollIndicator={false}
            >
              <View style={styles.dAvatarWrap}>
                <Animated.View
                  style={[
                    styles.dGlow,
                    {
                      backgroundColor: user.colors[0],
                      opacity: glowOpacity,
                      transform: [{ scale: glowScale }],
                    },
                  ]}
                />

                <Avatar user={user} size={104} />
              </View>

              <Animated.View style={[{ alignItems: "center" }, rise]}>
                <Text style={styles.dName}>{user.name}</Text>

                <Text style={styles.dEmail}>{user.email}</Text>

                <View
                  style={{
                    flexDirection: "row",
                    gap: 8,
                    marginTop: 14,
                  }}
                >
                  <RoleBadge role={user.role} />
                  <StatusBadge status={user.status} />
                </View>
              </Animated.View>

              <Animated.View style={[styles.dTiles, rise]}>
                {[
                  {
                    icon: "book",
                    label: "Books",
                    value: String(user.books),
                    color: C.accent,
                  },
                  {
                    icon: "calendar-outline",
                    label: "Joined",
                    value: user.joined,
                    color: C.accent2,
                  },
                  {
                    icon: "finger-print",
                    label: "ID",
                    value: user.id.replace("U-", "#"),
                    color: C.warn,
                  },
                ].map((t) => (
                  <View key={t.label} style={styles.dTile}>
                    <Ionicons name={t.icon as any} size={17} color={t.color} />

                    <Text style={styles.dTileValue} numberOfLines={1}>
                      {t.value}
                    </Text>

                    <Text style={styles.dTileLabel}>{t.label}</Text>
                  </View>
                ))}
              </Animated.View>

              <Animated.View style={[styles.dInfo, rise]}>
                {[
                  {
                    icon: "mail-outline",
                    label: "Email",
                    value: user.email,
                  },
                  {
                    icon: "ribbon-outline",
                    label: "Role",
                    value: ROLE_META[user.role].label,
                  },
                  {
                    icon:
                      user.status === "active"
                        ? "checkmark-circle-outline"
                        : "ban-outline",
                    label: "Account",
                    value:
                      user.status === "active"
                        ? "Active – can sign in"
                        : "Blocked – cannot sign in",
                  },
                ].map((r, i, arr) => (
                  <View
                    key={r.label}
                    style={[styles.dRow, i < arr.length - 1 && styles.dRowLine]}
                  >
                    <View style={styles.dRowIcon}>
                      <Ionicons
                        name={r.icon as any}
                        size={16}
                        color={C.accent}
                      />
                    </View>

                    <View style={{ flex: 1 }}>
                      <Text style={styles.dRowLabel}>{r.label}</Text>

                      <Text style={styles.dRowValue} numberOfLines={1}>
                        {r.value}
                      </Text>
                    </View>
                  </View>
                ))}
              </Animated.View>
            </ScrollView>

            {/* Only Block / Unblock button */}

            <View style={styles.dActions}>
              <Pressable
                onPress={() => onToggleBlock(user.id)}
                style={({ pressed }) => [
                  styles.dMainWrap,
                  pressed && {
                    opacity: 0.9,
                    transform: [{ scale: 0.97 }],
                  },
                ]}
              >
                <LinearGradient
                  colors={
                    user.status === "active"
                      ? ["#F87171", "#FB923C"]
                      : ["#34D399", "#22D3EE"]
                  }
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.dMain}
                >
                  <Ionicons
                    name={
                      user.status === "active"
                        ? "ban-outline"
                        : "checkmark-circle-outline"
                    }
                    size={19}
                    color="#fff"
                  />

                  <Text style={styles.dMainText}>
                    {user.status === "active" ? "Block user" : "Unblock user"}
                  </Text>
                </LinearGradient>
              </Pressable>
            </View>
          </View>
        )}
      </View>
    </Modal>
  );
}

/* ---------- Manage Users Screen ---------- */

export default function ManageUsers() {
  const router = useRouter();
  const { width } = useWindowDimensions();

  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);

  const [query, setQuery] = useState("");

  const [filter, setFilter] = useState<"all" | "active" | "blocked">("all");

  // Add user popup
  const [sheetOpen, setSheetOpen] = useState(false);

  const [fName, setFName] = useState("");
  const [fEmail, setFEmail] = useState("");
  const [fPassword, setFPassword] = useState("");

  const [fRole, setFRole] = useState<Role>("customer");
  const [fStatus, setFStatus] = useState<UStatus>("active");

  const [detailId, setDetailId] = useState<string | null>(null);

  const detailUser = users.find((u) => u.id === detailId) ?? null;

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

  /* ---------- Statistics ---------- */

  const stats = useMemo(
    () => ({
      total: users.length,
      active: users.filter((u) => u.status === "active").length,
      blocked: users.filter((u) => u.status === "blocked").length,
    }),
    [users],
  );

  /* ---------- Load users ---------- */

  useEffect(() => {
    const loadUsers = async () => {
      try {
        const savedUserList = await getAllUsers();

        if (Array.isArray(savedUserList)) {
          const usersWithColors: User[] = savedUserList.map((user) => ({
            ...user,
            colors: getRandomCover(),
          }));

          setUsers(usersWithColors);

          console.log("Users:", usersWithColors);
        } else {
          setUsers([]);
        }
      } catch (error) {
        console.log("Error loading users:", error);
      } finally {
        setLoading(false);
      }
    };

    loadUsers();
  }, []);

  /* ---------- Search and filter ---------- */

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();

    return users.filter(
      (u) =>
        (filter === "all" || u.status === filter) &&
        (!q ||
          u.name.toLowerCase().includes(q) ||
          u.email.toLowerCase().includes(q)),
    );
  }, [users, query, filter]);

  /* ---------- Open Add User ---------- */

  const openAdd = () => {
    setFName("");
    setFEmail("");
    setFPassword("");

    setFRole("customer");
    setFStatus("active");

    setSheetOpen(true);
  };

  /* ---------- Register User ---------- */

  const saveUser = async () => {
    if (!fName.trim() || !fEmail.trim()) {
      Alert.alert(
        "Missing details",
        "Please enter the user's name and email address.",
      );
      return;
    }

    if (fPassword.length < 6) {
      Alert.alert(
        "Invalid password",
        "Password must contain at least 6 characters.",
      );
      return;
    }

    try {
      const newUser: CreateUser = {
        name: fName.trim(),
        email: fEmail.trim(),
        password: fPassword.trim(),
        role: fRole,
        status: fStatus,
        joined: "Now",
        books: 0,
        colors: getRandomCover(),
      };

      const result = await registerUser(
        newUser.name,
        newUser.email,
        newUser.password,
        newUser.role,
      );

      if (Array.isArray(result)) {
        const usersWithColors: User[] = result.map((user) => ({
          ...user,
          joined: "Now",
          colors: getRandomCover(),
        }));

        setUsers(usersWithColors);
      } else {
        // Refresh the user list after registration
        const updatedList = await getAllUsers();

        if (Array.isArray(updatedList)) {
          const usersWithColors: User[] = updatedList.map((user) => ({
            ...user,
            colors: getRandomCover(),
          }));

          setUsers(usersWithColors);
        }
      }

      setSheetOpen(false);

      Alert.alert("Success", "User registered successfully.");
    } catch (error: any) {
      console.log("Register user error:", error);

      Alert.alert(
        "Registration failed",
        error?.message || "Unable to register user.",
      );
    }
  };

  /* ---------- Block / Unblock ---------- */

  const toggleBlock = async(id: string) => {
    const selectedUser=users.find((b)=> b.id === id)
    if (!selectedUser) return;
    
         const newStatus =selectedUser.status === "active" ? "blocked" : "active";
             await updateUser(id, { status: newStatus });
     
    setUsers((prev) =>
      prev.map((u) =>
        u.id === id
          ? {
              ...u,
              status: u.status === "active" ? "blocked" : "active",
            }
          : u,
      ),
    );
  };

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
        colors={["rgba(34,211,238,0.30)", "transparent"]}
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
        colors={["rgba(244,114,182,0.24)", "transparent"]}
        style={[
          styles.orb,
          {
            width: width * 0.8,
            height: width * 0.8,
            top: "38%",
            right: -width * 0.45,
          },
        ]}
      />

      <SafeAreaView style={{ flex: 1 }}>
        <Animated.View style={[{ flex: 1 }, fade]}>
          <ScrollView
            contentContainerStyle={styles.scroll}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.container}>
              {/* Top bar */}

              <View style={styles.topBar}>
                <Pressable
                  onPress={() => router.back()}
                  style={styles.iconBtn}
                  hitSlop={10}
                >
                  <Ionicons name="chevron-back" size={22} color="#fff" />
                </Pressable>

                <View style={styles.pill}>
                  <Ionicons
                    name="shield-checkmark"
                    size={14}
                    color={C.accent2}
                  />

                  <Text style={styles.pillText}>Admin</Text>
                </View>
              </View>

              <Text style={styles.title}>Manage{"\n"}users</Text>

              <Text style={styles.subtitle}>
                Control who can access your library and what they can do.
              </Text>

              {/* Statistics */}

              <View style={styles.statsRow}>
                {[
                  {
                    label: "Total",
                    value: stats.total,
                    icon: "people-outline",
                    color: C.accent,
                  },
                  {
                    label: "Active",
                    value: stats.active,
                    icon: "pulse-outline",
                    color: C.ok,
                  },
                  {
                    label: "Blocked",
                    value: stats.blocked,
                    icon: "ban-outline",
                    color: C.danger,
                  },
                ].map((s) => (
                  <View key={s.label} style={styles.statCard}>
                    <View
                      style={[
                        styles.statIcon,
                        {
                          backgroundColor: s.color + "26",
                        },
                      ]}
                    >
                      <Ionicons
                        name={s.icon as any}
                        size={18}
                        color={s.color}
                      />
                    </View>

                    <Text style={styles.statValue}>{s.value}</Text>

                    <Text style={styles.statLabel}>{s.label}</Text>
                  </View>
                ))}
              </View>

              {/* Search */}

              <View style={styles.search}>
                <Ionicons name="search-outline" size={20} color={C.muted} />

                <TextInput
                  value={query}
                  onChangeText={setQuery}
                  placeholder="Search name or email"
                  placeholderTextColor="rgba(255,255,255,0.35)"
                  style={styles.searchInput}
                  selectionColor={C.accent}
                  autoCorrect={false}
                  autoCapitalize="none"
                />

                {query.length > 0 && (
                  <Pressable onPress={() => setQuery("")} hitSlop={10}>
                    <Ionicons name="close-circle" size={18} color={C.muted} />
                  </Pressable>
                )}
              </View>

              {/* Filter chips */}

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={{ flexGrow: 0 }}
              >
                <View style={styles.chipsRow}>
                  {(["all", "active", "blocked"] as const).map((f) => {
                    const on = filter === f;

                    const label = {
                      all: "All",
                      active: "Active",
                      blocked: "Blocked",
                    }[f];

                    return (
                      <Pressable
                        key={f}
                        onPress={() => setFilter(f)}
                        style={[styles.chip, on && styles.chipOn]}
                      >
                        <Text
                          style={[styles.chipText, on && styles.chipTextOn]}
                        >
                          {label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </ScrollView>

              {/* User list */}

              {loading ? (
                <View style={styles.empty}>
                  <Text style={styles.emptyText}>Loading users...</Text>
                </View>
              ) : visible.length === 0 ? (
                <View style={styles.empty}>
                  <View style={styles.emptyIcon}>
                    <Ionicons
                      name="people-outline"
                      size={30}
                      color={C.accent}
                    />
                  </View>

                  <Text style={styles.emptyTitle}>No users found</Text>

                  <Text style={styles.emptyText}>
                    Try a different search or add a new user.
                  </Text>
                </View>
              ) : (
                <View style={{ gap: 14 }}>
                  {visible.map((u) => {
                    const blocked = u.status === "blocked";

                    return (
                      <Pressable
                        key={u.id}
                        style={styles.userCard}
                        onPress={() => setDetailId(u.id)}
                      >
                        <Avatar user={u} size={64} />

                        <View style={{ flex: 1 }}>
                          <Text style={styles.userName} numberOfLines={1}>
                            {u.name}
                          </Text>

                          <Text style={styles.userEmail} numberOfLines={1}>
                            {u.email}
                          </Text>

                          <View style={styles.badgeRow}>
                            <RoleBadge role={u.role} />
                            <StatusBadge status={u.status} />
                          </View>

                          {/* Only Block / Unblock action */}

                          <View style={styles.actions}>
                            <Pressable
                              onPress={() => toggleBlock(u.id)}
                              style={styles.actionBtn}
                              hitSlop={6}
                            >
                              <Ionicons
                                name={
                                  blocked
                                    ? "checkmark-circle-outline"
                                    : "ban-outline"
                                }
                                size={17}
                                color={blocked ? C.ok : C.warn}
                              />

                              <Text
                                style={[
                                  styles.actionText,
                                  {
                                    color: blocked ? C.ok : C.warn,
                                  },
                                ]}
                              >
                                {blocked ? "Unblock" : "Block"}
                              </Text>
                            </Pressable>
                          </View>
                        </View>
                      </Pressable>
                    );
                  })}
                </View>
              )}
            </View>
          </ScrollView>

          {/* Floating Add User button */}

          <View pointerEvents="box-none" style={styles.fabWrap}>
            <PressScale onPress={openAdd} style={styles.fab}>
              <View style={styles.fabIcon}>
                <Ionicons name="person-add" size={18} color="#fff" />
              </View>

              <Text style={styles.fabText}>Add user</Text>
            </PressScale>
          </View>
        </Animated.View>
      </SafeAreaView>

      {/* Add User popup */}

      <Modal
        visible={sheetOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setSheetOpen(false)}
      >
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          <Pressable
            style={styles.backdrop}
            onPress={() => setSheetOpen(false)}
          />

          <View style={styles.sheet}>
            <View style={styles.grabber} />

            <View style={styles.sheetHead}>
              <View>
                <Text style={styles.sheetTitle}>Add new user</Text>

                <Text style={styles.sheetSub}>
                  Fill in the user details below.
                </Text>
              </View>

              <Pressable
                onPress={() => setSheetOpen(false)}
                style={styles.iconBtn}
                hitSlop={10}
              >
                <Ionicons name="close" size={20} color="#fff" />
              </Pressable>
            </View>

            <ScrollView
              style={{ flexGrow: 0 }}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              <View style={{ gap: 14 }}>
                <FloatingInput
                  label="Full name"
                  icon="person-outline"
                  value={fName}
                  onChangeText={setFName}
                  autoCapitalize="words"
                />

                <FloatingInput
                  label="Email address"
                  icon="mail-outline"
                  value={fEmail}
                  onChangeText={setFEmail}
                  autoCapitalize="none"
                  keyboardType="email-address"
                />

                <FloatingInput
                  label="Password (minimum 6 characters)"
                  icon="lock-closed-outline"
                  value={fPassword}
                  onChangeText={setFPassword}
                  secureTextEntry
                  autoCapitalize="none"
                  autoCorrect={false}
                />
              </View>

              {/* Role */}

              <Text style={styles.segLabel}>Role</Text>

              <View style={styles.roleRow}>
                {(["customer", "author"] as const).map((r) => {
                  const on = fRole === r;
                  const m = ROLE_META[r];

                  return (
                    <Pressable
                      key={r}
                      onPress={() => setFRole(r)}
                      style={[
                        styles.roleCard,
                        on && {
                          borderColor: m.color,
                          backgroundColor: m.color + "1A",
                        },
                      ]}
                    >
                      <Ionicons
                        name={m.icon}
                        size={20}
                        color={on ? m.color : C.muted}
                      />

                      <Text style={[styles.roleText, on && { color: "#fff" }]}>
                        {m.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              {/* Account status */}

              <Text style={styles.segLabel}>Account status</Text>

              <View style={styles.segment}>
                {(["active", "blocked"] as const).map((s) => {
                  const on = fStatus === s;

                  return (
                    <Pressable
                      key={s}
                      onPress={() => setFStatus(s)}
                      style={[styles.segItem, on && styles.segItemOn]}
                    >
                      <Ionicons
                        name={
                          s === "active"
                            ? "checkmark-circle-outline"
                            : "ban-outline"
                        }
                        size={16}
                        color={on ? "#0B0B12" : C.muted}
                      />

                      <Text style={[styles.segText, on && styles.segTextOn]}>
                        {s === "active" ? "Active" : "Blocked"}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </ScrollView>

            {/* Add User button */}

            <PressScale onPress={saveUser} style={styles.primary}>
              <Text style={styles.primaryText}>Add user</Text>

              <View style={styles.arrow}>
                <Ionicons name="checkmark" size={18} color="#fff" />
              </View>
            </PressScale>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* User detail popup */}

      <UserDetail
        user={detailUser}
        onClose={() => setDetailId(null)}
        onToggleBlock={toggleBlock}
      />
    </View>
  );
}

/* ---------- Styles ---------- */

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: C.bg,
    overflow: "hidden",
  },

  orb: {
    position: "absolute",
    borderRadius: 999,
  },

  scroll: {
    padding: 22,
    paddingBottom: 130,
  },

  container: {
    width: "100%",
    maxWidth: 520,
    alignSelf: "center",
  },

  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 18,
  },

  iconBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: "rgba(255,255,255,0.06)",
  },

  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: C.glass,
  },

  pillText: {
    color: C.muted,
    fontSize: 12.5,
    fontWeight: "600",
    letterSpacing: 0.3,
  },

  title: {
    color: C.text,
    fontSize: 40,
    lineHeight: 44,
    fontWeight: "800",
    letterSpacing: -1.5,
  },

  subtitle: {
    color: C.muted,
    fontSize: 15,
    marginTop: 8,
    marginBottom: 22,
  },

  statsRow: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 18,
  },

  statCard: {
    flex: 1,
    padding: 14,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: C.glass,
  },

  statIcon: {
    width: 34,
    height: 34,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },

  statValue: {
    color: C.text,
    fontSize: 26,
    fontWeight: "800",
    letterSpacing: -0.8,
  },

  statLabel: {
    color: C.muted,
    fontSize: 12.5,
    marginTop: 2,
  },

  search: {
    flexDirection: "row",
    alignItems: "center",
    height: 54,
    paddingHorizontal: 16,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: "rgba(255,255,255,0.06)",
  },

  searchInput: {
    flex: 1,
    color: C.text,
    fontSize: 15.5,
    marginLeft: 10,
    height: "100%",
  },

  chipsRow: {
    flexDirection: "row",
    gap: 10,
    marginTop: 14,
    marginBottom: 20,
  },

  chip: {
    paddingHorizontal: 18,
    paddingVertical: 9,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: C.glass,
  },

  chipOn: {
    backgroundColor: "#fff",
    borderColor: "#fff",
  },

  chipText: {
    color: C.muted,
    fontSize: 13.5,
    fontWeight: "700",
  },

  chipTextOn: {
    color: "#0B0B12",
  },

  userCard: {
    flexDirection: "row",
    gap: 14,
    padding: 14,
    borderRadius: 26,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: C.glass,
  },

  dot: {
    position: "absolute",
    right: -2,
    bottom: -2,
    borderWidth: 2.5,
    borderColor: "#12111C",
  },

  userName: {
    color: C.text,
    fontSize: 17,
    fontWeight: "800",
    letterSpacing: -0.3,
  },

  userEmail: {
    color: C.muted,
    fontSize: 13.5,
    marginTop: 3,
  },

  badgeRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 10,
  },

  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },

  badgeDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },

  badgeText: {
    fontSize: 11.5,
    fontWeight: "700",
  },

  actions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingTop: 14,
  },

  actionBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },

  actionText: {
    fontSize: 13,
    fontWeight: "700",
  },

  empty: {
    alignItems: "center",
    paddingVertical: 50,
  },

  emptyIcon: {
    width: 72,
    height: 72,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: C.glass,
    marginBottom: 16,
  },

  emptyTitle: {
    color: C.text,
    fontSize: 18,
    fontWeight: "800",
  },

  emptyText: {
    color: C.muted,
    fontSize: 14,
    marginTop: 6,
  },

  fabWrap: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 22,
    alignItems: "center",
  },

  fab: {
    height: 58,
    paddingLeft: 10,
    paddingRight: 24,
    borderRadius: 999,
    backgroundColor: "#fff",
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    shadowColor: C.accent,
    shadowOpacity: 0.6,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 10 },
    elevation: 10,
  },

  fabIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "#0B0B12",
    alignItems: "center",
    justifyContent: "center",
  },

  fabText: {
    color: "#0B0B12",
    fontSize: 16.5,
    fontWeight: "800",
    letterSpacing: -0.2,
  },

  backdrop: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(0,0,0,0.6)",
  },

  sheet: {
    marginTop: "auto",
    maxHeight: "92%",
    padding: 22,
    paddingBottom: 34,
    borderTopLeftRadius: 34,
    borderTopRightRadius: 34,
    borderWidth: 1,
    borderBottomWidth: 0,
    borderColor: "rgba(255,255,255,0.14)",
    backgroundColor: "#12111C",
  },

  grabber: {
    alignSelf: "center",
    width: 44,
    height: 5,
    borderRadius: 3,
    backgroundColor: "rgba(255,255,255,0.2)",
    marginBottom: 18,
  },

  sheetHead: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 20,
  },

  sheetTitle: {
    color: C.text,
    fontSize: 24,
    fontWeight: "800",
    letterSpacing: -0.6,
  },

  sheetSub: {
    color: C.muted,
    fontSize: 14,
    marginTop: 4,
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

  segLabel: {
    color: C.muted,
    fontSize: 13,
    fontWeight: "600",
    marginTop: 18,
    marginBottom: 10,
  },

  roleRow: {
    flexDirection: "row",
    gap: 10,
  },

  roleCard: {
    flex: 1,
    alignItems: "center",
    gap: 8,
    paddingVertical: 16,
    borderRadius: 20,
    borderWidth: 1.2,
    borderColor: C.border,
    backgroundColor: "rgba(255,255,255,0.04)",
  },

  roleText: {
    color: C.muted,
    fontSize: 13.5,
    fontWeight: "700",
  },

  segment: {
    flexDirection: "row",
    padding: 5,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: "rgba(255,255,255,0.05)",
    marginBottom: 22,
  },

  segItem: {
    flex: 1,
    height: 44,
    borderRadius: 999,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },

  segItemOn: {
    backgroundColor: "#fff",
  },

  segText: {
    color: C.muted,
    fontSize: 14,
    fontWeight: "700",
  },

  segTextOn: {
    color: "#0B0B12",
  },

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

  /* User detail popup */

  dSheet: {
    marginTop: "auto",
    maxHeight: "90%",
    paddingTop: 12,
    borderTopLeftRadius: 38,
    borderTopRightRadius: 38,
    overflow: "hidden",
    borderWidth: 1,
    borderBottomWidth: 0,
    borderColor: "rgba(255,255,255,0.14)",
    backgroundColor: "#12111C",
  },

  dAuroraA: {
    position: "absolute",
    top: -120,
    left: -100,
    width: 360,
    height: 360,
    borderRadius: 999,
  },

  dAuroraB: {
    position: "absolute",
    top: 60,
    right: -140,
    width: 320,
    height: 320,
    borderRadius: 999,
  },

  dEdge: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 2.5,
  },

  dClose: {
    position: "absolute",
    top: 18,
    right: 18,
    zIndex: 5,
  },

  dBody: {
    padding: 22,
    paddingTop: 10,
    paddingBottom: 12,
  },

  dAvatarWrap: {
    alignItems: "center",
    justifyContent: "center",
    height: 150,
  },

  dGlow: {
    position: "absolute",
    width: 150,
    height: 150,
    borderRadius: 75,
  },

  dName: {
    color: C.text,
    fontSize: 28,
    fontWeight: "800",
    letterSpacing: -0.9,
    textAlign: "center",
  },

  dEmail: {
    color: C.muted,
    fontSize: 14.5,
    marginTop: 6,
  },

  dTiles: {
    flexDirection: "row",
    gap: 10,
    marginTop: 22,
  },

  dTile: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 14,
    paddingHorizontal: 6,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: "rgba(255,255,255,0.06)",
    gap: 4,
  },

  dTileValue: {
    color: C.text,
    fontSize: 16,
    fontWeight: "800",
    letterSpacing: -0.3,
  },

  dTileLabel: {
    color: C.muted,
    fontSize: 11.5,
    fontWeight: "600",
  },

  dInfo: {
    marginTop: 14,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: "rgba(255,255,255,0.04)",
    paddingHorizontal: 16,
  },

  dRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    paddingVertical: 14,
  },

  dRowLine: {
    borderBottomWidth: 1,
    borderBottomColor: C.border,
  },

  dRowIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(167,139,250,0.14)",
  },

  dRowLabel: {
    color: C.muted,
    fontSize: 12,
    fontWeight: "600",
  },

  dRowValue: {
    color: C.text,
    fontSize: 15,
    fontWeight: "700",
    marginTop: 2,
  },

  dActions: {
    flexDirection: "row",
    gap: 12,
    paddingHorizontal: 22,
    paddingTop: 12,
    paddingBottom: 30,
  },

  dMainWrap: {
    flex: 1,
    height: 56,
    borderRadius: 28,
    backgroundColor: "#12111C",
    shadowColor: C.accent,
    shadowOpacity: 0.5,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },

  dMain: {
    flex: 1,
    borderRadius: 28,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },

  dMainText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "800",
  },
});
