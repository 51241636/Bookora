import { auth, db } from "@/config/firebaseConfig";
import { Book } from "@/DTO/bookDTO";
import {
    collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  setDoc,
  where,
} from "firebase/firestore";

export const toggleFavourite = async (
  userId: string,
  book: Book
) => {
  const favoriteId = `${userId}_${book.id}`;

  const favoriteRef = doc(db, "favorites", favoriteId);

  const favoriteSnapshot = await getDoc(favoriteRef);

  if (favoriteSnapshot.exists()) {
    await deleteDoc(favoriteRef);
  } else {
    await setDoc(favoriteRef, {
      userId: userId,
      book: book,
    });
  }
};

export const getFavouriteBooks=async()=>{
    try{
       const userId= auth.currentUser?.uid;
       if(!userId) return;
             const q = query(
    collection(db, "favorites"),
    where("userId", "==", userId) );

     const snapshot = await getDocs(q);

     const favouriteBooks: Book[] = snapshot.docs.map((doc) => {
  return doc.data().book as Book;
});
 return favouriteBooks;


    }catch(error){
        throw error;
    }
}