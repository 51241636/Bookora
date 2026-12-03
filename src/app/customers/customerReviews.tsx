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
import { useRouter, useLocalSearchParams } from "expo-router";
import { getAllBooks } from "@/service/bookService";
import { Book } from "@/DTO/bookDTO";
import { createReview, Review } from "@/DTO/reviewDTO";
import { deleteSavedReview, getAllReviews, saveNewReview, updateReview } from "@/service/reviewService";
import { auth } from "@/config/firebaseConfig";

/* ---------- Types & sample data (UI only, no backend) ---------- */
// the book chosen for a review (from the database)
type PickedBook = {
  id?: string;
  title: string;
  author: string;
  colors: [string, string];
};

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
  pink: "#F472B6",
  danger: "#F87171",
  warn: "#FBBF24",
  ok: "#34D399",
};

const RATING_LABEL = ["Tap to rate", "Poor", "Fair", "Good", "Great", "Loved it!"];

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
    </Animated.View>
  );
}

/* ---------- Review text area ---------- */
function ReviewInput({
  value,
  onChangeText,
  max = 400,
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
        <Ionicons name="chatbubble-ellipses-outline" size={20} color={focused ? C.accent : C.muted} />
        <Text style={[styles.descLabel, focused && { color: C.accent }]}>Your review</Text>
        <Text style={styles.descCount}>
          {value.length}/{max}
        </Text>
      </View>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        placeholder="What did you love (or not) about this book?"
        placeholderTextColor="rgba(255,255,255,0.35)"
        multiline
        maxLength={max}
        style={styles.descInput}
        selectionColor={C.accent}
      />
    </View>
  );
}

/* ---------- Read-only stars ---------- */
function Stars({ value, size = 15 }: { value: number; size?: number }) {
  return (
    <View style={{ flexDirection: "row", gap: 2 }}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Ionicons
          key={i}
          name={i <= value ? "star" : "star-outline"}
          size={size}
          color={i <= value ? C.warn : "rgba(255,255,255,0.25)"}
        />
      ))}
    </View>
  );
}

