import { AuthProvider } from "@/context/AuthContext";
import { Stack } from "expo-router";
import { GoogleSignin } from "@react-native-google-signin/google-signin";
import { StatusBar } from "expo-status-bar";


GoogleSignin.configure({
  webClientId: "353619496797-6f374oc5otd48eedn8gncgsec30eankc.apps.googleusercontent.com",
});
export default function RootLayout() {
  return (
   <AuthProvider>
       <>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: "#07070B" },
          animation: "fade",
        }}
      />
    </>

   </AuthProvider>
  );
}