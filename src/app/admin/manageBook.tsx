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
import { deleteSavedBookService, getAllBooks, saveNewBook, updateBook } from "@/service/bookService";
import { Book, CreateBook, Status } from "@/DTO/bookDTO";
import { useAuth } from "@/context/AuthContext";

/* ---------- Types & sample data (UI only, no backend) ---------- */

const COVERS: [string, string][] = [
  ["#7C3AED", "#22D3EE"],
  ["#F472B6", "#FB923C"],
  ["#A78BFA", "#F472B6"],
  ["#22D3EE", "#34D399"],
  ["#FB923C", "#FBBF24"],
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
    </Animated.View>
  );
}

/* ---------- Description textarea ---------- */
function DescriptionInput({
  value,
  onChangeText,
  max = 300,
}: {
  value: string;
  onChangeText: (t: string) => void;
  max?: number;
}) {
  const [focused, setFocused] = useState(false);
  return (
    <View
      style={[
        styles.descBox,
        focused && {
          borderColor: C.accent,
          shadowColor: C.accent,
          shadowOpacity: 0.55,
          shadowRadius: 14,
          shadowOffset: { width: 0, height: 0 },
        },
      ]}
    >
      <View style={styles.descHead}>
        <Ionicons
          name="document-text-outline"
          size={20}
          color={focused ? C.accent : C.muted}
        />
        <Text style={[styles.descLabel, focused && { color: C.accent }]}>
          Description
        </Text>
        <Text style={styles.descCount}>
          {value.length}/{max}
        </Text>
      </View>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        placeholder="What is this book about? Readers will see this when it's published."
        placeholderTextColor="rgba(255,255,255,0.35)"
        multiline
        maxLength={max}
        style={styles.descInput}
        selectionColor={C.accent}
      />
    </View>
  );
}

