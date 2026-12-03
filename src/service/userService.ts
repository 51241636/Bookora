import { auth, db } from "@/config/firebaseConfig";
import { CreateUser, User } from "@/DTO/userDTO";
import { createUserWithEmailAndPassword, updateProfile } from "firebase/auth";
import { collection, doc, getDocs, setDoc, updateDoc } from "firebase/firestore";


export const registerUser=async(name:string,email:string, password:string,role:string)=>{
    try{
       const authUser= await createUserWithEmailAndPassword(auth,email,password);
       await updateProfile(authUser.user,{displayName:name.trim()})
       await setDoc(doc(db,"users",authUser.user.uid),{
        uid: authUser.user.uid,
        name: name.trim(),
        email: email,
        role: role.trim(),
        userStatus:"active",
        createdAt: new Date()
       })

        return authUser.user;
    }catch(error){
        throw error;
    }
}

export const getAllUsers = async () => {
  try {
    const savedUserList = await getDocs(collection(db, "users"));
    const userList = savedUserList.docs.filter((doc)=> doc.data().role === "author" || doc.data().role === "customer").
    map((doc) => ({
      id: doc.id,
      ...doc.data(),
    })as User);
    return userList;
  } catch (error) {
    throw error;
  }
};


export const updateUser=async(id:string,userData:Partial<CreateUser>)=>{
    try{
        const updatedBookDt=await updateDoc(doc(db,"users",id),userData)
    }catch(error){
        throw error;
    }
}