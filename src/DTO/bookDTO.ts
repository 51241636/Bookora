export type Book = {
  id: string;
  title: string;
  author: string;
  genre: string;
  description:string;
  rating: number;
  status: Status;
  colors: [string, string];
};
export type CreateBook = Omit<Book, "id">;

export type Status = "published" | "draft" | "inactive";