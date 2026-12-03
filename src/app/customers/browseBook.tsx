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
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { getAllBooks } from "@/service/bookService";
import { Book } from "@/DTO/bookDTO";

/* ---------- Sample data (UI only, no backend) ---------- */




const GENRES = ["All", "Fantasy", "Sci-Fi", "Romance", "Mystery", "Self-Growth"];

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
    <Pressable onPressIn={() => to(0.96)} onPressOut={() => to(1)} onPress={onPress}>
      <Animated.View style={[style, { transform: [{ scale }] }]}>{children}</Animated.View>
    </Pressable>
  );
}

/* ---------- Book cover ---------- */
function Cover({ book, style, iconSize = 24 }: { book: Book; style?: any; iconSize?: number }) {
  return (
    <LinearGradient
      colors={book.colors}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[styles.cover, style]}
    >
      <View style={styles.coverShine} />
      <Ionicons name="book" size={iconSize} color="rgba(255,255,255,0.95)" />
      <View style={{ gap: 4 }}>
        <View style={[styles.coverLine, { width: "55%" }]} />
        <View style={[styles.coverLine, { width: "35%", opacity: 0.5 }]} />
      </View>
    </LinearGradient>
  );
}

/* ---------- Heart (favorite) button ---------- */
function Heart({ on, onPress, size = 36 }: { on: boolean; onPress: () => void; size?: number }) {
  const scale = useRef(new Animated.Value(1)).current;
  const tap = () => {
    Animated.sequence([
      Animated.spring(scale, { toValue: 1.3, useNativeDriver: true, speed: 50, bounciness: 14 }),
      Animated.spring(scale, { toValue: 1, useNativeDriver: true, speed: 30 }),
    ]).start();
    onPress();
  };
  return (
    <Pressable
      onPress={tap}
      hitSlop={8}
      style={[
        styles.heart,
        { width: size, height: size, borderRadius: size / 2 },
        on && { backgroundColor: "rgba(244,114,182,0.2)", borderColor: "rgba(244,114,182,0.55)" },
      ]}
    >
      <Animated.View style={{ transform: [{ scale }] }}>
        <Ionicons name={on ? "heart" : "heart-outline"} size={size * 0.5} color={on ? C.pink : "#fff"} />
      </Animated.View>
    </Pressable>
  );
}

