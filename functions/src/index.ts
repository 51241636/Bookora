
import { setGlobalOptions } from "firebase-functions";
import { onCall, HttpsError } from "firebase-functions/v2/https";
import { initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";

setGlobalOptions({ maxInstances: 10 });

// Initialize Firebase Admin SDK
initializeApp();

const auth = getAuth();
const db = getFirestore();

// Update another user's details
export const updateUserDetails = onCall(async (request) => {
  try {
    // Check whether user is logged in
    if (!request.auth) {
      throw new HttpsError(
        "unauthenticated",
        "Please login first."
      );
    }

    // Check whether logged-in user is an admin
    const adminDoc = await db
      .collection("users")
      .doc(request.auth.uid)
      .get();

    if (!adminDoc.exists || adminDoc.data()?.role !== "admin") {
      throw new HttpsError(
        "permission-denied",
        "Only admins can update users."
      );
    }

    const { uid, name, email, password } = request.data;

    if (!uid) {
      throw new HttpsError(
        "invalid-argument",
        "User ID is required."
      );
    }

    // Prepare Authentication update data
    const authData: {
      displayName?: string;
      email?: string;
      password?: string;
    } = {};

    if (name !== undefined) authData.displayName = name.trim();
    if (email !== undefined) authData.email = email.trim();
    if (password) authData.password = password;

    // Update Firebase Authentication
    await auth.updateUser(uid, authData);

    return {
      success: true,
      message: "User Authentication updated successfully."
    };

  } catch (error) {
    if (error instanceof HttpsError) {
      throw error;
    }

    console.error("User update error:", error);

    throw new HttpsError(
      "internal",
      "Unable to update user Authentication."
    );
  }
});
