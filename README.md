# 🍽️ ETTALEBY PLATES

> *"The Seeker" — A Luxury Restaurant Mobile Application*

A full-featured React Native + Expo app with luxury dark/gold design, running on **iOS, Android, and Web**.

---

## ✨ Features

- 🏠 **Home** — Hero banner, About, Chef profiles, Testimonials
- 🍴 **Menu** — Category filters, dish cards, Add to Cart
- 🛒 **Cart** — Quantity controls, item removal, total, Checkout
- 📋 **Orders** — Order history, status tracking, pull-to-refresh
- 👤 **Profile** — Login / Register, VIP badge, Logout

---

## 🛠 Tech Stack

| Tech | Purpose |
|---|---|
| React Native | Cross-platform UI |
| Expo SDK 51 | Build & native features |
| React Native Web | Web browser support |
| React Navigation v6 | Bottom Tab Navigation |
| Axios | API calls |
| Context API | Global state (Auth + Cart) |
| AsyncStorage | Token persistence |
| Expo Linear Gradient | Hero gradient |
| Google Fonts | Cormorant Garamond + Montserrat |

---

## 🚀 Getting Started

### 1. Install dependencies

```bash
cd ettaleby-plates
npm install
```

### 2. Start the app

```bash
# Mobile (Expo Go)
npx expo start

# Web browser
npx expo start --web

# iOS simulator
npx expo start --ios

# Android emulator
npx expo start --android
```

---

## 🔌 Backend Configuration

The app connects to:
```
http://localhost:8000/api/v1
```

To change the API URL, edit **`src/services/api.js`**:
```js
const BASE_URL = 'http://your-backend-url/api/v1';
```

### API Endpoints Used

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/login` | User login |
| POST | `/register` | User registration |
| GET | `/menu/items` | Fetch all menu items |
| GET | `/cart` | Get user's cart |
| POST | `/cart/add` | Add item to cart |
| PUT | `/cart/update/:itemId` | Update item quantity |
| DELETE | `/cart/remove/:itemId` | Remove cart item |
| POST | `/orders/create` | Create new order |
| GET | `/orders/my` | Get user's orders |

### Auth Token
The app stores the JWT in AsyncStorage and sends it as:
```
Authorization: Bearer <token>
```

---

## 📁 Project Structure

```
ettaleby-plates/
├── App.js                        # Entry point, fonts, providers
├── app.json                      # Expo config
├── webpack.config.js             # Web bundler config
├── src/
│   ├── theme.js                  # Colors & font names
│   ├── services/
│   │   └── api.js                # Axios instance + all API calls
│   ├── context/
│   │   ├── AuthContext.js        # Auth state (login/register/logout)
│   │   └── CartContext.js        # Cart state (fetch/add/update/remove)
│   ├── navigation/
│   │   └── AppNavigator.js       # Bottom tab navigator
│   └── screens/
│       ├── HomeScreen.js         # Hero, About, Chefs, Testimonials
│       ├── MenuScreen.js         # Menu list with categories
│       ├── CartScreen.js         # Cart management & checkout
│       ├── OrdersScreen.js       # Order history
│       └── ProfileScreen.js      # Login/Register + Profile view
```

---

## 🎨 Design System

### Colors
| Variable | Value | Usage |
|----------|-------|-------|
| `background` | `#0a0a0a` | App background |
| `backgroundCard` | `#161616` | Card surfaces |
| `gold` | `#C9A84C` | Primary accent |
| `goldLight` | `#E8C97A` | Hover states |
| `white` | `#FFFFFF` | Primary text |
| `whiteMuted` | `#888888` | Secondary text |

### Typography
- **Display**: Cormorant Garamond 600 (headings, hero, prices)
- **Body**: Montserrat (labels, buttons, descriptions)

### Animations
- Fade-in + slide-up on mount (staggered by index)
- Spring scale on button press
- Card touch scale effect

---

## 📱 Offline Graceful Degradation

When the backend is unavailable, the **Menu screen** automatically falls back to **8 mock Moroccan dishes** so the app is always functional for demos.

---

## 🔐 Authentication Flow

1. User opens Profile tab → sees Login/Register form
2. On success → JWT stored in AsyncStorage + Context
3. Token auto-attached to all subsequent API requests
4. On logout → token cleared from storage and memory

---

## 🌐 Web Support

The app runs in the browser via React Native Web. Run with:
```bash
npx expo start --web
```

Open at `http://localhost:19006`

---

## 📦 Key Dependencies

```json
{
  "expo": "~51.0.0",
  "react-native": "0.74.1",
  "react-native-web": "~0.19.10",
  "@react-navigation/native": "^6.1.17",
  "@react-navigation/bottom-tabs": "^6.5.20",
  "axios": "^1.7.2",
  "@react-native-async-storage/async-storage": "1.23.1",
  "expo-linear-gradient": "~13.0.2"
}
```

---

*Ettaleby Plates — Where Moroccan Heritage Meets Contemporary Gastronomy*
