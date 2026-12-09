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

**Bookora** is a cross-platform book review app built with **Expo / React Native** and **Firebase**.
Readers can browse a library of books, mark favourites and write reviews, while admins manage the
books and users from a dedicated dashboard. The UI uses a dark, aurora-gradient theme.

## 🚀 Features

### 👤 Customer
- Register / sign in with **email & password** or **Google Sign-In**
- Browse and search books by title, author or genre
- View top-rated books and full book details
- Add / remove **favourites** (with undo)
- Write, edit and delete your own **reviews** with star ratings
- Book ratings are automatically recalculated from all reviews

### 🛠️ Admin
- Dedicated admin dashboard
- **Manage Books** – add, edit, publish / draft / inactive, soft-delete
- **Manage Users** – add users, change role (admin / author / customer), block / activate
- Update another user's Auth details securely through a Firebase Cloud Function

---

## 📱 Screenshots

### Authentication

<div align="center">

| Register |
| :---: |
<<<<<<< HEAD
| <img src="docs/screenshots/register.jpg" width="260" alt="Register screen" /> |
=======
| <img src="screenshots/createNewAccount.jpg" width="260" alt="Register screen" /> |
>>>>>>> a9cd1d1 (add readme)

</div>

### Customer

<div align="center">

| Dashboard | Loading Library | My Favourites |
| :---: | :---: | :---: |
<<<<<<< HEAD
| <img src="docs/screenshots/customer-dashboard.jpg" width="230" alt="Customer dashboard" /> | <img src="docs/screenshots/loading-library.jpg" width="230" alt="Opening your library" /> | <img src="docs/screenshots/favourites.jpg" width="230" alt="My favourites" /> |

| Favourites List |
| :---: |
| <img src="docs/screenshots/favourites-list.jpg" width="230" alt="Favourites list" /> |
=======
| <img src="screenshots/customerDashboard.jpg" width="230" alt="Customer dashboard" /> | <img src="screenshots/BookLoading.jpg" width="230" alt="Opening your library" /> | <img src="screenshots/favourite.jpg" width="230" alt="My favourites" /> |

| Favourites List |
| :---: |
| <img src="screenshots/favourite.jpg" width="230" alt="Favourites list" /> |
>>>>>>> a9cd1d1 (add readme)

</div>

### Admin

<div align="center">

| Admin Dashboard | Manage Books | Add Book |
| :---: | :---: | :---: |
<<<<<<< HEAD
| <img src="docs/screenshots/admin-dashboard.jpg" width="230" alt="Admin dashboard" /> | <img src="docs/screenshots/manage-books.jpg" width="230" alt="Manage books" /> | <img src="docs/screenshots/add-book.jpg" width="230" alt="Add new book" /> |

| Manage Users | Add User |
| :---: | :---: |
| <img src="docs/screenshots/manage-users.jpg" width="230" alt="Manage users" /> | <img src="docs/screenshots/add-user.jpg" width="230" alt="Add new user" /> |
=======
| <img src="screenshots/adminDashboard.jpg" width="230" alt="Admin dashboard" /> | <img src="docs/screenshots/manage-books.jpg" width="230" alt="Manage books" /> | <img src="screenshots/addNewBook.jpg" width="230" alt="Add new book" /> |

| Manage Users | Add User |
| :---: | :---: |
| <img src="screenshots//addNewUser.jpgg" width="230" alt="Manage users" /> | <img src="screenshots/addNewUser.jpg" width="230" alt="Add new user" /> |
>>>>>>> a9cd1d1 (add readme)

</div>

---

## 🧰 Tech Stack

| Layer | Technology |
| --- | --- |
| Framework | Expo (SDK 58), React Native 0.88, React 19 |
| Routing | Expo Router (file-based) |
| Language | TypeScript |
| Styling | NativeWind (Tailwind CSS), `expo-linear-gradient`, `expo-blur` |
| Backend | Firebase Authentication, Cloud Firestore, Cloud Functions |
| Auth | Email/Password + Google Sign-In (`@react-native-google-signin/google-signin`) |
| Build | EAS Build |

