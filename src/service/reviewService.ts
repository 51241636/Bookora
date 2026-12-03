import { db } from "@/config/firebaseConfig";
import { createReview, Review } from "@/DTO/reviewDTO";
import { addDoc, collection, doc, getDocs, updateDoc } from "firebase/firestore";



export const saveNewReview = async (reviewData: createReview ) => {
  try {
    const saveReviewData = await addDoc(collection(db, "reviews"), reviewData);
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
        const updatedBookDt=await updateDoc(doc(db,"reviews",id),reviewData)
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