/* ---------- NEW: 2030-style book detail sheet ---------- */
function BookDetail({
  book,
  onClose,
  onEdit,
}: {
  book: Book | null;
  onClose: () => void;
  onEdit: (b: Book) => void;
}) {
  const { height } = useWindowDimensions();
  const [shown, setShown] = useState<Book | null>(null);
  const [expanded, setExpanded] = useState(false);

  const progress = useRef(new Animated.Value(0)).current; // sheet slide
  const content = useRef(new Animated.Value(0)).current; // staggered content
  const float = useRef(new Animated.Value(0)).current; // cover bobbing + glow
  const shine = useRef(new Animated.Value(0)).current; // holographic sweep

  useEffect(() => {
    if (book) {
      setShown(book);
      setExpanded(false);
      progress.setValue(0);
      content.setValue(0);
      Animated.spring(progress, {
        toValue: 1,
        tension: 70,
        friction: 12,
        useNativeDriver: true,
      }).start();
      Animated.timing(content, {
        toValue: 1,
        duration: 700,
        delay: 180,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();
    } else if (shown) {
      Animated.timing(progress, {
        toValue: 0,
        duration: 240,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }).start(() => setShown(null));
    }
  }, [book]);

  useEffect(() => {
    if (!shown) return;
    const floatLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(float, {
          toValue: 1,
          duration: 2400,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(float, {
          toValue: 0,
          duration: 2400,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ]),
    );
    const shineLoop = Animated.loop(
      Animated.sequence([
        Animated.delay(900),
        Animated.timing(shine, {
          toValue: 1,
          duration: 1400,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(shine, {
          toValue: 0,
          duration: 0,
          useNativeDriver: true,
        }),
      ]),
    );
    floatLoop.start();
    shineLoop.start();
    return () => {
      floatLoop.stop();
      shineLoop.stop();
    };
  }, [!!shown]);

  if (!shown) return null;

  const [c1, c2] = shown.colors;
  const published = shown.status === "published";
  const statusColor = published ? C.ok : C.warn;
  const desc = shown.description?.trim() ?? "";
  const words = desc ? desc.split(/\s+/).length : 0;
  const longText = desc.length > 180;

  const sheetY = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [height, 0],
  });
  const stagger = (i: number) => {
    const s = Math.min(i * 0.1, 0.5);
    return {
      opacity: content.interpolate({
        inputRange: [s, s + 0.5],
        outputRange: [0, 1],
        extrapolate: "clamp",
      }),
      transform: [
        {
          translateY: content.interpolate({
            inputRange: [s, s + 0.5],
            outputRange: [22, 0],
            extrapolate: "clamp",
          }),
        },
      ],
    };
  };
  const bob = float.interpolate({ inputRange: [0, 1], outputRange: [0, -8] });
  const glowScale = float.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.18],
  });
  const glowOpacity = float.interpolate({
    inputRange: [0, 1],
    outputRange: [0.5, 0.85],
  });
  const shineX = shine.interpolate({
    inputRange: [0, 1],
    outputRange: [-150, 150],
  });

  const tiles = [
    { icon: "star", label: "Rating", value: shown.rating > 0 ? shown.rating.toFixed(1) : "New", color: C.warn },
    { icon: published ? "globe-outline" : "document-outline", label: "Status", value: published ? "Live" : "Draft", color: statusColor },
    { icon: "text-outline", label: "Words", value: String(words), color: C.accent2 },
  ];

  return (
    <Modal visible transparent animationType="none" onRequestClose={onClose}>
      <View style={{ flex: 1 }}>
        <Animated.View style={[styles.bdBackdrop, { opacity: progress }]}>
          <Pressable style={{ flex: 1 }} onPress={onClose} />
        </Animated.View>

        <Animated.View style={[styles.bdSheet, { transform: [{ translateY: sheetY }] }]}>
          {/* ambient aurora from the book's own colors */}
          <LinearGradient
            colors={[c1 + "66", "transparent"]}
            style={styles.bdAuroraA}
          />
          <LinearGradient
            colors={[c2 + "44", "transparent"]}
            style={styles.bdAuroraB}
          />
          {/* neon top edge */}
          <LinearGradient
            colors={[c1, c2]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.bdEdge}
          />

          <View style={styles.grabber} />
          <Pressable onPress={onClose} style={[styles.iconBtn, styles.bdClose]} hitSlop={10}>
            <Ionicons name="close" size={20} color="#fff" />
          </Pressable>

          <ScrollView
            contentContainerStyle={styles.bdBody}
            showsVerticalScrollIndicator={false}
          >
            {/* Holographic floating cover */}
            <View style={styles.bdCoverWrap}>
              <Animated.View
                style={[
                  styles.bdGlow,
                  { backgroundColor: c1, opacity: glowOpacity, transform: [{ scale: glowScale }] },
                ]}
              />
              <Animated.View
                style={{
                  transform: [{ translateY: bob }, { rotate: "-5deg" }],
                }}
              >
                <LinearGradient
                  colors={[c1, c2]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.bdCover}
                >
                  <Ionicons name="book" size={34} color="rgba(255,255,255,0.95)" />
                  <View style={{ gap: 5 }}>
                    <View style={[styles.coverLine, { width: 46 }]} />
                    <View style={[styles.coverLine, { width: 30, opacity: 0.5 }]} />
                  </View>
                  <Animated.View
                    pointerEvents="none"
                    style={[StyleSheet.absoluteFill, { transform: [{ translateX: shineX }, { rotate: "20deg" }] }]}
                  >
                    <LinearGradient
                      colors={["transparent", "rgba(255,255,255,0.45)", "transparent"]}
                      start={{ x: 0, y: 0.5 }}
                      end={{ x: 1, y: 0.5 }}
                      style={{ width: 50, height: "160%", marginTop: "-20%" }}
                    />
                  </Animated.View>
                </LinearGradient>
              </Animated.View>
            </View>

            {/* Title block */}
            <Animated.View style={[{ alignItems: "center" }, stagger(0)]}>
              <View style={styles.bdGenre}>
                <Ionicons name="sparkles" size={13} color={C.accent2} />
                <Text style={styles.bdGenreText}>{shown.genre}</Text>
              </View>
              <Text style={styles.bdTitle}>{shown.title}</Text>
              <Text style={styles.bdAuthor}>by {shown.author}</Text>
            </Animated.View>

            {/* Glass stat tiles */}
            <Animated.View style={[styles.bdTiles, stagger(1)]}>
              {tiles.map((t) => (
                <View key={t.label} style={styles.bdTile}>
                  <Ionicons name={t.icon as any} size={17} color={t.color} />
                  <Text style={styles.bdTileValue}>{t.value}</Text>
                  <Text style={styles.bdTileLabel}>{t.label}</Text>
                </View>
              ))}
            </Animated.View>

            {/* Description */}
            <Animated.View style={[styles.bdDescCard, stagger(2)]}>
              <View style={styles.bdLabelRow}>
                <LinearGradient
                  colors={[c1, c2]}
                  style={styles.bdLabelBar}
                />
                <Text style={styles.bdLabel}>ABOUT THIS BOOK</Text>
              </View>

              {desc ? (
                <>
                  <View>
                    <Text
                      style={styles.bdDesc}
                      numberOfLines={expanded || !longText ? undefined : 5}
                    >
                      {desc}
                    </Text>
                    {longText && !expanded && (
                      <LinearGradient
                        pointerEvents="none"
                        colors={["transparent", "#12111C"]}
                        style={styles.bdFade}
                      />
                    )}
                  </View>
                  {longText && (
                    <Pressable
                      onPress={() => setExpanded((e) => !e)}
                      style={styles.bdMore}
                      hitSlop={8}
                    >
                      <Text style={styles.bdMoreText}>
                        {expanded ? "Show less" : "Read more"}
                      </Text>
                      <Ionicons
                        name={expanded ? "chevron-up" : "chevron-down"}
                        size={15}
                        color={C.accent2}
                      />
                    </Pressable>
                  )}
                </>
              ) : (
                <Text style={[styles.bdDesc, { color: C.muted, fontStyle: "italic" }]}>
                  No description added yet.
                </Text>
              )}
            </Animated.View>
          </ScrollView>

          {/* Actions */}
          <View style={styles.bdActions}>
            <Pressable
              style={[styles.bdBtn, styles.bdBtnGhost]}
              onPress={() => {
                const b = shown;
                onClose();
                setTimeout(() => onEdit(b), 320);
              }}
            >
              <Ionicons name="create-outline" size={18} color="#fff" />
              <Text style={styles.bdBtnGhostText}>Edit</Text>
            </Pressable>
            <Pressable
              onPress={onClose}
              style={({ pressed }) => [
                styles.bdDoneWrap,
                pressed && { transform: [{ scale: 0.97 }], opacity: 0.92 },
              ]}
            >
              <LinearGradient
                colors={[c1, c2]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.bdDone}
              >
                <Text style={styles.bdBtnSolidText}>Done</Text>
                <Ionicons name="checkmark-circle" size={20} color="#fff" />
              </LinearGradient>
            </Pressable>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

/* ---------- Screen ---------- */
export default function ManageBooks() {

    const { user, loading: authLoading,role } = useAuth();

    if (authLoading) {
  return <Text>Loading...</Text>;
}

if (role !== "admin") {
  return (
    <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
      <Ionicons name="lock-closed-outline" size={45} color={C.danger} />
      <Text style={{ color: "#fff", marginTop: 15 }}>
        Access Denied
      </Text>
    </View>
  );
}
  const router = useRouter();
  const { width } = useWindowDimensions();

  const [books, setBooks] = useState<Book[]>([]);
  const [loading, setLoading] = useState(true);
  const [savedBook, setSaveBook] = useState<CreateBook>();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"all" | Status>("all");

  // add / edit sheet
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [fTitle, setFTitle] = useState("");
  const [fAuthor, setFAuthor] = useState("");
  const [fGenre, setFGenre] = useState("");
  const [fDescription, setFDescription] = useState("");
  const [fStatus, setFStatus] = useState<Status>("published");

  // delete dialog
  const [deleteId, setDeleteId] = useState<string | null>(null);

  // book detail popup
  const [detailBook, setDetailBook] = useState<Book | null>(null);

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

  useEffect(() => {
    const loadBooks = async () => {
      try {
        const savedBookList = await getAllBooks();
        if (savedBookList) {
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
    [books],
  );

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return books.filter(
      (b) =>
        (filter === "all" || b.status === filter) &&
        (!q ||
          b.title.toLowerCase().includes(q) ||
          b.author.toLowerCase().includes(q) ||
          b.genre.toLowerCase().includes(q)),
    );
  }, [books, query, filter]);

  const openAdd = () => {
    setEditingId(null);
    setFTitle("");
    setFAuthor("");
    setFGenre("");
    setFDescription("");
    setFStatus("published");
    setSheetOpen(true);
  };

  const openEdit = (b: Book) => {
    setEditingId(b.id);
    setFTitle(b.title);
    setFAuthor(b.author);
    setFGenre(b.genre);
    setFDescription(b.description ?? "");
    setFStatus(b.status);
    setSheetOpen(true);
  };

  const saveBook = async () => {
    if (!fTitle.trim() || !fAuthor.trim()) return;
    if (editingId) {
      const newBookData: Partial<CreateBook> = {
        title: fTitle.trim(),
        author: fAuthor.trim(),
        genre: fGenre.trim() || "General",
        description: fDescription.trim(),
        status: fStatus,
      };

      updateBook(editingId, newBookData);
      setBooks((prev) =>
        prev.map((book) =>
          book.id === editingId ? { ...book, ...newBookData } : book,
        ),
      );
    } else {
      const bookData: CreateBook = {
        title: fTitle.trim(),
        author: fAuthor.trim(),
        genre: fGenre.trim() || "General",
        description: fDescription.trim(),
        rating: 0,
        status: fStatus,
        colors: COVERS[Math.floor(Math.random() * COVERS.length)],
      };
      setSaveBook(bookData);
      const bookId = await saveNewBook(bookData);

      setBooks((prev) => [{ id: bookId, ...bookData }, ...prev]);
    }
    setSheetOpen(false);
  };

  const toggleStatus = async(id: string) =>{
    const selectedBook=books.find((b)=> b.id === id);

    if (!selectedBook) return;

     const newStatus =
    selectedBook.status === "published" ? "draft" : "published";

  await updateBook(id, { status: newStatus });
      

      
     setBooks((prev) =>
      prev.map((b) =>
        b.id === id
          ? { ...b, status: b.status === "published" ? "draft" : "published" }
          : b,
      ),
    );
    
    console.log("selectedbook : ",selectedBook)
  }

   

  const deleteBook = async() => {

    if(deleteId){
        const newStatus="inactive";
        await deleteSavedBookService(deleteId, { status: newStatus });
    }
    
    setBooks((prev) => prev.filter((b) => b.id !== deleteId));
    setDeleteId(null);
  };

  const bookToDelete = ()=>{
    const id=books.find((b) => b.id === deleteId)
    console.log("delete id  : ",id )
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

              {/* Header */}
              <Text style={styles.title}>Manage{"\n"}books</Text>
              <Text style={styles.subtitle}>
                Add, edit and publish the books in your library.
              </Text>

              {/* Stats */}
              <View style={styles.statsRow}>
                {[
                  {
                    label: "Total",
                    value: stats.total,
                    icon: "library-outline",
                    color: C.accent,
                  },
                  {
                    label: "Published",
                    value: stats.published,
                    icon: "checkmark-circle-outline",
                    color: C.ok,
                  },
                  {
                    label: "Drafts",
                    value: stats.drafts,
                    icon: "create-outline",
                    color: C.warn,
                  },
                ].map((s) => (
                  <View key={s.label} style={styles.statCard}>
                    <View
                      style={[
                        styles.statIcon,
                        { backgroundColor: s.color + "26" },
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
                    <Pressable
                      key={f}
                      onPress={() => setFilter(f)}
                      style={[styles.chip, on && styles.chipOn]}
                    >
                      <Text style={[styles.chipText, on && styles.chipTextOn]}>
                        {f === "all"
                          ? "All"
                          : f === "published"
                            ? "Published"
                            : "Drafts"}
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
                  <Text style={styles.emptyText}>
                    Try a different search or add a new book.
                  </Text>
                </View>
              ) : (
                <View style={{ gap: 14 }}>
                  {visible.map((b) => {
                    const published = b.status === "published";
                    return (
                      <Pressable
                        key={b.id}
                        style={styles.bookCard}
                        onPress={() => setDetailBook(b)}
                      >
                        <LinearGradient
                          colors={b.colors}
                          start={{ x: 0, y: 0 }}
                          end={{ x: 1, y: 1 }}
                          style={styles.cover}
                        >
                          <Ionicons
                            name="book"
                            size={22}
                            color="rgba(255,255,255,0.95)"
                          />
                          <View style={{ gap: 4 }}>
                            <View style={[styles.coverLine, { width: 28 }]} />
                            <View
                              style={[
                                styles.coverLine,
                                { width: 18, opacity: 0.5 },
                              ]}
                            />
                          </View>
                        </LinearGradient>

                        <View style={{ flex: 1 }}>
                          <View style={styles.bookTop}>
                            <View
                              style={[
                                styles.badge,
                                {
                                  backgroundColor:
                                    (published ? C.ok : C.warn) + "1F",
                                  borderColor:
                                    (published ? C.ok : C.warn) + "55",
                                },
                              ]}
                            >
                              <View
                                style={[
                                  styles.badgeDot,
                                  {
                                    backgroundColor: published ? C.ok : C.warn,
                                  },
                                ]}
                              />
                              <Text
                                style={[
                                  styles.badgeText,
                                  { color: published ? C.ok : C.warn },
                                ]}
                              >
                                {published ? "Published" : "Draft"}
                              </Text>
                            </View>
                            <View style={styles.ratingRow}>
                              <Ionicons name="star" size={13} color={C.warn} />
                              <Text style={styles.ratingText}>
                                {b.rating > 0 ? b.rating.toFixed(1) : "New"}
                              </Text>
                            </View>
                          </View>

                          <Text style={styles.bookTitle} numberOfLines={1}>
                            {b.title}
                          </Text>
                          <Text style={styles.bookAuthor} numberOfLines={1}>
                            {b.author} · {b.genre}
                          </Text>

                          <View style={styles.actions}>
                            <Pressable
                              onPress={() => toggleStatus(b.id)}
                              style={styles.actionBtn}
                              hitSlop={6}
                            >
                              <Ionicons
                                name={
                                  published ? "eye-off-outline" : "eye-outline"
                                }
                                size={17}
                                color={C.accent2}
                              />
                              <Text
                                style={[
                                  styles.actionText,
                                  { color: C.accent2 },
                                ]}
                              >
                                {published ? "Unpublish" : "Publish"}
                              </Text>
                            </Pressable>
                            <View style={{ flex: 1 }} />
                            <Pressable
                              onPress={() => openEdit(b)}
                              style={styles.roundBtn}
                              hitSlop={6}
                            >
                              <Ionicons
                                name="create-outline"
                                size={18}
                                color="#fff"
                              />
                            </Pressable>
                            <Pressable
                              onPress={() => setDeleteId(b.id)}
                              style={[styles.roundBtn, styles.roundBtnDanger]}
                              hitSlop={6}
                            >
                              <Ionicons
                                name="trash-outline"
                                size={18}
                                color={C.danger}
                              />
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
                <Text style={styles.sheetTitle}>
                  {editingId ? "Edit book" : "Add new book"}
                </Text>
                <Text style={styles.sheetSub}>
                  Fill in the book details below.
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
                  label="Book title"
                  icon="book-outline"
                  value={fTitle}
                  onChangeText={setFTitle}
                />
                <FloatingInput
                  label="Author"
                  icon="person-outline"
                  value={fAuthor}
                  onChangeText={setFAuthor}
                  autoCapitalize="words"
                />
                <FloatingInput
                  label="Genre"
                  icon="pricetag-outline"
                  value={fGenre}
                  onChangeText={setFGenre}
                  autoCapitalize="words"
                />
                <DescriptionInput
                  value={fDescription}
                  onChangeText={setFDescription}
                />
              </View>

              {/* Status segmented control */}
              <Text style={styles.segLabel}>Visibility</Text>
              <View style={styles.segment}>
                {(["published", "draft"] as const).map((s) => {
                  const on = fStatus === s;
                  return (
                    <Pressable
                      key={s}
                      onPress={() => setFStatus(s)}
                      style={[styles.segItem, on && styles.segItemOn]}
                    >
                      <Ionicons
                        name={
                          s === "published"
                            ? "globe-outline"
                            : "document-outline"
                        }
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
            </ScrollView>

            <PressScale onPress={saveBook} style={styles.primary}>
              <Text style={styles.primaryText}>
                {editingId ? "Save changes" : "Add book"}
              </Text>
              <View style={styles.arrow}>
                <Ionicons name="checkmark" size={18} color="#fff" />
              </View>
            </PressScale>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Book detail popup (new design) */}
      <BookDetail
        book={detailBook}
        onClose={() => setDetailBook(null)}
        onEdit={openEdit}
      />

      {/* Delete confirmation */}
      <Modal
        visible={!!deleteId}
        transparent
        animationType="fade"
        onRequestClose={() => setDeleteId(null)}
      >
        <View style={styles.dialogWrap}>
          <Pressable
            style={styles.backdrop}
            onPress={() => setDeleteId(null)}
          />
          <View style={styles.dialog}>
            <View style={styles.dialogIcon}>
              <Ionicons name="trash-outline" size={26} color={C.danger} />
            </View>
            <Text style={styles.dialogTitle}>Delete this book?</Text>
            <Text style={styles.dialogText} numberOfLines={3}>
              “{books.find((b) => b.id === deleteId)?.title}” will be removed
              from your library. This can’t be undone.
            </Text>
            <View style={styles.dialogRow}>
              <Pressable
                onPress={() => setDeleteId(null)}
                style={[styles.dialogBtn, styles.dialogCancel]}
              >
                <Text style={styles.dialogCancelText}>Cancel</Text>
              </Pressable>
              <Pressable
                onPress={deleteBook}
                style={[styles.dialogBtn, styles.dialogDelete]}
              >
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
  searchInput: {
    flex: 1,
    color: C.text,
    fontSize: 15.5,
    marginLeft: 10,
    height: "100%",
  },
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
  coverLine: {
    height: 3.5,
    borderRadius: 2,
    backgroundColor: "rgba(255,255,255,0.85)",
  },
  bookTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 8,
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
  badgeDot: { width: 6, height: 6, borderRadius: 3 },
  badgeText: { fontSize: 11.5, fontWeight: "700" },
  ratingRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  ratingText: { color: C.text, fontSize: 13, fontWeight: "700" },
  bookTitle: {
    color: C.text,
    fontSize: 17,
    fontWeight: "800",
    letterSpacing: -0.3,
  },
  bookAuthor: { color: C.muted, fontSize: 13.5, marginTop: 3 },
  bookDesc: {
    color: "rgba(255,255,255,0.45)",
    fontSize: 12.5,
    lineHeight: 18,
    marginTop: 6,
  },
  actions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: "auto",
    paddingTop: 12,
  },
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
  roundBtnDanger: {
    borderColor: "rgba(248,113,113,0.35)",
    backgroundColor: "rgba(248,113,113,0.10)",
  },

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
  textInput: {
    color: C.text,
    fontSize: 16,
    height: 62,
    paddingTop: 20,
    paddingBottom: 0,
  },

  /* description textarea */
  descBox: {
    borderRadius: 20,
    borderWidth: 1.2,
    borderColor: C.border,
    backgroundColor: "rgba(255,255,255,0.04)",
    padding: 16,
  },
  descHead: { flexDirection: "row", alignItems: "center", gap: 10 },
  descLabel: { flex: 1, color: C.muted, fontSize: 13, fontWeight: "600" },
  descCount: { color: "rgba(255,255,255,0.35)", fontSize: 12 },
  descInput: {
    color: C.text,
    fontSize: 15.5,
    lineHeight: 22,
    minHeight: 96,
    maxHeight: 150,
    textAlignVertical: "top",
    paddingTop: 10,
    paddingBottom: 0,
  },

  segLabel: {
    color: C.muted,
    fontSize: 13,
    fontWeight: "600",
    marginTop: 18,
    marginBottom: 10,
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

  /* delete dialog */
  dialogWrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 28,
  },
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
  dialogTitle: {
    color: C.text,
    fontSize: 20,
    fontWeight: "800",
    letterSpacing: -0.4,
  },
  dialogText: {
    color: C.muted,
    fontSize: 14.5,
    lineHeight: 21,
    textAlign: "center",
    marginTop: 8,
    marginBottom: 22,
  },
  dialogRow: { flexDirection: "row", gap: 12, width: "100%" },
  dialogBtn: {
    flex: 1,
    height: 52,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
  },
  dialogCancel: {
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: "rgba(255,255,255,0.06)",
  },
  dialogCancelText: { color: C.text, fontSize: 15, fontWeight: "700" },
  dialogDelete: { backgroundColor: C.danger },
  dialogDeleteText: { color: "#fff", fontSize: 15, fontWeight: "800" },

  /* ---------- NEW: book detail sheet (2030 look) ---------- */
  bdBackdrop: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(0,0,0,0.7)",
  },
  bdSheet: {
    marginTop: "auto",
    maxHeight: "90%",
    borderTopLeftRadius: 38,
    borderTopRightRadius: 38,
    overflow: "hidden",
    borderWidth: 1,
    borderBottomWidth: 0,
    borderColor: "rgba(255,255,255,0.14)",
    backgroundColor: "#12111C",
    paddingTop: 12,
  },
  bdAuroraA: {
    position: "absolute",
    top: -120,
    left: -100,
    width: 360,
    height: 360,
    borderRadius: 999,
  },
  bdAuroraB: {
    position: "absolute",
    top: 60,
    right: -140,
    width: 320,
    height: 320,
    borderRadius: 999,
  },
  bdEdge: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 2.5,
  },
  bdClose: { position: "absolute", top: 18, right: 18, zIndex: 5 },
  bdBody: { padding: 22, paddingTop: 10, paddingBottom: 12, alignItems: "stretch" },

  bdCoverWrap: {
    alignItems: "center",
    justifyContent: "center",
    height: 210,
    marginBottom: 6,
  },
  bdGlow: {
    position: "absolute",
    width: 170,
    height: 170,
    borderRadius: 85,
    opacity: 0.6,
  },
  bdCover: {
    width: 116,
    height: 164,
    borderRadius: 20,
    padding: 14,
    justifyContent: "space-between",
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.45)",
    shadowColor: "#000",
    shadowOpacity: 0.5,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 14 },
    elevation: 14,
  },

  bdGenre: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "rgba(34,211,238,0.35)",
    backgroundColor: "rgba(34,211,238,0.10)",
  },
  bdGenreText: { color: C.accent2, fontSize: 12.5, fontWeight: "800", letterSpacing: 0.4 },
  bdTitle: {
    color: C.text,
    fontSize: 30,
    lineHeight: 34,
    fontWeight: "800",
    letterSpacing: -1,
    textAlign: "center",
    marginTop: 14,
  },
  bdAuthor: { color: C.muted, fontSize: 15, marginTop: 6 },

  bdTiles: { flexDirection: "row", gap: 10, marginTop: 22 },
  bdTile: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 14,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: "rgba(255,255,255,0.06)",
    gap: 4,
  },
  bdTileValue: { color: C.text, fontSize: 18, fontWeight: "800", letterSpacing: -0.4 },
  bdTileLabel: { color: C.muted, fontSize: 11.5, fontWeight: "600" },

  bdDescCard: {
    marginTop: 14,
    padding: 18,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: "rgba(255,255,255,0.04)",
  },
  bdLabelRow: { flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 12 },
  bdLabelBar: { width: 4, height: 16, borderRadius: 2 },
  bdLabel: { color: C.muted, fontSize: 12, fontWeight: "800", letterSpacing: 1.8 },
  bdDesc: { color: "rgba(255,255,255,0.86)", fontSize: 16, lineHeight: 26 },
  bdFade: { position: "absolute", left: 0, right: 0, bottom: 0, height: 44 },
  bdMore: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 10, alignSelf: "flex-start" },
  bdMoreText: { color: C.accent2, fontSize: 14, fontWeight: "800" },

  bdActions: {
    flexDirection: "row",
    gap: 12,
    paddingHorizontal: 22,
    paddingTop: 12,
    paddingBottom: 30,
  },
  bdBtn: {
    height: 56,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 8,
  },
  bdBtnGhost: {
    width: 110,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: "rgba(255,255,255,0.06)",
  },
  bdBtnGhostText: { color: "#fff", fontSize: 15, fontWeight: "700" },
  bdDoneWrap: {
    flex: 1,
    height: 56,
    borderRadius: 28,
    backgroundColor: "#12111C",
    shadowColor: C.accent,
    shadowOpacity: 0.55,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
  bdDone: {
    flex: 1,
    borderRadius: 28,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  bdBtnSolidText: { color: "#fff", fontSize: 16.5, fontWeight: "800" },
});