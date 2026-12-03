import { db } from "@/config/firebaseConfig";
import { createReview, Review } from "@/DTO/reviewDTO";
import { addDoc, collection, doc, getCountFromServer, getDocs, query, updateDoc, where } from "firebase/firestore";



export const saveNewReview = async (reviewData: createReview ) => {
  try {
    const saveReviewData = await addDoc(collection(db, "reviews"), reviewData);
    if(saveReviewData && reviewData.bookId){
        const q= query(collection(db,"reviews"),where("bookId","==",reviewData.bookId))
        const snapshot = (await getDocs(q));
        const totalReviews=snapshot.size;
         const totalStars = snapshot.docs.reduce((total, doc) => total + Number(doc.data().rating),0);
         const averageRating =totalReviews > 0 ? totalStars / totalReviews : 0;
         if(averageRating > 0){
            await updateDoc(doc(db, "books", reviewData.bookId), {rating: averageRating});
         }
        
    }
    return saveReviewData.id;
  } catch (error) {
    throw error;
  }
};

export const getAllReviews = async () => {
  try {
    const savedReviewList = await getDocs(collection(db, "reviews"));
    const reviewList = await savedReviewList.docs.filter((doc)=> doc.data().status === "Active").
    map((doc) => ({
      id: doc.id,
      ...doc.data(),
    })as Review);
    return reviewList;
  } catch (error) {}
};

export const updateReview=async(id:string,reviewData:Partial<createReview>)=>{
    try{
        await updateDoc(doc(db,"reviews",id),reviewData)
    
        
    }catch(error){
        throw error;
    }
}

export const deleteSavedReview=async(id:string,reviewData:Partial<createReview>)=>{
    try{
        const deleteReviews=await updateDoc(doc(db,"reviews",id),reviewData)
    }catch(error){
        throw error;
    }
}