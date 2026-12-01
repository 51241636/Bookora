import { auth, db } from "@/config/firebaseConfig";
import { createUserWithEmailAndPassword, updateProfile } from "firebase/auth";
import { doc, setDoc } from "firebase/firestore";


export const registerUser=async(name:string,email:string, password:string,role:string)=>{
    try{
       const authUser= await createUserWithEmailAndPassword(auth,email,password);
       await updateProfile(authUser.user,{displayName:name.trim()})
       await setDoc(doc(db,"users",authUser.user.uid),{
        uid: authUser.user.uid,
        name: name.trim(),
        email: email,
        role: role.trim(),
        createdAt: new Date()
       })

        return authUser.user;
    }catch(error){
        throw error;
    }
}