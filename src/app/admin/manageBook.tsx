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
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { getAllBooks, saveNewBook } from "@/service/bookService";
import { Book, CreateBook, Status } from "@/DTO/bookDTO";

/* ---------- Types & sample data (UI only, no backend) ---------- */



const COVERS: [string, string][] = [
  ["#7C3AED", "#22D3EE"],
  ["#F472B6", "#FB923C"],
  ["#A78BFA", "#F472B6"],
  ["#22D3EE", "#34D399"],
  ["#FB923C", "#FBBF24"],
];

const INITIAL_BOOKS: Book[] = [
  { id: "1", title: "The Midnight Library", author: "Matt Haig", genre: "Fantasy", rating: 4.5, status: "published", colors: COVERS[0] },
  { id: "2", title: "Atomic Habits", author: "James Clear", genre: "Self-help", rating: 4.8, status: "published", colors: COVERS[1] },
  { id: "3", title: "Project Hail Mary", author: "Andy Weir", genre: "Sci-fi", rating: 4.7, status: "draft", colors: COVERS[2] },
  { id: "4", title: "Educated", author: "Tara Westover", genre: "Memoir", rating: 4.4, status: "published", colors: COVERS[3] }
];

const C = {
  bg: "#07070B",
  text: "#FFFFFF",
  muted: "rgba(255,255,255,0.55)",
  border: "rgba(255,255,255,0.10)",
  glass: "rgba(255,255,255,0.05)",
  accent: "#A78BFA",
  accent2: "#22D3EE",
  danger: "#F87171",
  warn: "#FBBF24",
  ok: "#34D399",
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
        { borderColor, shadowColor: C.accent, shadowOpacity: glow, shadowRadius: 14, shadowOffset: { width: 0, height: 0 } },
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
    </Animated.View>
  );
}

