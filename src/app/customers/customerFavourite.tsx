import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  Modal,
  StyleSheet,
  Animated,
  Easing,
  useWindowDimensions,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { getFavouriteBooks, toggleFavourite } from "@/service/favouriteService";
import { Book } from "@/DTO/bookDTO";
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
  warn: "#FBBF24",
  ok: "#34D399",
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

/* ---------- Book cover ---------- */
function Cover({ book, style, iconSize = 24 }: { book: Book; style?: any; iconSize?: number }) {
  return (
    <LinearGradient colors={book.colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.cover, style]}>
      <View style={styles.coverShine} />
      <Ionicons name="book" size={iconSize} color="rgba(255,255,255,0.95)" />
      <View style={{ gap: 4 }}>
        <View style={[styles.coverLine, { width: "55%" }]} />
        <View style={[styles.coverLine, { width: "35%", opacity: 0.5 }]} />
      </View>
    </LinearGradient>
  );
}

/* ---------- Filled heart (tap to remove) ---------- */
function HeartBtn({ onPress, size = 36 }: { onPress: () => void; size?: number }) {
  const scale = useRef(new Animated.Value(1)).current;
  const tap = () => {
    Animated.sequence([
      Animated.spring(scale, { toValue: 0.7, useNativeDriver: true, speed: 60 }),
      Animated.spring(scale, { toValue: 1, useNativeDriver: true, speed: 30, bounciness: 12 }),
    ]).start();
    onPress();
  };
  return (
    <Pressable
      onPress={tap}
      hitSlop={8}
      style={[styles.heart, { width: size, height: size, borderRadius: size / 2 }]}
    >
      <Animated.View style={{ transform: [{ scale }] }}>
        <Ionicons name="heart" size={size * 0.5} color={C.pink} />
      </Animated.View>
    </Pressable>
  );
}

