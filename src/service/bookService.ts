import { db } from "@/config/firebaseConfig";
import { Book, CreateBook } from "@/DTO/bookDTO";
import { addDoc, collection, doc, getDocs, updateDoc } from "firebase/firestore";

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
    const bookList = await savedBookList.docs.filter((doc)=> doc.data().status === "published" || doc.data().status === "draft" ).
    map((doc) => ({
      id: doc.id,
      ...doc.data(),
    })as Book);
    return bookList;
  } catch (error) {}
};

export const updateBook=async(id:string,bookData:Partial<CreateBook>)=>{
    try{
        const updatedBookDt=await updateDoc(doc(db,"books",id),bookData)
    }catch(error){
        throw error;
    }
}

export const deleteSavedBookService=async(id:string,bookData:Partial<CreateBook>)=>{
    try{
        const deletedBook=await updateDoc(doc(db,"books",id),bookData)
    }catch(error){
        throw error;
    }
}
