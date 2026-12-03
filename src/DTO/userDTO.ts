export type Role = "admin" | "author" | "customer";
export type UStatus = "active" | "blocked";

export type User = {
  id: string;
  name: string;
  email: string;
  password:string;
  role: Role;
  status: UStatus ;
  joined: string;
  books: number;
  colors: [string, string];
};

export type CreateUser = Omit<User, "id">;