/* ---------- Detail popup ---------- */
function FavDetail({
  book,
  onClose,
  onRemove,
}: {
  book: Book | null;
  onClose: () => void;
  onRemove: (book:Book) => void;
}) {
  const float = useRef(new Animated.Value(0)).current;
  const enter = useRef(new Animated.Value(0)).current;
  const open = !!book;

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
        Animated.timing(float, { toValue: 1, duration: 2400, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(float, { toValue: 0, duration: 2400, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [open]);

  const rise = {
    opacity: enter,
    transform: [{ translateY: enter.interpolate({ inputRange: [0, 1], outputRange: [20, 0] }) }],
  };
  const bob = float.interpolate({ inputRange: [0, 1], outputRange: [0, -8] });
  const glowScale = float.interpolate({ inputRange: [0, 1], outputRange: [1, 1.18] });
  const glowOpacity = float.interpolate({ inputRange: [0, 1], outputRange: [0.45, 0.85] });

  return (
    <Modal visible={open} transparent animationType="slide" onRequestClose={onClose}>
      <View style={{ flex: 1 }}>
        <Pressable style={styles.backdrop} onPress={onClose} />
        {book && (
          <View style={styles.dSheet}>
            <LinearGradient colors={[book.colors[0] + "66", "transparent"]} style={styles.dAuroraA} />
            <LinearGradient colors={[book.colors[1] + "44", "transparent"]} style={styles.dAuroraB} />
            <LinearGradient colors={book.colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.dEdge} />
            <View style={styles.grabber} />
            <Pressable onPress={onClose} style={[styles.iconBtn, styles.dClose]} hitSlop={10}>
              <Ionicons name="close" size={20} color="#fff" />
            </Pressable>

            <ScrollView contentContainerStyle={styles.dBody} showsVerticalScrollIndicator={false}>
              <View style={styles.dCoverWrap}>
                <Animated.View
                  style={[
                    styles.dGlow,
                    { backgroundColor: book.colors[0], opacity: glowOpacity, transform: [{ scale: glowScale }] },
                  ]}
                />
                <Animated.View style={{ transform: [{ translateY: bob }, { rotate: "-5deg" }] }}>
                  <Cover book={book} style={styles.dCover} iconSize={34} />
                </Animated.View>
              </View>

              <Animated.View style={[{ alignItems: "center" }, rise]}>
                <View style={styles.dGenre}>
                  <Ionicons name="heart" size={13} color={C.pink} />
                  <Text style={styles.dGenreText}>{book.genre}</Text>
                </View>
                <Text style={styles.dTitle}>{book.title}</Text>
                <Text style={styles.dAuthor}>by {book.author}</Text>
              </Animated.View>

              <Animated.View style={[styles.dTiles, rise]}>
                {[
                  { icon: "star", label: "Rating", value: book.rating.toFixed(1), color: C.warn },
                  { icon: "document-text-outline", label: "Pages", color: C.accent2 },
                  { icon: "time-outline", label: "Saved", color: C.pink },
                ].map((t) => (
                  <View key={t.label} style={styles.dTile}>
                    <Ionicons name={t.icon as any} size={17} color={t.color} />
                    <Text style={styles.dTileValue} numberOfLines={1}>{t.value}</Text>
                    <Text style={styles.dTileLabel}>{t.label}</Text>
                  </View>
                ))}
              </Animated.View>

              <Animated.View style={[styles.dDescCard, rise]}>
                <View style={styles.dLabelRow}>
                  <LinearGradient colors={book.colors} style={styles.dLabelBar} />
                  <Text style={styles.dLabel}>ABOUT THIS BOOK</Text>
                </View>
                <Text style={styles.dDesc}>{book.description}</Text>
              </Animated.View>
            </ScrollView>

            <View style={styles.dActions}>
              <Pressable
                style={styles.dRemove}
                onPress={() => {
                  onRemove(book);
                  onClose();
                }}
              >
                <Ionicons name="heart-dislike-outline" size={20} color={C.danger} />
              </Pressable>
              <Pressable
                onPress={onClose}
                style={({ pressed }) => [styles.dMainWrap, pressed && { opacity: 0.9, transform: [{ scale: 0.97 }] }]}
              >
                <LinearGradient colors={book.colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.dMain}>
                  <Ionicons name="book-outline" size={20} color="#fff" />
                  <Text style={styles.dMainText}>Start reading</Text>
                </LinearGradient>
              </Pressable>
            </View>
          </View>
        )}
      </View>
    </Modal>
  );
}

/* ---------- Screen ---------- */
export default function Favourites() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const contentW = Math.min(width, 520) - 44;
  const gridW = (contentW - 14) / 2;

  const [favs, setFavs] = useState<Book[]>([]);
  const [query, setQuery] = useState("");
  const [genre, setGenre] = useState("All");
  const [layout, setLayout] = useState<"grid" | "list">("grid");
  const [detailId, setDetailId] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

  // undo toast
  const [removed, setRemoved] = useState<{ book: Book; index: number } | null>(null);
  const toast = useRef(new Animated.Value(0)).current;
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const detailBook = favs.find((f) => f.id === detailId) ?? null;

  const enter = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(enter, { toValue: 1, duration: 900, easing: Easing.out(Easing.exp), useNativeDriver: true }).start();
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

   useEffect(() => {
      let mounted = true;
  
      const loadBooks = async () => {
        try {
          setLoading(true);
          setError(null);
          
          const favouriteBookList=await getFavouriteBooks();
  
          if (mounted) {
             if(favouriteBookList){
                  setFavs(favouriteBookList);
             }
              
  
          }
        } catch (error) {
          console.log("Error loading books:", error);
  
          if (mounted) {
            setError("Unable to load books. Please try again.");
          }
        } finally {
          if (mounted) {
            setLoading(false);
          }
        }
      };
  
      loadBooks();
  
      return () => {
        mounted = false;
      };
    }, []);
  const fade = {
    opacity: enter,
    transform: [{ translateY: enter.interpolate({ inputRange: [0, 1], outputRange: [30, 0] }) }],
  };

  const genres = useMemo(() => ["All", ...Array.from(new Set(favs.map((f) => f.genre)))], [favs]);

  useEffect(() => {
    if (!genres.includes(genre)) setGenre("All");
  }, [genres]);

  const stats = useMemo(() => {
    const total = favs.length;
    const avg = total ? favs.reduce((s, f) => s + f.rating, 0) / total : 0;
    return { total, avg, genres: new Set(favs.map((f) => f.genre)).size };
  }, [favs]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return favs.filter(
      (f) =>
        (genre === "All" || f.genre === genre) &&
        (!q || f.title.toLowerCase().includes(q) || f.author.toLowerCase().includes(q)),
    );
  }, [favs, query, genre]);

  const showToast = () => {
    toast.setValue(0);
    Animated.spring(toast, { toValue: 1, useNativeDriver: true, tension: 80, friction: 10 }).start();
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      Animated.timing(toast, { toValue: 0, duration: 220, useNativeDriver: true }).start(() => setRemoved(null));
    }, 4000);
  };

  const removeFav = (book:Book) => {
    console.log("book details",book)
        const currentUserId = auth.currentUser?.uid;
        if(currentUserId){
              toggleFavourite(currentUserId,book)
        }
    const index = favs.findIndex((f) => f.id === book.id);
    if (index < 0) return;
    setRemoved({ book: favs[index], index });
    setFavs((prev) => prev.filter((f) => f.id !== book.id));
    showToast();
  };

  const undo = () => {
    if (!removed) return;
    const { book, index } = removed;
    setFavs((prev) => {
      const next = [...prev];
      next.splice(Math.min(index, next.length), 0, book);
      return next;
    });
    if (timer.current) clearTimeout(timer.current);
    Animated.timing(toast, { toValue: 0, duration: 180, useNativeDriver: true }).start(() => setRemoved(null));
  };

  const toastStyle = {
    opacity: toast,
    transform: [{ translateY: toast.interpolate({ inputRange: [0, 1], outputRange: [30, 0] }) }],
  };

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
        colors={["rgba(244,114,182,0.30)", "transparent"]}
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
                  <Ionicons name="heart" size={14} color={C.pink} />
                  <Text style={styles.pillText}>My Favourites</Text>
                </View>
              </View>

              <Text style={styles.title}>Books{"\n"}you love</Text>
              <Text style={styles.subtitle}>Your saved stories, all in one place.</Text>

              {/* Hero */}
              <LinearGradient
                colors={["#F472B6", "#C026D3", "#7C3AED"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.hero}
              >
                <View style={styles.circleBig} />
                <View style={styles.circleSmall} />

                <View style={{ flex: 1 }}>
                  <Text style={styles.heroLabel}>SAVED BOOKS</Text>
                  <Text style={styles.heroNum}>{stats.total}</Text>
                  <View style={styles.heroMeta}>
                    <View style={styles.heroChip}>
                      <Ionicons name="star" size={12} color={C.warn} />
                      <Text style={styles.heroChipText}>{stats.avg.toFixed(1)} avg</Text>
                    </View>
                    <View style={styles.heroChip}>
                      <Ionicons name="pricetags" size={12} color="#fff" />
                      <Text style={styles.heroChipText}>{stats.genres} genres</Text>
                    </View>
                  </View>
                </View>

                {/* overlapping mini covers */}
                <View style={styles.stack}>
                  {favs.slice(0, 3).map((f, i) => (
                    <LinearGradient
                      key={f.id}
                      colors={f.colors}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      style={[
                        styles.stackItem,
                        { left: i * 26, zIndex: 3 - i, transform: [{ rotate: `${(i - 1) * 7}deg` }] },
                      ]}
                    >
                      <Ionicons name="book" size={16} color="rgba(255,255,255,0.95)" />
                    </LinearGradient>
                  ))}
                </View>
              </LinearGradient>

              {/* Search + layout toggle */}
              <View style={styles.searchRow}>
                <View style={styles.search}>
                  <Ionicons name="search-outline" size={20} color={C.muted} />
                  <TextInput
                    value={query}
                    onChangeText={setQuery}
                    placeholder="Search favourites"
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
                <Pressable
                  onPress={() => setLayout((l) => (l === "grid" ? "list" : "grid"))}
                  style={styles.layoutBtn}
                  hitSlop={6}
                >
                  <Ionicons name={layout === "grid" ? "list" : "grid"} size={20} color="#fff" />
                </Pressable>
              </View>

              {/* Genre chips */}
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bleed} contentContainerStyle={styles.chipsRow}>
                {genres.map((g) => {
                  const on = genre === g;
                  return (
                    <Pressable key={g} onPress={() => setGenre(g)} style={[styles.chip, on && styles.chipOn]}>
                      <Text style={[styles.chipText, on && styles.chipTextOn]}>{g}</Text>
                    </Pressable>
                  );
                })}
              </ScrollView>

              <View style={styles.sectionRow}>
                <Text style={styles.sectionTitle}>Recently added</Text>
                <Text style={styles.sectionHint}>{visible.length} books</Text>
              </View>

              {/* Empty states */}
              {favs.length === 0 ? (
                <View style={styles.empty}>
                  <LinearGradient colors={["#F472B6", "#7C3AED"]} style={styles.emptyIconBig}>
                    <Ionicons name="heart-outline" size={36} color="#fff" />
                  </LinearGradient>
                  <Text style={styles.emptyTitle}>No favourites yet</Text>
                  <Text style={styles.emptyText}>Tap the heart on any book to save it here.</Text>
                  <Pressable onPress={() => router.back()} style={styles.emptyBtn}>
                    <Text style={styles.emptyBtnText}>Browse books</Text>
                  </Pressable>
                </View>
              ) : visible.length === 0 ? (
                <View style={styles.empty}>
                  <View style={styles.emptyIcon}>
                    <Ionicons name="search-outline" size={30} color={C.accent} />
                  </View>
                  <Text style={styles.emptyTitle}>No matches</Text>
                  <Text style={styles.emptyText}>Try a different search or genre.</Text>
                </View>
              ) : layout === "grid" ? (
                <View style={styles.grid}>
                  {visible.map((b) => (
                    <PressScale key={b.id} style={[styles.gCard, { width: gridW }]} onPress={() => setDetailId(b.id)}>
                      <View>
                        <Cover book={b} style={{ width: "100%", height: gridW * 1.25 }} iconSize={28} />
                        <View style={styles.gHeart}>
                          <HeartBtn onPress={() => removeFav(b)} size={34} />
                        </View>
                      </View>
                      <Text style={styles.gTitle} numberOfLines={1}>{b.title}</Text>
                      <Text style={styles.gAuthor} numberOfLines={1}>{b.author}</Text>
                      <View style={styles.gMeta}>
                        <View style={styles.gRating}>
                          <Ionicons name="star" size={13} color={C.warn} />
                          <Text style={styles.gRatingText}>{b.rating.toFixed(1)}</Text>
                        </View>
                        <View style={styles.gGenre}>
                          <Text style={styles.gGenreText}>{b.genre}</Text>
                        </View>
                      </View>
                    </PressScale>
                  ))}
                </View>
              ) : (
                <View style={{ gap: 12 }}>
                  {visible.map((b) => (
                    <PressScale key={b.id} style={styles.lCard} onPress={() => setDetailId(b.id)}>
                      <Cover book={b} style={styles.lCover} iconSize={20} />
                      <View style={{ flex: 1 }}>
                        <Text style={styles.lTitle} numberOfLines={1}>{b.title}</Text>
                        <Text style={styles.lAuthor} numberOfLines={1}>{b.author}</Text>
                        <View style={styles.lMeta}>
                          <View style={styles.gRating}>
                            <Ionicons name="star" size={13} color={C.warn} />
                            <Text style={styles.gRatingText}>{b.rating.toFixed(1)}</Text>
                          </View>
                          <View style={styles.gGenre}>
                            <Text style={styles.gGenreText}>{b.genre}</Text>
                          </View>
                        </View>
                      </View>
                      <HeartBtn onPress={() => removeFav(b)} size={40} />
                    </PressScale>
                  ))}
                </View>
              )}
            </View>
          </ScrollView>

          {/* Undo toast */}
          {removed && (
            <Animated.View pointerEvents="box-none" style={[styles.toastWrap, toastStyle]}>
              <View style={styles.toast}>
                <View style={styles.toastIcon}>
                  <Ionicons name="heart-dislike" size={16} color={C.danger} />
                </View>
                <Text style={styles.toastText} numberOfLines={1}>
                  Removed “{removed.book.title}”
                </Text>
                <Pressable onPress={undo} hitSlop={10}>
                  <Text style={styles.toastUndo}>Undo</Text>
                </Pressable>
              </View>
            </Animated.View>
          )}
        </Animated.View>
      </SafeAreaView>

      <FavDetail book={detailBook} onClose={() => setDetailId(null)} onRemove={removeFav} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg, overflow: "hidden" },
  orb: { position: "absolute", borderRadius: 999 },
  scroll: { padding: 22, paddingBottom: 110 },
  container: { width: "100%", maxWidth: 520, alignSelf: "center" },
  bleed: { marginHorizontal: -22, flexGrow: 0 },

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

  /* hero */
  hero: {
    flexDirection: "row",
    alignItems: "center",
    padding: 22,
    borderRadius: 30,
    marginBottom: 18,
    overflow: "hidden",
    shadowColor: "#F472B6",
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
    left: 70,
    bottom: -45,
    backgroundColor: "rgba(255,255,255,0.10)",
  },
  heroLabel: { color: "rgba(255,255,255,0.8)", fontSize: 11, fontWeight: "800", letterSpacing: 1.6 },
  heroNum: { color: "#fff", fontSize: 58, fontWeight: "800", letterSpacing: -2, marginVertical: 2 },
  heroMeta: { flexDirection: "row", gap: 8, marginTop: 4 },
  heroChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: "rgba(0,0,0,0.25)",
  },
  heroChipText: { color: "#fff", fontSize: 12, fontWeight: "700" },
  stack: { width: 110, height: 90 },
  stackItem: {
    position: "absolute",
    top: 8,
    width: 56,
    height: 78,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.45)",
    shadowColor: "#000",
    shadowOpacity: 0.35,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 5 },
    elevation: 6,
  },

  /* search */
  searchRow: { flexDirection: "row", gap: 12, alignItems: "center" },
  search: {
    flex: 1,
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
  layoutBtn: {
    width: 54,
    height: 54,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: "rgba(255,255,255,0.06)",
  },
  chipsRow: { flexDirection: "row", gap: 10, paddingHorizontal: 22, marginTop: 14, marginBottom: 22 },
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

  sectionRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 14 },
  sectionTitle: { fontSize: 20, fontWeight: "800", color: C.text, letterSpacing: -0.4 },
  sectionHint: { fontSize: 12.5, color: C.muted, fontWeight: "600" },

  /* cover */
  cover: {
    borderRadius: 18,
    padding: 12,
    justifyContent: "space-between",
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.3)",
    shadowColor: "#000",
    shadowOpacity: 0.4,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
  coverShine: {
    position: "absolute",
    top: -40,
    right: -30,
    width: 110,
    height: 110,
    borderRadius: 55,
    backgroundColor: "rgba(255,255,255,0.16)",
  },
  coverLine: { height: 3.5, borderRadius: 2, backgroundColor: "rgba(255,255,255,0.85)" },

  heart: {
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(244,114,182,0.55)",
    backgroundColor: "rgba(244,114,182,0.2)",
  },

  /* grid */
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 14 },
  gCard: {
    padding: 10,
    paddingBottom: 14,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: C.glass,
  },
  gHeart: { position: "absolute", top: 8, right: 8 },
  gTitle: { color: C.text, fontSize: 15.5, fontWeight: "800", letterSpacing: -0.2, marginTop: 12, paddingHorizontal: 4 },
  gAuthor: { color: C.muted, fontSize: 12.5, marginTop: 3, paddingHorizontal: 4 },
  gMeta: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 10, paddingHorizontal: 4 },
  gRating: { flexDirection: "row", alignItems: "center", gap: 4 },
  gRatingText: { color: C.text, fontSize: 13, fontWeight: "700" },
  gGenre: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "rgba(34,211,238,0.35)",
    backgroundColor: "rgba(34,211,238,0.10)",
  },
  gGenreText: { color: C.accent2, fontSize: 10.5, fontWeight: "800" },

  /* list */
  lCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    padding: 12,
    borderRadius: 26,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: C.glass,
  },
  lCover: { width: 62, height: 86, borderRadius: 16, padding: 10 },
  lTitle: { color: C.text, fontSize: 16.5, fontWeight: "800", letterSpacing: -0.3 },
  lAuthor: { color: C.muted, fontSize: 13, marginTop: 3 },
  lMeta: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 10 },
  lAdded: { color: "rgba(255,255,255,0.4)", fontSize: 12 },

  /* empty */
  empty: { alignItems: "center", paddingVertical: 44 },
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
  emptyIconBig: {
    width: 84,
    height: 84,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 18,
  },
  emptyTitle: { color: C.text, fontSize: 18, fontWeight: "800" },
  emptyText: { color: C.muted, fontSize: 14, marginTop: 6, textAlign: "center" },
  emptyBtn: {
    marginTop: 20,
    paddingHorizontal: 26,
    height: 48,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#fff",
  },
  emptyBtnText: { color: "#0B0B12", fontSize: 15, fontWeight: "800" },

  /* toast */
  toastWrap: { position: "absolute", left: 22, right: 22, bottom: 24, alignItems: "center" },
  toast: {
    width: "100%",
    maxWidth: 480,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
    height: 58,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.14)",
    backgroundColor: "#1A1926",
    shadowColor: "#000",
    shadowOpacity: 0.5,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
    elevation: 12,
  },
  toastIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(248,113,113,0.14)",
  },
  toastText: { flex: 1, color: C.text, fontSize: 14, fontWeight: "600" },
  toastUndo: { color: C.accent2, fontSize: 14.5, fontWeight: "800" },

  /* detail popup */
  backdrop: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "rgba(0,0,0,0.65)" },
  grabber: { alignSelf: "center", width: 44, height: 5, borderRadius: 3, backgroundColor: "rgba(255,255,255,0.2)" },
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
  dAuroraA: { position: "absolute", top: -120, left: -100, width: 360, height: 360, borderRadius: 999 },
  dAuroraB: { position: "absolute", top: 60, right: -140, width: 320, height: 320, borderRadius: 999 },
  dEdge: { position: "absolute", top: 0, left: 0, right: 0, height: 2.5 },
  dClose: { position: "absolute", top: 18, right: 18, zIndex: 5 },
  dBody: { padding: 22, paddingTop: 10, paddingBottom: 12 },
  dCoverWrap: { alignItems: "center", justifyContent: "center", height: 210, marginBottom: 6 },
  dGlow: { position: "absolute", width: 170, height: 170, borderRadius: 85 },
  dCover: { width: 116, height: 164, borderRadius: 20, padding: 14 },
  dGenre: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "rgba(244,114,182,0.4)",
    backgroundColor: "rgba(244,114,182,0.12)",
  },
  dGenreText: { color: C.pink, fontSize: 12.5, fontWeight: "800", letterSpacing: 0.4 },
  dTitle: {
    color: C.text,
    fontSize: 30,
    lineHeight: 34,
    fontWeight: "800",
    letterSpacing: -1,
    textAlign: "center",
    marginTop: 14,
  },
  dAuthor: { color: C.muted, fontSize: 15, marginTop: 6 },
  dTiles: { flexDirection: "row", gap: 10, marginTop: 22 },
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
  dTileValue: { color: C.text, fontSize: 16, fontWeight: "800", letterSpacing: -0.3 },
  dTileLabel: { color: C.muted, fontSize: 11.5, fontWeight: "600" },
  dDescCard: {
    marginTop: 14,
    padding: 18,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: "rgba(255,255,255,0.04)",
  },
  dLabelRow: { flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 12 },
  dLabelBar: { width: 4, height: 16, borderRadius: 2 },
  dLabel: { color: C.muted, fontSize: 12, fontWeight: "800", letterSpacing: 1.8 },
  dDesc: { color: "rgba(255,255,255,0.86)", fontSize: 16, lineHeight: 26 },
  dActions: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 22, paddingTop: 12, paddingBottom: 30 },
  dRemove: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(248,113,113,0.35)",
    backgroundColor: "rgba(248,113,113,0.10)",
  },
  dMainWrap: {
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
  dMain: { flex: 1, borderRadius: 28, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
  dMainText: { color: "#fff", fontSize: 16.5, fontWeight: "800" },
});