
<div align="center">

<img src="assets/images/icon.png" alt="Bookora logo" width="120" />

# 📚 Bookora

**A modern book review mobile app — discover books, save favourites and share your reviews.**

![React Native](https://img.shields.io/badge/React_Native-0.88-61DAFB?logo=react&logoColor=white)
![Expo](https://img.shields.io/badge/Expo-SDK_58-000020?logo=expo&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![Firebase](https://img.shields.io/badge/Firebase-FFCA28?logo=firebase&logoColor=black)
![NativeWind](https://img.shields.io/badge/NativeWind-Tailwind-38BDF8?logo=tailwindcss&logoColor=white)

</div>

---

## ✨ About

**Bookora** is a cross-platform book review application built using **Expo, React Native, TypeScript, and Firebase**.

Readers can explore a library of books, save their favourite books, and share reviews. Administrators can manage books and users through a dedicated admin dashboard.

The application features a modern dark-themed interface with an aurora-gradient design.

## 🚀 Features

### 👤 Customer

- Register and sign in using email and password.
- Google Sign-In authentication.
- Browse and search books by title, author, or genre.
- View top-rated books and detailed book information.
- Add and remove favourite books.
- Undo favourite removal.
- Write, edit, and delete personal reviews.
- Rate books using a star-rating system.
- Automatically recalculate book ratings based on reviews.

### 🛠️ Admin

- Dedicated admin dashboard.
- **Manage Books**
  - Add new books.
  - Edit existing books.
  - Publish, draft, or deactivate books.
  - Soft-delete books.
- **Manage Users**
  - Add new users.
  - Change user roles.
  - Block and activate users.
- Securely update other users' authentication details through Firebase Cloud Functions.

---

## 📱 Screenshots

### Authentication

<div align="center">

| Register |
| :---: |
| <img src="screenshots/createNewAccount.jpg" width="260" alt="Register screen" /> |

</div>

### Customer

<div align="center">

| Dashboard | Loading Library | My Favourites |
| :---: | :---: | :---: |
| <img src="screenshots/customerDashboard.jpg" width="230" alt="Customer dashboard" /> | <img src="screenshots/BookLoading.jpg" width="230" alt="Loading library" /> | <img src="screenshots/favourite.jpg" width="230" alt="My favourites" /> |

| Favourite Book |
| :---: |
| <img src="screenshots/favouriteBook.jpg" width="230" alt="Favourite book" /> |

</div>

### Admin

<div align="center">

| Admin Dashboard | Manage Books | Add Book |
| :---: | :---: | :---: |
| <img src="screenshots/adminDashboard.jpg" width="230" alt="Admin dashboard" /> | <img src="screenshots/managebook.jpg" width="230" alt="Manage books" /> | <img src="screenshots/addNewBook.jpg" width="230" alt="Add new book" /> |

| Manage Users | Add User |
| :---: | :---: |
| <img src="screenshots/manageUsers.jpg" width="230" alt="Manage users" /> | <img src="screenshots/addNewUser.jpg" width="230" alt="Add new user" /> |

</div>

---

## 🧰 Tech Stack

| Layer | Technology |
|---|---|
| Framework | Expo SDK 58, React Native 0.88, React 19 |
| Routing | Expo Router |
| Language | TypeScript |
| Styling | NativeWind, Tailwind CSS |
| UI | Expo Linear Gradient, Expo Blur |
| Backend | Firebase Authentication, Cloud Firestore |
| Serverless | Firebase Cloud Functions |
| Authentication | Email/Password, Google Sign-In |
| Build | EAS Build |

---

## 📂 Project Structure

```text
Bookora/
├── src/
│   ├── app/
│   │   ├── index.tsx
│   │   ├── register.tsx
│   │   ├── _layout.tsx
│   │   ├── admin/
│   │   │   ├── adminDashboard.tsx
│   │   │   ├── manageBook.tsx
│   │   │   └── manageUser.tsx
│   │   └── customers/
│   │       ├── customerDashboard.tsx
│   │       ├── browseBook.tsx
│   │       ├── customerFavourite.tsx
│   │       └── customerReviews.tsx
│   ├── context/
│   │   └── AuthContext.tsx
│   ├── service/
│   ├── DTO/
│   ├── config/
│   │   └── firebaseConfig.ts
│   └── admin-setup/
├── functions/
├── assets/
│   └── images/
├── screenshots/
├── app.json
├── eas.json
└── package.json
```

---

## 🗄️ Firestore Collections

| Collection | Purpose |
|---|---|
| `users` | User profiles, roles, and account status |
| `books` | Book details, author, genre, description, rating, and status |
| `reviews` | Review text, ratings, likes, status, book ID, and user ID |
| `favorites` | Saved favourite books for each user |

---

## ⚙️ Getting Started

### Prerequisites

- Node.js 18+
- npm
- Firebase project
- Firebase Authentication enabled
- Cloud Firestore enabled
- Android Studio or a physical Android device
- EAS CLI (for cloud builds)

### 1. Clone the Repository

```bash
git clone https://github.com/51241636/Bookora.git

cd Bookora
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure Firebase

1. Create a Firebase project.
2. Enable Email/Password authentication.
3. Configure Google Sign-In.
4. Enable Cloud Firestore.
5. Configure your Firebase credentials in `src/config/firebaseConfig.ts`.
6. Configure Google Sign-In using your web client ID.
7. Add the required Firebase Android configuration file if your native setup requires it.

### 4. Create the First Admin

Navigate to the admin setup directory:

```bash
cd src/admin-setup
npm install
```

Create a `.env` file containing:

```env
ADMIN_PASSWORD=your_secure_password
```

Add your Firebase service account key as:

```text
serviceAccountKey.json
```

Run:

```bash
npx tsx createAdmin.ts
```

### 5. Run the Application

Google Sign-In requires native code, so use an Expo Development Build.

```bash
npx expo run:android
```

Or start the development server:

```bash
npx expo start --dev-client
```

### 6. Deploy Firebase Cloud Functions (Optional)

```bash
cd functions

npm install

npm run build

firebase deploy --only functions
```

### 7. Build with EAS

```bash
eas build --platform android
```

---

## 🔐 Security Notes

Never commit sensitive credentials to GitHub.

Add the following files to `.gitignore`:

```gitignore
.env
.env.*
!.env.example
google-services.json
serviceAccountKey.json
*.jks
credentials/
credentials.json
```

If credentials have already been pushed to a public repository, revoke or rotate the exposed keys.

---

## 🗺️ Future Improvements

- [ ] Live statistics on the admin dashboard.
- [ ] Review likes and comments.
- [ ] Author dashboard for publishing books.
- [ ] Push notifications.
- [ ] iOS application support.

---

## 🤝 Contributing

1. Fork the repository.
2. Create a feature branch.
3. Commit your changes.
4. Push your branch.
5. Open a Pull Request.

---

## 📄 License

Distributed under the license found in the `LICENSE` file.

## 👨‍💻 Author

**Pasindu Induvara**

GitHub: [@51241636](https://github.com/51241636)

---

<div align="center">

Made with ❤️ using React Native & Firebase

</div>
