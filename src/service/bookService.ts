import { db } from "@/config/firebaseConfig";
import { Book, CreateBook } from "@/DTO/bookDTO";
import { addDoc, collection, getDocs } from "firebase/firestore";

export const saveNewBook = async (bookData: CreateBook | undefined) => {
  try {
    const savedBookDt = await addDoc(collection(db, "books"), bookData);
    return savedBookDt.id;
  } catch (error) {
    throw error;
  }
};

export const getAllBooks = async () => {
  try {
    const savedBookList = await getDocs(collection(db, "books"));
    const bookList = savedBookList.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    })as Book);
    return bookList;
  } catch (error) {}
};
