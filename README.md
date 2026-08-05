# 💬 MEAN Stack Real-Time Chat Application

A full-stack real-time group chat and private chat application built with the **MEAN Stack** (MongoDB, Express, Angular, Node.js) and **Socket.IO** for bidirectional, event-driven communication.

---

## 📁 Project Structure

```
Group-Chat-Private-Chat-Application-using-MEAN-And-Socket.io/
│
├── ClientSide/
│   └── chat-app/               # Angular 19 frontend application
│       ├── src/
│       │   ├── app/
│       │   │   ├── chat/        # Group chat component
│       │   │   ├── privatechat/ # Private chat component
│       │   │   ├── login/       # Login component
│       │   │   ├── signup/      # Signup component
│       │   │   ├── auth.service.ts   # JWT auth service
│       │   │   ├── chat.service.ts   # Socket.IO service
│       │   │   ├── auth.guard.ts     # Route guard
│       │   │   └── app.module.ts
│       │   └── environments/
│       │       ├── environment.ts        # Dev config
│       │       └── environment.prod.ts   # Prod config
│       └── angular.json
│
└── ServerSide/                 # Node.js + Express backend
    ├── models/
    │   └── userauth.model.js   # Mongoose User schema
    ├── routes/
    │   ├── userauth.route.js   # Auth routes (signup/signin/JWT)
    │   └── chat.js             # Socket.IO group chat server
    ├── app.js                  # Express entry point
    ├── .env                    # ⚠️ NOT committed — copy from .env.example
    ├── .env.example            # Environment variable template
    └── package.json
```

---

## 🚀 Tech Stack

| Layer      | Technology                                |
|------------|-------------------------------------------|
| Frontend   | Angular 19, Angular Material, TypeScript  |
| Backend    | Node.js, Express.js                       |
| Database   | MongoDB + Mongoose 8                      |
| Real-Time  | Socket.IO v4                              |
| Auth       | JWT (jsonwebtoken), bcrypt                |
| Dev Tools  | nodemon, dotenv                           |

---

## ⚙️ Prerequisites

- **Node.js** v18+
- **MongoDB** running locally on port `27017`
- **Angular CLI** v19: `npm install -g @angular/cli`

---

## 🛠️ Setup & Installation

### 1. Clone the repository

```bash
git clone https://github.com/your-username/your-repo-name.git
cd Group-Chat-Private-Chat-Application-using-MEAN-And-Socket.io
```

### 2. Configure the Backend

```bash
cd ServerSide

# Copy the example env file and fill in your values
cp .env.example .env

# Install dependencies
npm install

# Start the server (production)
npm start

# Start with auto-reload (development)
npm run dev
```

The server runs on:
- **REST API** → `http://localhost:3000`
- **Socket.IO** → `http://localhost:4000`

### 3. Configure the Frontend

```bash
cd ClientSide/chat-app

# Install dependencies
npm install

# Start the dev server
npm start
```

The Angular app runs at → `http://localhost:4200`

---

## 🔑 Environment Variables (ServerSide/.env)

| Variable         | Description                        | Default                                    |
|------------------|------------------------------------|--------------------------------------------|
| `PORT`           | Express HTTP port                  | `3000`                                     |
| `SOCKET_PORT`    | Socket.IO server port              | `4000`                                     |
| `MONGO_URI`      | MongoDB connection string          | `mongodb://localhost:27017/ChatApplication`|
| `JWT_SECRET`     | Secret key for signing JWT tokens  | *(must be set in production)*              |
| `JWT_EXPIRES_IN` | JWT token expiry                   | `2h`                                       |
| `CLIENT_ORIGIN`  | Allowed CORS origin                | `http://localhost:4200`                    |

> ⚠️ **Never commit your `.env` file.** It is excluded in `.gitignore`.

---

## 📡 API Endpoints

### Auth (`/api`)

| Method | Endpoint          | Description          |
|--------|-------------------|----------------------|
| POST   | `/api/signup`     | Register a new user  |
| POST   | `/api/signin`     | Login, receive JWT   |
| GET    | `/api/protectedRoute` | Test protected route |

### Application Routes (Angular)

| Route              | Component         |
|--------------------|-------------------|
| `/login`           | Login             |
| `/signup`          | Signup            |
| `/chat`            | Group Chat        |
| `/privatechat`     | Private Chat      |

---

## ✨ Features

- ✅ User Signup & Login with **JWT Authentication**
- ✅ **Group Chat** — join/leave rooms, broadcast messages
- ✅ Real-time **user count** updates via Socket.IO events
- ✅ **Route guards** — unauthenticated users redirected to login
- ✅ Environment-based configuration (dev/prod)
- 🔄 Private Chat *(in progress)*

---

## 🧪 Running Tests

```bash
cd ClientSide/chat-app
npm test
```

---

## 📝 License

ISC