/* ---------- Book detail popup ---------- */
function BookDetail({
  book,
  fav,
  onClose,
  onToggleFav,
}: {
  book: Book | null;
  fav: boolean;
  onClose: () => void;
  onToggleFav: (id: string) => void;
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
                  <Ionicons name="sparkles" size={13} color={C.accent2} />
                  <Text style={styles.dGenreText}>{book.genre}</Text>
                </View>
                <Text style={styles.dTitle}>{book.title}</Text>
                <Text style={styles.dAuthor}>by {book.author}</Text>
              </Animated.View>

              <Animated.View style={[styles.dTiles, rise]}>
                {[
                  { icon: "star", label: "Rating", value: book.rating.toFixed(1), color: C.warn },
                  { icon: "document-text-outline", label: "Pages", color: C.accent2 },
                  { icon: "eye-outline", label: "Readers", color: C.pink },
                ].map((t) => (
                  <View key={t.label} style={styles.dTile}>
                    <Ionicons name={t.icon as any} size={17} color={t.color} />
                    <Text style={styles.dTileValue}>{t.value}</Text>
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
              <Heart on={fav} onPress={() => onToggleFav(book.id)} size={56} />
              <Pressable
                onPress={onClose}
                style={({ pressed }) => [styles.dMainWrap, pressed && { opacity: 0.9, transform: [{ scale: 0.97 }] }]}
              >
                <LinearGradient
                  colors={book.colors}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.dMain}
                >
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

export default function BrowseBooks() {
  const router = useRouter();
  const { width } = useWindowDimensions();

  const contentW = Math.min(width, 520) - 44;
  const gridW = (contentW - 14) / 2;
  const featW = contentW * 0.82;

  const [query, setQuery] = useState("");
  const [genre, setGenre] = useState("All");
  const [favs, setFavs] = useState<string[]>([]);
  const [books, setBooks] = useState<Book[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [detailId, setDetailId] = useState<string | null>(null);

  const detailBook = books.find((b) => b.id === detailId) ?? null;

  const enter = useRef(new Animated.Value(0)).current;

  // Screen animation
  useEffect(() => {
    Animated.timing(enter, {
      toValue: 1,
      duration: 900,
      easing: Easing.out(Easing.exp),
      useNativeDriver: true,
    }).start();
  }, []);

  // Load books from Firestore
  useEffect(() => {
    let mounted = true;

    const loadBooks = async () => {
      try {
        setLoading(true);
        setError(null);

        const savedBookList = await getAllBooks();

        if (mounted) {
          setBooks(savedBookList ?? []);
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
    transform: [
      {
        translateY: enter.interpolate({
          inputRange: [0, 1],
          outputRange: [30, 0],
        }),
      },
    ],
  };

  const toggleFav = (id: string) => {
    setFavs((prev) =>
      prev.includes(id)
        ? prev.filter((x) => x !== id)
        : [...prev, id]
    );
  };

  // Customer should see published books only
  const publishedBooks = useMemo(
    () => books.filter((book) => book.status === "published"),
    [books]
  );

  // IMPORTANT: Recalculate when books change
  const featured = useMemo(
    () =>
      [...publishedBooks]
        .sort((a, b) => b.rating - a.rating)
        .slice(0, 4),
    [publishedBooks]
  );

  // Search and genre filtering
  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();

    return publishedBooks.filter(
      (book) =>
        (genre === "All" || book.genre === genre) &&
        (!q ||
          book.title.toLowerCase().includes(q) ||
          book.author.toLowerCase().includes(q))
    );
  }, [publishedBooks, query, genre]);

  const showFeatured = genre === "All" && !query.trim();

  // Loading screen
  if (loading) {
    return (
      <View style={styles.loadingScreen}>
        <LinearGradient
          colors={["#21143D", "#07070B", "#101C30"]}
          style={StyleSheet.absoluteFill}
        />

        <View style={styles.loaderGlow} />

        <View style={styles.loaderIcon}>
          <LinearGradient
            colors={["#A78BFA", "#22D3EE"]}
            style={styles.loaderIconGradient}
          >
            <Ionicons name="book" size={36} color="#fff" />
          </LinearGradient>
        </View>

        <Text style={styles.loaderTitle}>Opening your library</Text>

        <Text style={styles.loaderSubtitle}>
          Finding amazing stories for you...
        </Text>

        <ActivityIndicator
          size="large"
          color={C.accent2}
          style={{ marginTop: 28 }}
        />

        <Text style={styles.loaderFooter}>
          PLEASE WAIT A MOMENT
        </Text>
      </View>
    );
  }

  // Error screen
  if (error) {
    return (
      <View style={styles.loadingScreen}>
        <View style={styles.emptyIcon}>
          <Ionicons
            name="cloud-offline-outline"
            size={34}
            color={C.danger}
          />
        </View>

        <Text style={styles.loaderTitle}>Something went wrong</Text>

        <Text style={styles.loaderSubtitle}>{error}</Text>

        <Pressable
          style={styles.retryButton}
          onPress={() => {
            setLoading(true);
            setError(null);

            getAllBooks()
              .then((data) => setBooks(data ?? []))
              .catch((err) => {
                console.log(err);
                setError("Unable to load books. Please try again.");
              })
              .finally(() => setLoading(false));
          }}
        >
          <Ionicons name="refresh" size={18} color="#fff" />
          <Text style={styles.retryText}>Try Again</Text>
        </Pressable>
      </View>
    );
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
                  <Ionicons name="heart" size={14} color={C.pink} />
                  <Text style={styles.pillText}>
                    {favs.length} saved
                  </Text>
                </View>
              </View>

              <Text style={styles.title}>
                Discover{"\n"}your next read
              </Text>

              <Text style={styles.subtitle}>
                Browse stories picked for you.
              </Text>

              {/* Search */}
              <View style={styles.search}>
                <Ionicons
                  name="search-outline"
                  size={20}
                  color={C.muted}
                />

                <TextInput
                  value={query}
                  onChangeText={setQuery}
                  placeholder="Search title or author"
                  placeholderTextColor="rgba(255,255,255,0.35)"
                  style={styles.searchInput}
                  selectionColor={C.accent}
                  autoCorrect={false}
                />

                {query.length > 0 && (
                  <Pressable onPress={() => setQuery("")} hitSlop={10}>
                    <Ionicons
                      name="close-circle"
                      size={18}
                      color={C.muted}
                    />
                  </Pressable>
                )}
              </View>

              {/* Genre chips */}
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={styles.bleed}
                contentContainerStyle={styles.chipsRow}
              >
                {GENRES.map((g) => {
                  const on = genre === g;

                  return (
                    <Pressable
                      key={g}
                      onPress={() => setGenre(g)}
                      style={[styles.chip, on && styles.chipOn]}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          on && styles.chipTextOn,
                        ]}
                      >
                        {g}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>

              {/* Featured books */}
              {showFeatured && featured.length > 0 && (
                <>
                  <View style={styles.sectionRow}>
                    <Text style={styles.sectionTitle}>Top rated</Text>

                    <View style={styles.sectionTag}>
                      <Ionicons
                        name="flame"
                        size={13}
                        color={C.warn}
                      />
                      <Text style={styles.sectionTagText}>
                        Trending
                      </Text>
                    </View>
                  </View>

                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    style={styles.bleed}
                    contentContainerStyle={{
                      paddingHorizontal: 22,
                      gap: 14,
                    }}
                    snapToInterval={featW + 14}
                    decelerationRate="fast"
                  >
                    {featured.map((b, i) => (
                      <PressScale
                        key={b.id}
                        onPress={() => setDetailId(b.id)}
                      >
                        <LinearGradient
                          colors={b.colors}
                          start={{ x: 0, y: 0 }}
                          end={{ x: 1, y: 1 }}
                          style={[styles.feat, { width: featW }]}
                        >
                          <View style={styles.featCircleBig} />
                          <View style={styles.featCircleSmall} />

                          <View style={styles.featTop}>
                            <View style={styles.featRank}>
                              <Text style={styles.featRankText}>
                                #{i + 1}
                              </Text>
                            </View>

                            <Heart
                              on={favs.includes(b.id)}
                              onPress={() => toggleFav(b.id)}
                            />
                          </View>

                          <View style={styles.featIconWrap}>
                            <Ionicons
                              name="book"
                              size={30}
                              color="#fff"
                            />
                          </View>

                          <View style={{ marginTop: "auto" }}>
                            <Text style={styles.featGenre}>
                              {b.genre.toUpperCase()}
                            </Text>

                            <Text
                              style={styles.featTitle}
                              numberOfLines={2}
                            >
                              {b.title}
                            </Text>

                            <View style={styles.featBottom}>
                              <Text
                                style={styles.featAuthor}
                                numberOfLines={1}
                              >
                                {b.author}
                              </Text>

                              <View style={styles.featRating}>
                                <Ionicons
                                  name="star"
                                  size={13}
                                  color={C.warn}
                                />
                                <Text style={styles.featRatingText}>
                                  {b.rating.toFixed(1)}
                                </Text>
                              </View>
                            </View>
                          </View>
                        </LinearGradient>
                      </PressScale>
                    ))}
                  </ScrollView>
                </>
              )}

              {/* All books */}
              <View style={styles.sectionRow}>
                <Text style={styles.sectionTitle}>
                  {genre === "All" ? "All books" : genre}
                </Text>

                <Text style={styles.sectionHint}>
                  {visible.length} found
                </Text>
              </View>

              {visible.length === 0 ? (
                <View style={styles.empty}>
                  <View style={styles.emptyIcon}>
                    <Ionicons
                      name="book-outline"
                      size={30}
                      color={C.accent}
                    />
                  </View>

                  <Text style={styles.emptyTitle}>
                    No books found
                  </Text>

                  <Text style={styles.emptyText}>
                    {publishedBooks.length === 0
                      ? "No published books are available yet."
                      : "Try a different search or genre."}
                  </Text>
                </View>
              ) : (
                <View style={styles.grid}>
                  {visible.map((b) => (
                    <PressScale
                      key={b.id}
                      style={[
                        styles.gCard,
                        { width: gridW },
                      ]}
                      onPress={() => setDetailId(b.id)}
                    >
                      <View>
                        <Cover
                          book={b}
                          style={{
                            width: "100%",
                            height: gridW * 1.25,
                          }}
                          iconSize={28}
                        />

                        <View style={styles.gHeart}>
                          <Heart
                            on={favs.includes(b.id)}
                            onPress={() => toggleFav(b.id)}
                            size={34}
                          />
                        </View>
                      </View>

                      <Text style={styles.gTitle} numberOfLines={1}>
                        {b.title}
                      </Text>

                      <Text style={styles.gAuthor} numberOfLines={1}>
                        {b.author}
                      </Text>

                      <View style={styles.gMeta}>
                        <View style={styles.gRating}>
                          <Ionicons
                            name="star"
                            size={13}
                            color={C.warn}
                          />

                          <Text style={styles.gRatingText}>
                            {b.rating.toFixed(1)}
                          </Text>
                        </View>

                        <View style={styles.gGenre}>
                          <Text style={styles.gGenreText}>
                            {b.genre}
                          </Text>
                        </View>
                      </View>
                    </PressScale>
                  ))}
                </View>
              )}
            </View>
          </ScrollView>
        </Animated.View>
      </SafeAreaView>

      <BookDetail
        book={detailBook}
        fav={!!detailBook && favs.includes(detailBook.id)}
        onClose={() => setDetailId(null)}
        onToggleFav={toggleFav}
      />
    </View>
  );
}


const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg, overflow: "hidden" },
  orb: { position: "absolute", borderRadius: 999 },
  scroll: { padding: 22, paddingBottom: 50 },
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
  chipsRow: { flexDirection: "row", gap: 10, paddingHorizontal: 22, marginTop: 14, marginBottom: 24 },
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
  sectionTag: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "rgba(251,191,36,0.35)",
    backgroundColor: "rgba(251,191,36,0.10)",
  },
  sectionTagText: { color: C.warn, fontSize: 12, fontWeight: "800" },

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
    borderColor: "rgba(255,255,255,0.25)",
    backgroundColor: "rgba(0,0,0,0.28)",
  },
  loadingScreen: {
  flex: 1,
  backgroundColor: C.bg,
  justifyContent: "center",
  alignItems: "center",
  padding: 25,
  overflow: "hidden",
},

loaderGlow: {
  position: "absolute",
  width: 230,
  height: 230,
  borderRadius: 115,
  backgroundColor: "rgba(167,139,250,0.12)",
},

loaderIcon: {
  width: 90,
  height: 90,
  borderRadius: 28,
  overflow: "hidden",
  marginBottom: 28,
  shadowColor: C.accent,
  shadowOpacity: 0.6,
  shadowRadius: 25,
  elevation: 12,
},

loaderIconGradient: {
  flex: 1,
  justifyContent: "center",
  alignItems: "center",
},

loaderTitle: {
  color: C.text,
  fontSize: 23,
  fontWeight: "800",
  textAlign: "center",
},

loaderSubtitle: {
  color: C.muted,
  fontSize: 14,
  marginTop: 10,
  textAlign: "center",
  lineHeight: 22,
},

loaderFooter: {
  color: C.accent2,
  fontSize: 10,
  fontWeight: "800",
  letterSpacing: 2,
  marginTop: 22,
},

retryButton: {
  flexDirection: "row",
  alignItems: "center",
  gap: 8,
  backgroundColor: C.accent,
  paddingHorizontal: 22,
  paddingVertical: 13,
  borderRadius: 25,
  marginTop: 25,
},

retryText: {
  color: "#fff",
  fontSize: 14,
  fontWeight: "800",
},

  /* featured */
  feat: {
    height: 250,
    borderRadius: 30,
    padding: 18,
    overflow: "hidden",
    marginBottom: 28,
    shadowColor: "#000",
    shadowOpacity: 0.4,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 12 },
    elevation: 10,
  },
  featCircleBig: {
    position: "absolute",
    width: 200,
    height: 200,
    borderRadius: 100,
    right: -60,
    top: -50,
    backgroundColor: "rgba(255,255,255,0.14)",
  },
  featCircleSmall: {
    position: "absolute",
    width: 100,
    height: 100,
    borderRadius: 50,
    right: 60,
    bottom: -40,
    backgroundColor: "rgba(255,255,255,0.10)",
  },
  featTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  featRank: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: "rgba(0,0,0,0.28)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.25)",
  },
  featRankText: { color: "#fff", fontSize: 12.5, fontWeight: "800" },
  featIconWrap: {
    position: "absolute",
    right: 22,
    top: 78,
    width: 74,
    height: 74,
    borderRadius: 26,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.2)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.35)",
    transform: [{ rotate: "8deg" }],
  },
  featGenre: { color: "rgba(255,255,255,0.8)", fontSize: 11.5, fontWeight: "800", letterSpacing: 1.6 },
  featTitle: { color: "#fff", fontSize: 25, lineHeight: 29, fontWeight: "800", letterSpacing: -0.6, marginTop: 6 },
  featBottom: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 10 },
  featAuthor: { flex: 1, color: "rgba(255,255,255,0.85)", fontSize: 14, fontWeight: "600" },
  featRating: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: "rgba(0,0,0,0.28)",
  },
  featRatingText: { color: "#fff", fontSize: 13, fontWeight: "800" },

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

  /* detail popup */
  backdrop: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "rgba(0,0,0,0.65)" },
  grabber: {
    alignSelf: "center",
    width: 44,
    height: 5,
    borderRadius: 3,
    backgroundColor: "rgba(255,255,255,0.2)",
  },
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
    borderColor: "rgba(34,211,238,0.35)",
    backgroundColor: "rgba(34,211,238,0.10)",
  },
  dGenreText: { color: C.accent2, fontSize: 12.5, fontWeight: "800", letterSpacing: 0.4 },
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
    borderRadius: 20,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: "rgba(255,255,255,0.06)",
    gap: 4,
  },
  dTileValue: { color: C.text, fontSize: 18, fontWeight: "800", letterSpacing: -0.4 },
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