## 📂 Project Structure

```
Bookora/
├── src/
│   ├── app/
│   │   ├── index.tsx              # Login
│   │   ├── register.tsx           # Register
│   │   ├── _layout.tsx            # Root layout + AuthProvider
│   │   ├── admin/
│   │   │   ├── adminDashboard.tsx
│   │   │   ├── manageBook.tsx
│   │   │   └── manageUser.tsx
│   │   └── customers/
│   │       ├── customerDashboard.tsx
│   │       ├── browseBook.tsx
│   │       ├── customerFavourite.tsx
│   │       └── customerReviews.tsx
│   ├── context/AuthContext.tsx    # Auth state, role & Google sign-in
│   ├── service/                   # Firestore services (book, user, review, favourite)
│   ├── DTO/                       # TypeScript types
│   ├── config/firebaseConfig.ts   # Firebase initialisation
│   └── admin-setup/               # Script to create the first admin user
├── functions/                     # Firebase Cloud Functions (updateUserDetails)
├── assets/                        # Icons, splash and images
├── docs/screenshots/              # README screenshots
├── app.json
├── eas.json
└── package.json
```

## 🗄️ Firestore Collections

| Collection | Purpose |
| --- | --- |
| `users` | Profile, role (`admin` / `author` / `customer`) and status |
| `books` | Title, author, genre, description, rating, status (`published` / `draft` / `inactive`) |
| `reviews` | Review text, rating, likes, status (`Active` / `Inactive`), `bookId`, `userId` |
| `favorites` | Documents named `{userId}_{bookId}` holding the saved book |

---

## ⚙️ Getting Started

### Prerequisites
- Node.js 18+
- npm
- A Firebase project (Authentication, Firestore and Functions enabled)
- Android Studio / emulator or a physical device
- [EAS CLI](https://docs.expo.dev/eas/) (`npm i -g eas-cli`) for builds

### 1. Clone & install

```bash
git clone https://github.com/51241636/Bookora.git
cd Bookora
npm install
```

### 2. Configure Firebase

1. Create a Firebase project and enable **Email/Password** and **Google** sign-in.
2. Add your web config to `src/config/firebaseConfig.ts`.
3. Download `google-services.json` from Firebase and place it in the project root.
4. Set your Google **web client ID** in `src/app/_layout.tsx`.

### 3. Create the first admin

```bash
cd src/admin-setup
npm install
# create a .env file containing: ADMIN_PASSWORD=your_secure_password
# add your Firebase service account key as serviceAccountKey.json
npx tsx createAdmin.ts
```

### 4. Deploy Cloud Functions (optional)

```bash
cd functions
npm install
npm run build
firebase deploy --only functions
```

### 5. Run the app

Google Sign-In needs native code, so use a **development build** instead of Expo Go:

```bash
npx expo run:android
# or
npx expo start --dev-client
```

### 6. Build with EAS

```bash
eas build --platform android
```

---

## 🔐 Security Notes

Never commit secrets. Keep these files **out of version control** (add them to `.gitignore`):

- `serviceAccountKey.json`
- `*.jks` / `credentials/` / `credentials.json`
- `.env`
- `google-services.json` (if your policy requires it)

If any of them were pushed to a public repository, **rotate/revoke the keys** in Firebase and Google Cloud.

## 🗺️ Roadmap

- [ ] Live statistics on the admin dashboard
- [ ] Review likes and comments
- [ ] Author role dashboard for publishing books
- [ ] Push notifications
- [ ] iOS build

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/amazing-feature`
3. Commit your changes: `git commit -m "Add amazing feature"`
4. Push the branch: `git push origin feature/amazing-feature`
5. Open a Pull Request

## 📄 License

Distributed under the license found in the [LICENSE](LICENSE) file.

## 👨‍💻 Author

**Pasindu Induvara**
GitHub: [@51241636](https://github.com/51241636)

---

<<<<<<< HEAD
<div align="center">Made with ❤️ using React Native & Firebase</div>
=======
<div align="center">Made with ❤️ using React Native & Firebase</div>
>>>>>>> a9cd1d1 (add readme)