/* ---------- Screen ---------- */
export default function ManageBooks() {
  const router = useRouter();
  const { width } = useWindowDimensions();

  const [books, setBooks] = useState<Book[]>([]);
  const [loading, setLoading] = useState(true);
  const [savedBook,setSaveBook]=useState<CreateBook>();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"all" | Status>("all");

  // add / edit sheet
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [fTitle, setFTitle] = useState("");
  const [fAuthor, setFAuthor] = useState("");
  const [fGenre, setFGenre] = useState("");
  const [fStatus, setFStatus] = useState<Status>("published");

  // delete dialog
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const enter = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(enter, { toValue: 1, duration: 900, easing: Easing.out(Easing.exp), useNativeDriver: true }).start();
  }, []);
  const fade = {
    opacity: enter,
    transform: [{ translateY: enter.interpolate({ inputRange: [0, 1], outputRange: [30, 0] }) }],
  };

  useEffect(() => {
  const loadBooks = async () => {
    try {
      const savedBookList = await getAllBooks();
      if(savedBookList){
          setBooks(savedBookList);
      }
    } catch (error) {
      console.log("Error loading books:", error);
    } finally {
      setLoading(false);
    }
  };

  loadBooks();
}, []);

  const stats = useMemo(
    () => ({
      total: books.length,
      published: books.filter((b) => b.status === "published").length,
      drafts: books.filter((b) => b.status === "draft").length,
    }),
    [books]
  );

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return books.filter(
      (b) =>
        (filter === "all" || b.status === filter) &&
        (!q || b.title.toLowerCase().includes(q) || b.author.toLowerCase().includes(q) || b.genre.toLowerCase().includes(q))
    );
  }, [books, query, filter]);

  const openAdd = () => {
    setEditingId(null);
    setFTitle("");
    setFAuthor("");
    setFGenre("");
    setFStatus("published");
    setSheetOpen(true);
  };

  const openEdit = (b: Book) => {
    setEditingId(b.id);
    setFTitle(b.title);
    setFAuthor(b.author);
    setFGenre(b.genre);
    setFStatus(b.status);
    setSheetOpen(true);
  };

  const saveBook = async() => {
    if (!fTitle.trim() || !fAuthor.trim()) return;
    if (editingId) {
    //   setBooks((prev) =>
    //     prev.map((b) =>
    //       b.id === editingId
    //         ? { ...b, title: fTitle.trim(), author: fAuthor.trim(), genre: fGenre.trim() || "General", status: fStatus }
    //         : b
    //     )
    //   );
    } else {
        const bookData: CreateBook = {
        title: fTitle.trim(),
        author: fAuthor.trim(),
        genre: fGenre.trim() || "General",
        rating: 0,
        status: fStatus,
        colors: COVERS[Math.floor(Math.random() * COVERS.length)],
        };
       setSaveBook(bookData);
      const bookId=await saveNewBook(bookData);

       setBooks((prev) => [
         { id: bookId, ...bookData },
         ...prev,
      ]);
    }
    setSheetOpen(false);
  };

  const toggleStatus = (id: string) =>
    setBooks((prev) =>
      prev.map((b) => (b.id === id ? { ...b, status: b.status === "published" ? "draft" : "published" } : b))
    );

  const deleteBook = () => {
    setBooks((prev) => prev.filter((b) => b.id !== deleteId));
    setDeleteId(null);
  };

  const bookToDelete = books.find((b) => b.id === deleteId);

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
        style={[styles.orb, { width: width * 0.8, height: width * 0.8, top: "38%", right: -width * 0.45 }]}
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
                <Pressable onPress={() => router.back()} style={styles.iconBtn} hitSlop={10}>
                  <Ionicons name="chevron-back" size={22} color="#fff" />
                </Pressable>
                <View style={styles.pill}>
                  <Ionicons name="shield-checkmark" size={14} color={C.accent2} />
                  <Text style={styles.pillText}>Admin</Text>
                </View>
              </View>

              {/* Header */}
              <Text style={styles.title}>Manage{"\n"}books</Text>
              <Text style={styles.subtitle}>Add, edit and publish the books in your library.</Text>

              {/* Stats */}
              <View style={styles.statsRow}>
                {[
                  { label: "Total", value: stats.total, icon: "library-outline", color: C.accent },
                  { label: "Published", value: stats.published, icon: "checkmark-circle-outline", color: C.ok },
                  { label: "Drafts", value: stats.drafts, icon: "create-outline", color: C.warn },
                ].map((s) => (
                  <View key={s.label} style={styles.statCard}>
                    <View style={[styles.statIcon, { backgroundColor: s.color + "26" }]}>
                      <Ionicons name={s.icon as any} size={18} color={s.color} />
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
                  placeholder="Search title, author or genre"
                  placeholderTextColor="rgba(255,255,255,0.35)"
                  style={styles.searchInput}
                  selectionColor={C.accent}
                  autoCorrect={false}
                />
                {query.length > 0 && (
                  <Pressable onPress={() => setQuery("")} hitSlop={10}>
                    <Ionicons name="close-circle" size={18} color={C.muted} />
                  </Pressable>
                )}
              </View>

              {/* Filter chips */}
              <View style={styles.chipsRow}>
                {(["all", "published", "draft"] as const).map((f) => {
                  const on = filter === f;
                  return (
                    <Pressable key={f} onPress={() => setFilter(f)} style={[styles.chip, on && styles.chipOn]}>
                      <Text style={[styles.chipText, on && styles.chipTextOn]}>
                        {f === "all" ? "All" : f === "published" ? "Published" : "Drafts"}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              {/* Book list */}
              {visible.length === 0 ? (
                <View style={styles.empty}>
                  <View style={styles.emptyIcon}>
                    <Ionicons name="book-outline" size={30} color={C.accent} />
                  </View>
                  <Text style={styles.emptyTitle}>No books found</Text>
                  <Text style={styles.emptyText}>Try a different search or add a new book.</Text>
                </View>
              ) : (
                <View style={{ gap: 14 }}>
                  {visible.map((b) => {
                    const published = b.status === "published";
                    return (
                      <View key={b.id} style={styles.bookCard}>
                        <LinearGradient
                          colors={b.colors}
                          start={{ x: 0, y: 0 }}
                          end={{ x: 1, y: 1 }}
                          style={styles.cover}
                        >
                          <Ionicons name="book" size={22} color="rgba(255,255,255,0.95)" />
                          <View style={{ gap: 4 }}>
                            <View style={[styles.coverLine, { width: 28 }]} />
                            <View style={[styles.coverLine, { width: 18, opacity: 0.5 }]} />
                          </View>
                        </LinearGradient>

                        <View style={{ flex: 1 }}>
                          <View style={styles.bookTop}>
                            <View
                              style={[
                                styles.badge,
                                {
                                  backgroundColor: (published ? C.ok : C.warn) + "1F",
                                  borderColor: (published ? C.ok : C.warn) + "55",
                                },
                              ]}
                            >
                              <View style={[styles.badgeDot, { backgroundColor: published ? C.ok : C.warn }]} />
                              <Text style={[styles.badgeText, { color: published ? C.ok : C.warn }]}>
                                {published ? "Published" : "Draft"}
                              </Text>
                            </View>
                            <View style={styles.ratingRow}>
                              <Ionicons name="star" size={13} color={C.warn} />
                              <Text style={styles.ratingText}>{b.rating > 0 ? b.rating.toFixed(1) : "New"}</Text>
                            </View>
                          </View>

                          <Text style={styles.bookTitle} numberOfLines={1}>
                            {b.title}
                          </Text>
                          <Text style={styles.bookAuthor} numberOfLines={1}>
                            {b.author} · {b.genre}
                          </Text>

                          <View style={styles.actions}>
                            <Pressable onPress={() => toggleStatus(b.id)} style={styles.actionBtn} hitSlop={6}>
                              <Ionicons
                                name={published ? "eye-off-outline" : "eye-outline"}
                                size={17}
                                color={C.accent2}
                              />
                              <Text style={[styles.actionText, { color: C.accent2 }]}>
                                {published ? "Unpublish" : "Publish"}
                              </Text>
                            </Pressable>
                            <View style={{ flex: 1 }} />
                            <Pressable onPress={() => openEdit(b)} style={styles.roundBtn} hitSlop={6}>
                              <Ionicons name="create-outline" size={18} color="#fff" />
                            </Pressable>
                            <Pressable
                              onPress={() => setDeleteId(b.id)}
                              style={[styles.roundBtn, styles.roundBtnDanger]}
                              hitSlop={6}
                            >
                              <Ionicons name="trash-outline" size={18} color={C.danger} />
                            </Pressable>
                          </View>
                        </View>
                      </View>
                    );
                  })}
                </View>
              )}
            </View>
          </ScrollView>

          {/* Floating add button */}
          <View pointerEvents="box-none" style={styles.fabWrap}>
            <PressScale onPress={openAdd} style={styles.fab}>
              <View style={styles.fabIcon}>
                <Ionicons name="add" size={20} color="#fff" />
              </View>
              <Text style={styles.fabText}>Add book</Text>
            </PressScale>
          </View>
        </Animated.View>
      </SafeAreaView>

      {/* Add / Edit bottom sheet */}
      <Modal visible={sheetOpen} transparent animationType="slide" onRequestClose={() => setSheetOpen(false)}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
          <Pressable style={styles.backdrop} onPress={() => setSheetOpen(false)} />
          <View style={styles.sheet}>
            <View style={styles.grabber} />
            <View style={styles.sheetHead}>
              <View>
                <Text style={styles.sheetTitle}>{editingId ? "Edit book" : "Add new book"}</Text>
                <Text style={styles.sheetSub}>Fill in the book details below.</Text>
              </View>
              <Pressable onPress={() => setSheetOpen(false)} style={styles.iconBtn} hitSlop={10}>
                <Ionicons name="close" size={20} color="#fff" />
              </Pressable>
            </View>

            <View style={{ gap: 14 }}>
              <FloatingInput label="Book title" icon="book-outline" value={fTitle} onChangeText={setFTitle} />
              <FloatingInput label="Author" icon="person-outline" value={fAuthor} onChangeText={setFAuthor} autoCapitalize="words" />
              <FloatingInput label="Genre" icon="pricetag-outline" value={fGenre} onChangeText={setFGenre} autoCapitalize="words" />
            </View>

            {/* Status segmented control */}
            <Text style={styles.segLabel}>Visibility</Text>
            <View style={styles.segment}>
              {(["published", "draft"] as const).map((s) => {
                const on = fStatus === s;
                return (
                  <Pressable key={s} onPress={() => setFStatus(s)} style={[styles.segItem, on && styles.segItemOn]}>
                    <Ionicons
                      name={s === "published" ? "globe-outline" : "document-outline"}
                      size={16}
                      color={on ? "#0B0B12" : C.muted}
                    />
                    <Text style={[styles.segText, on && styles.segTextOn]}>
                      {s === "published" ? "Published" : "Draft"}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <PressScale onPress={saveBook} style={styles.primary}>
              <Text style={styles.primaryText}>{editingId ? "Save changes" : "Add book"}</Text>
              <View style={styles.arrow}>
                <Ionicons name="checkmark" size={18} color="#fff" />
              </View>
            </PressScale>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Delete confirmation */}
      <Modal visible={!!deleteId} transparent animationType="fade" onRequestClose={() => setDeleteId(null)}>
        <View style={styles.dialogWrap}>
          <Pressable style={styles.backdrop} onPress={() => setDeleteId(null)} />
          <View style={styles.dialog}>
            <View style={styles.dialogIcon}>
              <Ionicons name="trash-outline" size={26} color={C.danger} />
            </View>
            <Text style={styles.dialogTitle}>Delete this book?</Text>
            <Text style={styles.dialogText} numberOfLines={3}>
              “{bookToDelete?.title}” will be removed from your library. This can’t be undone.
            </Text>
            <View style={styles.dialogRow}>
              <Pressable onPress={() => setDeleteId(null)} style={[styles.dialogBtn, styles.dialogCancel]}>
                <Text style={styles.dialogCancelText}>Cancel</Text>
              </Pressable>
              <Pressable onPress={deleteBook} style={[styles.dialogBtn, styles.dialogDelete]}>
                <Text style={styles.dialogDeleteText}>Delete</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg, overflow: "hidden" },
  orb: { position: "absolute", borderRadius: 999 },
  scroll: { padding: 22, paddingBottom: 130 },
  container: { width: "100%", maxWidth: 520, alignSelf: "center" },

  /* top bar */
  topBar: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 18 },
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
  pillText: { color: C.muted, fontSize: 12.5, fontWeight: "600", letterSpacing: 0.3 },

  title: { color: C.text, fontSize: 40, lineHeight: 44, fontWeight: "800", letterSpacing: -1.5 },
  subtitle: { color: C.muted, fontSize: 15, marginTop: 8, marginBottom: 22 },

  /* stats */
  statsRow: { flexDirection: "row", gap: 12, marginBottom: 18 },
  statCard: {
    flex: 1,
    padding: 14,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: C.glass,
  },
  statIcon: { width: 34, height: 34, borderRadius: 12, alignItems: "center", justifyContent: "center", marginBottom: 12 },
  statValue: { color: C.text, fontSize: 26, fontWeight: "800", letterSpacing: -0.8 },
  statLabel: { color: C.muted, fontSize: 12.5, marginTop: 2 },

  /* search + chips */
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
  searchInput: { flex: 1, color: C.text, fontSize: 15.5, marginLeft: 10, height: "100%" },
  chipsRow: { flexDirection: "row", gap: 10, marginTop: 14, marginBottom: 20 },
  chip: {
    paddingHorizontal: 18,
    paddingVertical: 9,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: C.glass,
  },
  chipOn: { backgroundColor: "#fff", borderColor: "#fff" },
  chipText: { color: C.muted, fontSize: 13.5, fontWeight: "700" },
  chipTextOn: { color: "#0B0B12" },

  /* book card */
  bookCard: {
    flexDirection: "row",
    gap: 14,
    padding: 14,
    borderRadius: 26,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: C.glass,
  },
  cover: {
    width: 78,
    height: 112,
    borderRadius: 14,
    padding: 10,
    justifyContent: "space-between",
    shadowColor: "#000",
    shadowOpacity: 0.4,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
  coverLine: { height: 3.5, borderRadius: 2, backgroundColor: "rgba(255,255,255,0.85)" },
  bookTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 8 },
  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  badgeDot: { width: 6, height: 6, borderRadius: 3 },
  badgeText: { fontSize: 11.5, fontWeight: "700" },
  ratingRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  ratingText: { color: C.text, fontSize: 13, fontWeight: "700" },
  bookTitle: { color: C.text, fontSize: 17, fontWeight: "800", letterSpacing: -0.3 },
  bookAuthor: { color: C.muted, fontSize: 13.5, marginTop: 3 },
  actions: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: "auto", paddingTop: 12 },
  actionBtn: { flexDirection: "row", alignItems: "center", gap: 6 },
  actionText: { fontSize: 13, fontWeight: "700" },
  roundBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: "rgba(255,255,255,0.07)",
  },
  roundBtnDanger: { borderColor: "rgba(248,113,113,0.35)", backgroundColor: "rgba(248,113,113,0.10)" },

  /* empty state */
  empty: { alignItems: "center", paddingVertical: 50 },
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
  emptyTitle: { color: C.text, fontSize: 18, fontWeight: "800" },
  emptyText: { color: C.muted, fontSize: 14, marginTop: 6 },

  /* floating button */
  fabWrap: { position: "absolute", left: 0, right: 0, bottom: 22, alignItems: "center" },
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
  fabText: { color: "#0B0B12", fontSize: 16.5, fontWeight: "800", letterSpacing: -0.2 },

  /* bottom sheet */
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
  sheetHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 20 },
  sheetTitle: { color: C.text, fontSize: 24, fontWeight: "800", letterSpacing: -0.6 },
  sheetSub: { color: C.muted, fontSize: 14, marginTop: 4 },

  inputBox: {
    flexDirection: "row",
    alignItems: "center",
    height: 62,
    paddingHorizontal: 16,
    borderRadius: 20,
    borderWidth: 1.2,
    backgroundColor: "rgba(255,255,255,0.04)",
  },
  textInput: { color: C.text, fontSize: 16, height: 62, paddingTop: 20, paddingBottom: 0 },

  segLabel: { color: C.muted, fontSize: 13, fontWeight: "600", marginTop: 18, marginBottom: 10 },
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
  segItemOn: { backgroundColor: "#fff" },
  segText: { color: C.muted, fontSize: 14, fontWeight: "700" },
  segTextOn: { color: "#0B0B12" },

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
  primaryText: { color: "#0B0B12", fontSize: 17, fontWeight: "800", letterSpacing: -0.2 },
  arrow: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "#0B0B12",
    alignItems: "center",
    justifyContent: "center",
  },

  /* delete dialog */
  dialogWrap: { flex: 1, alignItems: "center", justifyContent: "center", padding: 28 },
  dialog: {
    width: "100%",
    maxWidth: 380,
    padding: 24,
    borderRadius: 30,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.14)",
    backgroundColor: "#12111C",
  },
  dialogIcon: {
    width: 62,
    height: 62,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(248,113,113,0.12)",
    borderWidth: 1,
    borderColor: "rgba(248,113,113,0.35)",
    marginBottom: 16,
  },
  dialogTitle: { color: C.text, fontSize: 20, fontWeight: "800", letterSpacing: -0.4 },
  dialogText: { color: C.muted, fontSize: 14.5, lineHeight: 21, textAlign: "center", marginTop: 8, marginBottom: 22 },
  dialogRow: { flexDirection: "row", gap: 12, width: "100%" },
  dialogBtn: { flex: 1, height: 52, borderRadius: 999, alignItems: "center", justifyContent: "center" },
  dialogCancel: { borderWidth: 1, borderColor: C.border, backgroundColor: "rgba(255,255,255,0.06)" },
  dialogCancelText: { color: C.text, fontSize: 15, fontWeight: "700" },
  dialogDelete: { backgroundColor: C.danger },
  dialogDeleteText: { color: "#fff", fontSize: 15, fontWeight: "800" },
});