
import React from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Alert,
} from "react-native";
import { router } from "expo-router";
import { signOut } from "firebase/auth";
import { auth } from "@/config/firebaseConfig";

export default function AdminDashboard() {

  const handleLogout = async () => {
    try {
      await signOut(auth);
      router.replace("/");
    } catch (error) {
      Alert.alert("Error", "Logout failed");
    }
  };

  const menuItems = [
    { title: "Manage Books", icon: "📚", route: "/admin/manageBook" },
    { title: "Manage Users", icon: "👥", route: "/admin/users" },
    { title: "Manage Reviews", icon: "⭐", route: "/admin/reviews" },
  ];

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Bookora Admin</Text>
        <Text style={styles.subtitle}>Dashboard Overview</Text>
      </View>

      <View style={styles.welcome}>
        <Text style={styles.welcomeText}>Welcome, Admin 👋</Text>
        <Text style={styles.description}>
          Manage your Bookora application
        </Text>
      </View>

      <View style={styles.statsContainer}>
        <View style={styles.statCard}>
          <Text style={styles.statIcon}>📚</Text>
          <Text style={styles.statNumber}>120</Text>
          <Text style={styles.statLabel}>Total Books</Text>
        </View>

        <View style={styles.statCard}>
          <Text style={styles.statIcon}>👥</Text>
          <Text style={styles.statNumber}>85</Text>
          <Text style={styles.statLabel}>Total Users</Text>
        </View>

        <View style={styles.statCard}>
          <Text style={styles.statIcon}>⭐</Text>
          <Text style={styles.statNumber}>240</Text>
          <Text style={styles.statLabel}>Reviews</Text>
        </View>
      </View>

      <Text style={styles.sectionTitle}>Management</Text>

      {menuItems.map((item, index) => (
        <Pressable
          key={index}
          style={styles.menuItem}
          onPress={() => router.push(item.route as any)}
        >
          <Text style={styles.menuIcon}>{item.icon}</Text>
          <Text style={styles.menuText}>{item.title}</Text>
          <Text style={styles.arrow}>›</Text>
        </Pressable>
      ))}

      <Pressable style={styles.logoutButton} onPress={handleLogout}>
        <Text style={styles.logoutText}>Logout</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F5F6FA",
    padding: 20,
  },
  header: {
    marginTop: 35,
    marginBottom: 25,
  },
  title: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#25234A",
  },
  subtitle: {
    fontSize: 14,
    color: "#777",
    marginTop: 5,
  },
  welcome: {
    backgroundColor: "#5146E5",
    padding: 22,
    borderRadius: 15,
    marginBottom: 25,
  },
  welcomeText: {
    fontSize: 21,
    fontWeight: "bold",
    color: "#fff",
  },
  description: {
    color: "#E5E4FF",
    marginTop: 8,
  },
  statsContainer: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 30,
  },
  statCard: {
    flex: 1,
    backgroundColor: "#fff",
    paddingVertical: 18,
    borderRadius: 12,
    alignItems: "center",
    elevation: 2,
  },
  statIcon: {
    fontSize: 25,
  },
  statNumber: {
    fontSize: 22,
    fontWeight: "bold",
    color: "#25234A",
    marginTop: 8,
  },
  statLabel: {
    fontSize: 11,
    color: "#777",
    marginTop: 5,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#25234A",
    marginBottom: 15,
  },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    padding: 18,
    borderRadius: 12,
    marginBottom: 12,
  },
  menuIcon: {
    fontSize: 23,
    marginRight: 15,
  },
  menuText: {
    flex: 1,
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
  },
  arrow: {
    fontSize: 25,
    color: "#888",
  },
  logoutButton: {
    backgroundColor: "#E5484D",
    padding: 16,
    borderRadius: 12,
    alignItems: "center",
    marginTop: 15,
    marginBottom: 35,
  },
  logoutText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "bold",
  },
});
