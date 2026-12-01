
import "dotenv/config";

import { initializeApp, cert } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import type { ServiceAccount } from "firebase-admin";

import serviceAccount from "./serviceAccountKey.json";

// 1. Connect Admin SDK to Bookora Firebase project
initializeApp({
  credential: cert(serviceAccount as ServiceAccount),
});

// 2. Get Firebase services
const auth = getAuth();
const db = getFirestore();

async function createAdmin() {
  const email = "admin@bookora.com";
  const password = process.env.ADMIN_PASSWORD;

  if (!password) {
    throw new Error("ADMIN_PASSWORD is missing in .env");
  }

  try {
    let user;

    // 3. Check whether admin account already exists
    try {
      user = await auth.getUserByEmail(email);
      console.log("Admin account already exists");
    } catch (error) {
      if (
        (error as { code?: string }).code !== "auth/user-not-found"
      ) {
        throw error;
      }

      // 4. Create admin account
      user = await auth.createUser({
        email,
        password,
        displayName: "Bookora Admin",
      });

      console.log("Admin account created");
    }

    // 5. Assign admin role
    await auth.setCustomUserClaims(user.uid, {
      role: "admin",
    });

    // 6. Save admin profile in Firestore
    await db.collection("users").doc(user.uid).set(
      {
        uid: user.uid,
        fullname: "Bookora Admin",
        email,
        role: "admin",
      },
      { merge: true }
    );

    console.log("Bookora Admin setup completed!");
  } catch (error) {
    console.error("Admin setup failed:", error);
  }
}

createAdmin();
