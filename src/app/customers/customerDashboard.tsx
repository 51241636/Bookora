
import React from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ScrollView,
  Alert,
} from "react-native";
import { router } from "expo-router";
import { signOut } from "firebase/auth";
import { auth } from "@/config/firebaseConfig";
import AsyncStorage from "@react-native-async-storage/async-storage";

export default function CustomerDashboard() {
  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Bookora</Text>
        <Text style={styles.welcome}>Welcome, Customer! 👋</Text>
        <Text style={styles.subtitle}>
          Discover your next favourite book.
        </Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>📚 Explore Books</Text>
        <Text style={styles.description}>
          Browse books and discover new stories.
        </Text>
        <Pressable
          style={styles.button}
        //   onPress={() => router.push("/customer/books")}
        >
          <Text style={styles.buttonText}>Browse Books</Text>
        </Pressable>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>⭐ My Reviews</Text>
        <Text style={styles.description}>
          View and manage your book reviews.
        </Text>
        <Pressable
          style={styles.button}
        //   onPress={() => router.push("/customer/myReviews")}
        >
          <Text style={styles.buttonText}>My Reviews</Text>
        </Pressable>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>❤️ My Favorites</Text>
        <Text style={styles.description}>
          Find your favourite saved books.
        </Text>
        <Pressable
          style={styles.button}
        //   onPress={() => router.push("/customer/favorites")}
        >
          <Text style={styles.buttonText}>View Favorites</Text>
        </Pressable>
      </View>

      <Pressable
        style={styles.logoutButton}
         onPress={handleLogout}
      >
        <Text style={styles.logoutText}>Logout</Text>
      </Pressable>
    </ScrollView>
  );
}

const handleLogout=async()=>{
     try {
    await signOut(auth);

    await AsyncStorage.removeItem("loginTime");

    router.replace("/");
  } catch (error) {
    console.log("Logout Error:", error);
    Alert.alert("Error", "Logout failed. Please try again.");
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F5F3FF",
    padding: 20,
  },
  header: {
    marginTop: 45,
    marginBottom: 25,
  },
  title: {
    fontSize: 30,
    fontWeight: "bold",
    color: "#6C3CE9",
  },
  welcome: {
    fontSize: 23,
    fontWeight: "bold",
    marginTop: 20,
    color: "#222",
  },
  subtitle: {
    fontSize: 15,
    color: "#777",
    marginTop: 8,
  },
  card: {
    backgroundColor: "#FFFFFF",
    padding: 20,
    borderRadius: 15,
    marginBottom: 18,
    elevation: 3,
  },
  cardTitle: {
    fontSize: 19,
    fontWeight: "bold",
    color: "#333",
  },
  description: {
    color: "#777",
    marginTop: 10,
    marginBottom: 15,
  },
  button: {
    backgroundColor: "#6C3CE9",
    padding: 13,
    borderRadius: 10,
    alignItems: "center",
  },
  buttonText: {
    color: "#FFFFFF",
    fontWeight: "bold",
  },
  logoutButton: {
    backgroundColor: "#E74C3C",
    padding: 15,
    borderRadius: 10,
    alignItems: "center",
    marginTop: 5,
    marginBottom: 30,
  },
  logoutText: {
    color: "#FFFFFF",
    fontWeight: "bold",
  },
});
