
import React, {
  createContext,
  useContext,
  useEffect,
  useState,
} from "react";

import {
  onAuthStateChanged,
  User,
  GoogleAuthProvider,
  signInWithCredential,
} from "firebase/auth";

import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
} from "firebase/firestore";

import { auth, db } from "@/config/firebaseConfig";

import {
  GoogleSignin,
  isSuccessResponse,
} from "@react-native-google-signin/google-signin";

type AuthContextType = {
  user: User | null;
  role: string | null;
  loading: boolean;
  signInWithGoogle: () => Promise<string>;
};

const AuthContext = createContext<AuthContextType>({
  user: null,
  role: null,
  loading: true,
  signInWithGoogle: async () => "",
});

export const AuthProvider = ({ children }: any) => {
  const [user, setUser] = useState<User | null>(null);
  const [role, setRole] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  // Google Sign In
  const signInWithGoogle = async (): Promise<string> => {
    try {

      await GoogleSignin.hasPlayServices();


      const response = await GoogleSignin.signIn();

      if (!isSuccessResponse(response)) {
        throw new Error("Google Sign-In was cancelled");
      }

      const idToken = response.data.idToken;

      if (!idToken) {
        throw new Error("Google ID Token not found");
      }


      const googleCredential = GoogleAuthProvider.credential(idToken);

      const result = await signInWithCredential(
        auth,
        googleCredential
      );

      const googleUser = result.user;
      const userRef = doc(db, "users", googleUser.uid);
      const userSnap = await getDoc(userRef);

      let userRole: string;

      if (!userSnap.exists()) {
        await setDoc(userRef, {
          uid: googleUser.uid,
          name: googleUser.displayName || "",
          email: googleUser.email || "",
          photoURL: googleUser.photoURL || null,
          provider: "google",
          role: "customer",
          createdAt: serverTimestamp(),
          lastLoginAt: serverTimestamp(),
        });

        userRole = "customer";
      } else {

        userRole = userSnap.data().role || "customer";

        await setDoc(
          userRef,
          {
            lastLoginAt: serverTimestamp(),
            ...(userSnap.data().role
              ? {}
              : { role: "customer" }),
          },
          { merge: true }
        );
      }

      setUser(googleUser);
      setRole(userRole);


      return userRole;

    } catch (error) {
      console.log("Google Sign-In Error:", error);
      throw error;
    }
  };

 
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(
      auth,
      async (currentUser) => {
        try {
          setUser(currentUser);

          if (currentUser) {
            const userDoc = await getDoc(
              doc(db, "users", currentUser.uid)
            );

            setRole(
              userDoc.exists()
                ? userDoc.data().role
                : null
            );
          } else {
            setRole(null);
          }
        } catch (error) {
          console.log("Auth error:", error);
          setRole(null);
        } finally {
          setLoading(false);
        }
      }
    );

    return unsubscribe;
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        role,
        loading,
        signInWithGoogle,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