/* ---------- Interactive star picker ---------- */
function StarPicker({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  const scales = useRef([1, 2, 3, 4, 5].map(() => new Animated.Value(1))).current;
  const pick = (n: number) => {
    onChange(n);
    Animated.sequence([
      Animated.spring(scales[n - 1], { toValue: 1.35, useNativeDriver: true, speed: 50, bounciness: 14 }),
      Animated.spring(scales[n - 1], { toValue: 1, useNativeDriver: true, speed: 30 }),
    ]).start();
  };
  return (
    <View style={styles.pickerBox}>
      <View style={{ flexDirection: "row", gap: 10 }}>
        {[1, 2, 3, 4, 5].map((n) => (
          <Pressable key={n} onPress={() => pick(n)} hitSlop={6}>
            <Animated.View style={{ transform: [{ scale: scales[n - 1] }] }}>
              <Ionicons
                name={n <= value ? "star" : "star-outline"}
                size={38}
                color={n <= value ? C.warn : "rgba(255,255,255,0.3)"}
              />
            </Animated.View>
          </Pressable>
        ))}
      </View>
      <Text style={[styles.pickerLabel, value > 0 && { color: C.warn }]}>{RATING_LABEL[value]}</Text>
    </View>
  );
}

/* ---------- Screen ---------- */
export default function MyReviews() {
  const router = useRouter();
  const { bookId: bookIdParam } = useLocalSearchParams<{ bookId?: string }>();
  const { width } = useWindowDimensions();

  const [reviews, setReviews] = useState<Review[]>([]);
  const [filter, setFilter] = useState<"all" | "5" | "4" | "low">("all");
  const [expanded, setExpanded] = useState<string[]>([]);
  const [liked, setLiked] = useState<string[]>([]);
  const [scope, setScope] = useState<"all" | "mine">("all");

  // add / edit sheet
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [fTitle, setFTitle] = useState("");
  const [fRating, setFRating] = useState(0);
  const [fText, setFText] = useState("");

  const [deleteId, setDeleteId] = useState<string | null>(null);

  // books loaded from the database for the "choose a book" step
  const [allBooks, setAllBooks] = useState<Book[]>([]);
  const [booksLoading, setBooksLoading] = useState(true);
  const [bookQuery, setBookQuery] = useState("");
  const [selectedBook, setSelectedBook] = useState<PickedBook | null>(null);

  useEffect(() => {
    const loadBooks = async () => {
      try {
        const list = await getAllBooks();
        if (list) setAllBooks(list);
      } catch (error) {
        console.log("Error loading books:", error);
      } finally {
        setBooksLoading(false);
      }
    };
    loadBooks();
  }, []);

  const [reviewsLoading, setReviewsLoading] = useState(true);
  const [error, setError] = useState<string>("");

  useEffect(() => {
    let mounted = true;
    const loadReviews = async () => {
      try {
        setReviewsLoading(true);
        setError("");
        const savedReviewList = await getAllReviews();
        if (mounted) setReviews(savedReviewList ?? []);
      } catch (err) {
        console.log("Error loading reviews:", err);
        if (mounted) setError("Unable to load reviews. Please try again.");
      } finally {
        if (mounted) setReviewsLoading(false);
      }
    };
    loadReviews();
    return () => {
      mounted = false;
    };
  }, []);

  // only published books can be reviewed; filtered by the search box
  const pickable = useMemo(() => {
    const q = bookQuery.trim().toLowerCase();
    return allBooks.filter(
      (b) =>
        b.status === "published" &&
        (!q ||
          b.title.toLowerCase().includes(q) ||
          b.author.toLowerCase().includes(q) ||
          (b.genre ?? "").toLowerCase().includes(q)),
    );
  }, [allBooks, bookQuery]);

  const enter = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(enter, { toValue: 1, duration: 900, easing: Easing.out(Easing.exp), useNativeDriver: true }).start();
  }, []);
  const fade = {
    opacity: enter,
    transform: [{ translateY: enter.interpolate({ inputRange: [0, 1], outputRange: [30, 0] }) }],
  };

  const activeBookId = bookIdParam || undefined;
  const uid = auth.currentUser?.uid;
  const isMine = (r: Review) => !!uid && r.userId === uid;
  const bookFilterTitle = activeBookId
    ? reviews.find((r) => r.bookId === activeBookId)?.title ?? allBooks.find((b) => b.id === activeBookId)?.title
    : undefined;

  // everyone's active reviews (optionally for one book), or only mine
  const scoped = useMemo(
    () =>
      reviews.filter(
        (r) =>
          String((r as any).status ?? "Active").toLowerCase() !== "inactive" &&
          (!activeBookId || r.bookId === activeBookId) &&
          (scope === "all" || (!!uid && r.userId === uid)),
      ),
    [reviews, activeBookId, scope, uid],
  );

  const stats = useMemo(() => {
    const total = scoped.length;
    const avg = total ? scoped.reduce((s, r) => s + r.rating, 0) / total : 0;
    const likes = scoped.reduce((s, r) => s + r.likes, 0);
    const dist = [5, 4, 3, 2, 1].map((n) => scoped.filter((r) => r.rating === n).length);
    return { total, avg, likes, dist };
  }, [scoped]);

  const visible = useMemo(
    () =>
      scoped.filter((r) =>
        filter === "all" ? true : filter === "5" ? r.rating === 5 : filter === "4" ? r.rating === 4 : r.rating <= 3,
      ),
    [scoped, filter],
  );

  const openAdd = () => {
    setEditingId(null);
    setSelectedBook(null);
    setBookQuery("");
    setFTitle("");
    setFRating(0);
    setFText("");
    setSheetOpen(true);
  };

  const openEdit = (r: Review) => {
    if (r.userId !== auth.currentUser?.uid) return; // only the author can edit
    setEditingId(r.id);
    setSelectedBook({ id: r.bookId, title: r.title, author: r.author, colors: r.colors });
    setBookQuery("");
    setFTitle(r.title);
    setFRating(r.rating);
    setFText(r.text);
    setSheetOpen(true);
  };

  const saveReview = async () => {
    const currentUser = auth.currentUser;
    if (!currentUser) {
      alert("Please login first");
      return;
    }
    if (!selectedBook || fRating === 0 || !fText.trim()) return;
    if (editingId) {
        const nr: createReview = {
        title: selectedBook.title,
        author: selectedBook.author,
        bookId: selectedBook.id,
        userId: currentUser.uid,
        rating: fRating,
        text: fText.trim(),
        date: "Just now",
        likes: 0,
        colors: selectedBook.colors,
        status: "Active",
      };
      updateReview(editingId, nr);
      setReviews((prev) =>
        prev.map((r) =>
          r.id === editingId && r.userId === currentUser.uid ? { ...r, rating: fRating, text: fText.trim() } : r,
        ),
      );
    } else {
      const nr: createReview = {
        title: selectedBook.title,
        author: selectedBook.author,
        bookId: selectedBook.id,
        userId: currentUser.uid,
        rating: fRating,
        text: fText.trim(),
        date: "Just now",
        likes: 0,
        colors: selectedBook.colors,
        status: "Active",
      };
      const reviewId = await saveNewReview(nr);
      setReviews((prev) => [{ id: reviewId, ...nr }, ...prev]);
    }
    setSheetOpen(false);
  };

  const deleteReview = async() => {
     if(deleteId){
            const newStatus="Inactive";
            await deleteSavedReview(deleteId, { status: newStatus });

             setReviews((prev) => prev.filter((r) => !(r.id === deleteId && r.userId === auth.currentUser?.uid)));
            setDeleteId(null);
        }
   
  };

  const toggle = (arr: string[], id: string) => (arr.includes(id) ? arr.filter((x) => x !== id) : [...arr, id]);
  const canSave = !!selectedBook && fRating > 0 && !!fText.trim();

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
                  <Ionicons name="star" size={14} color={C.warn} />
                  <Text style={styles.pillText}>My Reviews</Text>
                </View>
              </View>

              <Text style={styles.title}>{scope === "mine" ? "Your" : "Community"}{"\n"}reviews</Text>
              <Text style={styles.subtitle}>
                {scope === "mine"
                  ? "Everything you’ve said about the books you’ve read."
                  : "See what every reader is saying about the books."}
              </Text>

              {!!activeBookId && (
                <View style={styles.bookBanner}>
                  <Ionicons name="book" size={16} color={C.accent2} />
                  <Text style={styles.bookBannerText} numberOfLines={1}>
                    Reviews for “{bookFilterTitle ?? "this book"}”
                  </Text>
                  <Pressable onPress={() => router.setParams({ bookId: "" })} hitSlop={8}>
                    <Text style={styles.changeText}>Show all</Text>
                  </Pressable>
                </View>
              )}

              <View style={styles.scopeRow}>
                {(
                  [
                    { k: "all", l: "Community", i: "people" },
                    { k: "mine", l: "My reviews", i: "person" },
                  ] as const
                ).map((o) => {
                  const on = scope === o.k;
                  return (
                    <Pressable key={o.k} onPress={() => setScope(o.k)} style={[styles.scopeItem, on && styles.scopeItemOn]}>
                      <Ionicons name={o.i} size={16} color={on ? "#0B0B12" : C.muted} />
                      <Text style={[styles.scopeText, on && styles.scopeTextOn]}>{o.l}</Text>
                    </Pressable>
                  );
                })}
              </View>

              {/* Summary hero */}
              <LinearGradient
                colors={["#7C3AED", "#C026D3", "#F472B6"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.hero}
              >
                <View style={styles.circleBig} />
                <View style={styles.circleSmall} />

                <View style={styles.heroLeft}>
                  <Text style={styles.heroLabel}>AVERAGE RATING</Text>
                  <Text style={styles.heroAvg}>{stats.avg.toFixed(1)}</Text>
                  <Stars value={Math.round(stats.avg)} size={16} />
                  <Text style={styles.heroSub}>{stats.total} reviews</Text>
                </View>

                <View style={styles.heroBars}>
                  {[5, 4, 3, 2, 1].map((n, i) => {
                    const pct = stats.total ? stats.dist[i] / stats.total : 0;
                    return (
                      <View key={n} style={styles.barRow}>
                        <Text style={styles.barNum}>{n}</Text>
                        <View style={styles.barTrack}>
                          <View style={[styles.barFill, { width: `${Math.max(pct * 100, pct > 0 ? 8 : 0)}%` }]} />
                        </View>
                      </View>
                    );
                  })}
                </View>
              </LinearGradient>

              {/* Mini stats */}
              <View style={styles.statsRow}>
                {[
                  { label: "Reviews", value: stats.total, icon: "chatbubbles-outline", color: C.accent },
                  { label: "Helpful votes", value: stats.likes, icon: "thumbs-up-outline", color: C.ok },
                  { label: "5-star", value: stats.dist[0], icon: "star-outline", color: C.warn },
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

              {/* Filter chips */}
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }}>
                <View style={styles.chipsRow}>
                  {(
                    [
                      { k: "all", l: "All" },
                      { k: "5", l: "5 ★" },
                      { k: "4", l: "4 ★" },
                      { k: "low", l: "3 ★ & below" },
                    ] as const
                  ).map((f) => {
                    const on = filter === f.k;
                    return (
                      <Pressable key={f.k} onPress={() => setFilter(f.k)} style={[styles.chip, on && styles.chipOn]}>
                        <Text style={[styles.chipText, on && styles.chipTextOn]}>{f.l}</Text>
                      </Pressable>
                    );
                  })}
                </View>
              </ScrollView>

              {/* Review list */}
              {reviewsLoading ? (
                <View style={styles.empty}>
                  <View style={styles.emptyIcon}>
                    <Ionicons name="hourglass-outline" size={30} color={C.accent} />
                  </View>
                  <Text style={styles.emptyTitle}>Loading reviews…</Text>
                </View>
              ) : !!error ? (
                <View style={styles.empty}>
                  <View style={styles.emptyIcon}>
                    <Ionicons name="alert-circle-outline" size={30} color={C.danger} />
                  </View>
                  <Text style={styles.emptyTitle}>Something went wrong</Text>
                  <Text style={styles.emptyText}>{error}</Text>
                </View>
              ) : visible.length === 0 ? (
                <View style={styles.empty}>
                  <View style={styles.emptyIcon}>
                    <Ionicons name="chatbubble-outline" size={30} color={C.accent} />
                  </View>
                  <Text style={styles.emptyTitle}>No reviews here</Text>
                  <Text style={styles.emptyText}>Try another filter or write a new review.</Text>
                </View>
              ) : (
                <View style={{ gap: 14 }}>
                  {visible.map((r) => {
                    const isOpen = expanded.includes(r.id);
                    const long = r.text.length > 110;
                    const isLiked = liked.includes(r.id);
                    const mine = isMine(r);
                    return (
                      <View key={r.id} style={styles.card}>
                        {/* top: cover + book info */}
                        <View style={styles.cardTop}>
                          <LinearGradient
                            colors={r.colors}
                            start={{ x: 0, y: 0 }}
                            end={{ x: 1, y: 1 }}
                            style={styles.miniCover}
                          >
                            <Ionicons name="book" size={18} color="rgba(255,255,255,0.95)" />
                          </LinearGradient>
                          <View style={{ flex: 1 }}>
                            <Text style={styles.bookTitle} numberOfLines={1}>{r.title}</Text>
                            <Text style={styles.bookAuthor} numberOfLines={1}>{r.author}</Text>
                            <View style={styles.starsRow}>
                              <Stars value={r.rating} />
                              <Text style={styles.dateText}>· {r.date}</Text>
                              {mine && (
                                <View style={styles.youTag}>
                                  <Text style={styles.youTagText}>YOU</Text>
                                </View>
                              )}
                            </View>
                          </View>
                          <View style={styles.ratingBadge}>
                            <Text style={styles.ratingBadgeText}>{r.rating}.0</Text>
                          </View>
                        </View>

                        {/* quote */}
                        <View style={styles.quoteBox}>
                          <Ionicons name="chatbox-ellipses" size={16} color={C.accent} style={{ marginTop: 3 }} />
                          <View style={{ flex: 1 }}>
                            <Text style={styles.reviewText} numberOfLines={isOpen || !long ? undefined : 3}>
                              {r.text}
                            </Text>
                            {long && (
                              <Pressable onPress={() => setExpanded((p) => toggle(p, r.id))} hitSlop={8}>
                                <Text style={styles.more}>{isOpen ? "Show less" : "Read more"}</Text>
                              </Pressable>
                            )}
                          </View>
                        </View>

                        {/* actions */}
                        <View style={styles.actions}>
                          <Pressable
                            onPress={() => setLiked((p) => toggle(p, r.id))}
                            style={[styles.likeBtn, isLiked && styles.likeBtnOn]}
                            hitSlop={6}
                          >
                            <Ionicons
                              name={isLiked ? "thumbs-up" : "thumbs-up-outline"}
                              size={15}
                              color={isLiked ? C.ok : C.muted}
                            />
                            <Text style={[styles.likeText, isLiked && { color: C.ok }]}>
                              {r.likes + (isLiked ? 1 : 0)}
                            </Text>
                          </Pressable>
                          <View style={{ flex: 1 }} />
                          {mine ? (
                            <>
                              <Pressable onPress={() => openEdit(r)} style={styles.roundBtn} hitSlop={6}>
                                <Ionicons name="create-outline" size={18} color="#fff" />
                              </Pressable>
                              <Pressable
                                onPress={() => setDeleteId(r.id)}
                                style={[styles.roundBtn, styles.roundBtnDanger]}
                                hitSlop={6}
                              >
                                <Ionicons name="trash-outline" size={18} color={C.danger} />
                              </Pressable>
                            </>
                          ) : (
                            <View style={styles.lockTag}>
                              <Ionicons name="lock-closed-outline" size={13} color={C.muted} />
                              <Text style={styles.lockText}>Reader’s review</Text>
                            </View>
                          )}
                        </View>
                      </View>
                    );
                  })}
                </View>
              )}
            </View>
          </ScrollView>

          {/* Floating write button */}
          <View pointerEvents="box-none" style={styles.fabWrap}>
            <PressScale onPress={openAdd} style={styles.fab}>
              <View style={styles.fabIcon}>
                <Ionicons name="create" size={18} color="#fff" />
              </View>
              <Text style={styles.fabText}>Write review</Text>
            </PressScale>
          </View>
        </Animated.View>
      </SafeAreaView>

      {/* Add / Edit sheet */}
      <Modal visible={sheetOpen} transparent animationType="slide" onRequestClose={() => setSheetOpen(false)}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
          <Pressable style={styles.backdrop} onPress={() => setSheetOpen(false)} />
          <View style={styles.sheet}>
            <View style={styles.grabber} />
            <View style={styles.sheetHead}>
              <View>
                <Text style={styles.sheetTitle}>{editingId ? "Edit review" : "Write a review"}</Text>
                <Text style={styles.sheetSub}>
                  {selectedBook ? "Share your honest thoughts." : "First, choose the book you read."}
                </Text>
              </View>
              <Pressable onPress={() => setSheetOpen(false)} style={styles.iconBtn} hitSlop={10}>
                <Ionicons name="close" size={20} color="#fff" />
              </Pressable>
            </View>

            <ScrollView style={{ flexGrow: 0 }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
              <View style={{ gap: 14 }}>
                {!selectedBook ? (
                  <>
                    <View style={styles.bookSearch}>
                      <Ionicons name="search-outline" size={20} color={C.muted} />
                      <TextInput
                        value={bookQuery}
                        onChangeText={setBookQuery}
                        placeholder="Search book title, author or genre"
                        placeholderTextColor="rgba(255,255,255,0.35)"
                        style={styles.bookSearchInput}
                        selectionColor={C.accent}
                        autoCorrect={false}
                      />
                      {bookQuery.length > 0 && (
                        <Pressable onPress={() => setBookQuery("")} hitSlop={10}>
                          <Ionicons name="close-circle" size={18} color={C.muted} />
                        </Pressable>
                      )}
                    </View>

                    {booksLoading ? (
                      <View style={styles.pickState}>
                        <Ionicons name="hourglass-outline" size={24} color={C.accent} />
                        <Text style={styles.pickStateText}>Loading books…</Text>
                      </View>
                    ) : pickable.length === 0 ? (
                      <View style={styles.pickState}>
                        <Ionicons name="book-outline" size={24} color={C.accent} />
                        <Text style={styles.pickStateText}>No books found</Text>
                      </View>
                    ) : (
                      <View style={{ gap: 10 }}>
                        <Text style={styles.pickHint}>{pickable.length} books available</Text>
                        {pickable.slice(0, 30).map((b) => (
                          <Pressable
                            key={b.id}
                            style={styles.pickRow}
                            onPress={() =>
                              setSelectedBook({
                                id: b.id,
                                title: b.title,
                                author: b.author,
                                colors: b.colors as [string, string],
                              })
                            }
                          >
                            <LinearGradient
                              colors={b.colors as [string, string]}
                              start={{ x: 0, y: 0 }}
                              end={{ x: 1, y: 1 }}
                              style={styles.pickCover}
                            >
                              <Ionicons name="book" size={16} color="rgba(255,255,255,0.95)" />
                            </LinearGradient>
                            <View style={{ flex: 1 }}>
                              <Text style={styles.pickTitle} numberOfLines={1}>{b.title}</Text>
                              <Text style={styles.pickAuthor} numberOfLines={1}>
                                {b.author} · {b.genre}
                              </Text>
                            </View>
                            <Ionicons name="chevron-forward" size={18} color={C.muted} />
                          </Pressable>
                        ))}
                      </View>
                    )}
                  </>
                ) : (
                  <>
                    <View style={styles.selCard}>
                      <LinearGradient
                        colors={selectedBook.colors}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                        style={styles.pickCover}
                      >
                        <Ionicons name="book" size={16} color="rgba(255,255,255,0.95)" />
                      </LinearGradient>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.selLabel}>REVIEWING</Text>
                        <Text style={styles.pickTitle} numberOfLines={1}>{selectedBook.title}</Text>
                        <Text style={styles.pickAuthor} numberOfLines={1}>{selectedBook.author}</Text>
                      </View>
                      {!editingId && (
                        <Pressable onPress={() => setSelectedBook(null)} style={styles.changeBtn} hitSlop={8}>
                          <Text style={styles.changeText}>Change</Text>
                        </Pressable>
                      )}
                    </View>
                    <StarPicker value={fRating} onChange={setFRating} />
                    <ReviewInput value={fText} onChangeText={setFText} />
                  </>
                )}
              </View>
              <View style={{ height: 22 }} />
            </ScrollView>

            <PressScale onPress={saveReview} style={[styles.primary, !canSave && { opacity: 0.45 }]}>
              <Text style={styles.primaryText}>{editingId ? "Save changes" : "Post review"}</Text>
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
            <Text style={styles.dialogTitle}>Delete this review?</Text>
            <Text style={styles.dialogText} numberOfLines={3}>
              Your review of “{reviews.find((r) => r.id === deleteId)?.title}” will be removed. This can’t be undone.
            </Text>
            <View style={styles.dialogRow}>
              <Pressable onPress={() => setDeleteId(null)} style={[styles.dialogBtn, styles.dialogCancel]}>
                <Text style={styles.dialogCancelText}>Cancel</Text>
              </Pressable>
              <Pressable onPress={deleteReview} style={[styles.dialogBtn, styles.dialogDelete]}>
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

  /* hero summary */
  hero: {
    flexDirection: "row",
    alignItems: "center",
    padding: 22,
    borderRadius: 30,
    marginBottom: 14,
    overflow: "hidden",
    gap: 18,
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
    top: -70,
    backgroundColor: "rgba(255,255,255,0.12)",
  },
  circleSmall: {
    position: "absolute",
    width: 90,
    height: 90,
    borderRadius: 45,
    left: 60,
    bottom: -45,
    backgroundColor: "rgba(255,255,255,0.10)",
  },
  heroLeft: { alignItems: "flex-start" },
  heroLabel: { color: "rgba(255,255,255,0.8)", fontSize: 11, fontWeight: "800", letterSpacing: 1.6 },
  heroAvg: { color: "#fff", fontSize: 54, fontWeight: "800", letterSpacing: -2, marginVertical: 2 },
  heroSub: { color: "rgba(255,255,255,0.8)", fontSize: 13, marginTop: 6, fontWeight: "600" },
  heroBars: { flex: 1, gap: 7 },
  barRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  barNum: { color: "rgba(255,255,255,0.85)", fontSize: 12, fontWeight: "800", width: 10 },
  barTrack: { flex: 1, height: 7, borderRadius: 4, backgroundColor: "rgba(255,255,255,0.22)", overflow: "hidden" },
  barFill: { height: "100%", borderRadius: 4, backgroundColor: "#fff" },

  /* stats */
  statsRow: { flexDirection: "row", gap: 12, marginBottom: 18 },
  statCard: { flex: 1, padding: 14, borderRadius: 22, borderWidth: 1, borderColor: C.border, backgroundColor: C.glass },
  statIcon: { width: 34, height: 34, borderRadius: 12, alignItems: "center", justifyContent: "center", marginBottom: 12 },
  statValue: { color: C.text, fontSize: 24, fontWeight: "800", letterSpacing: -0.8 },
  statLabel: { color: C.muted, fontSize: 12, marginTop: 2 },

  chipsRow: { flexDirection: "row", gap: 10, marginBottom: 20 },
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

  /* review card */
  card: {
    padding: 16,
    borderRadius: 26,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: C.glass,
  },
  cardTop: { flexDirection: "row", alignItems: "center", gap: 14 },
  miniCover: {
    width: 52,
    height: 70,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOpacity: 0.4,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
  bookTitle: { color: C.text, fontSize: 16.5, fontWeight: "800", letterSpacing: -0.3 },
  bookAuthor: { color: C.muted, fontSize: 13, marginTop: 2 },
  starsRow: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 8 },
  dateText: { color: "rgba(255,255,255,0.4)", fontSize: 12 },
  ratingBadge: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "rgba(251,191,36,0.4)",
    backgroundColor: "rgba(251,191,36,0.12)",
    alignSelf: "flex-start",
  },
  ratingBadgeText: { color: C.warn, fontSize: 12.5, fontWeight: "800" },

  quoteBox: {
    flexDirection: "row",
    gap: 10,
    marginTop: 14,
    padding: 14,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: "rgba(255,255,255,0.04)",
  },
  reviewText: { color: "rgba(255,255,255,0.84)", fontSize: 14.5, lineHeight: 22 },
  more: { color: C.accent2, fontSize: 13, fontWeight: "800", marginTop: 8 },

  actions: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 14 },
  likeBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: "rgba(255,255,255,0.05)",
  },
  likeBtnOn: { borderColor: "rgba(52,211,153,0.45)", backgroundColor: "rgba(52,211,153,0.12)" },
  likeText: { color: C.muted, fontSize: 13, fontWeight: "700" },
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

  /* sheet */
  backdrop: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "rgba(0,0,0,0.6)" },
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

  pickerBox: {
    alignItems: "center",
    paddingVertical: 18,
    borderRadius: 20,
    borderWidth: 1.2,
    borderColor: C.border,
    backgroundColor: "rgba(255,255,255,0.04)",
    gap: 10,
  },
  pickerLabel: { color: C.muted, fontSize: 14, fontWeight: "700" },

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
    minHeight: 100,
    maxHeight: 150,
    textAlignVertical: "top",
    paddingTop: 10,
    paddingBottom: 0,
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
  primaryText: { color: "#0B0B12", fontSize: 17, fontWeight: "800", letterSpacing: -0.2 },
  arrow: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "#0B0B12",
    alignItems: "center",
    justifyContent: "center",
  },

  /* book picker */
  bookSearch: {
    flexDirection: "row",
    alignItems: "center",
    height: 54,
    paddingHorizontal: 16,
    borderRadius: 20,
    borderWidth: 1.2,
    borderColor: C.border,
    backgroundColor: "rgba(255,255,255,0.04)",
  },
  bookSearchInput: { flex: 1, color: C.text, fontSize: 15.5, marginLeft: 10, height: "100%" },
  pickHint: { color: C.muted, fontSize: 12.5, fontWeight: "600", marginLeft: 4 },
  pickRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 12,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: "rgba(255,255,255,0.05)",
  },
  pickCover: {
    width: 44,
    height: 60,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  pickTitle: { color: C.text, fontSize: 15.5, fontWeight: "800", letterSpacing: -0.2 },
  pickAuthor: { color: C.muted, fontSize: 12.5, marginTop: 3 },
  pickState: { alignItems: "center", gap: 10, paddingVertical: 36 },
  pickStateText: { color: C.muted, fontSize: 14, fontWeight: "600" },
  selCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 12,
    borderRadius: 20,
    borderWidth: 1.2,
    borderColor: "rgba(167,139,250,0.55)",
    backgroundColor: "rgba(167,139,250,0.10)",
  },
  selLabel: { color: C.accent, fontSize: 10.5, fontWeight: "800", letterSpacing: 1.6, marginBottom: 3 },
  changeBtn: {
    paddingHorizontal: 14,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: "rgba(255,255,255,0.08)",
  },
  changeText: { color: C.accent2, fontSize: 13, fontWeight: "800" },

  /* scope toggle, banner, tags */
  scopeRow: {
    flexDirection: "row",
    padding: 5,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: "rgba(255,255,255,0.05)",
    marginBottom: 18,
  },
  scopeItem: {
    flex: 1,
    height: 44,
    borderRadius: 999,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  scopeItemOn: { backgroundColor: "#fff" },
  scopeText: { color: C.muted, fontSize: 14, fontWeight: "700" },
  scopeTextOn: { color: "#0B0B12" },
  bookBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 14,
    height: 46,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "rgba(34,211,238,0.35)",
    backgroundColor: "rgba(34,211,238,0.10)",
    marginBottom: 14,
  },
  bookBannerText: { flex: 1, color: C.text, fontSize: 14, fontWeight: "700" },
  youTag: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "rgba(167,139,250,0.55)",
    backgroundColor: "rgba(167,139,250,0.15)",
  },
  youTagText: { color: C.accent, fontSize: 10, fontWeight: "800", letterSpacing: 1 },
  lockTag: { flexDirection: "row", alignItems: "center", gap: 6, height: 38 },
  lockText: { color: C.muted, fontSize: 12.5, fontWeight: "600" },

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