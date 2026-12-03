export type reviewStatus="Active" | "Inactive"

export type Review = {
  id: string;
  title: string;
  author: string;
  rating: number;
  text: string;
  date: string;
  likes: number;
  colors: [string, string];
  bookId?: string;
  status:reviewStatus
  userId:string;
};

export type createReview=Omit<Review,"id">