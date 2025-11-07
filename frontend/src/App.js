import React, { useEffect, useState } from "react";
import "@/App.css";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import axios from "axios";
import { Toaster } from "@/components/ui/sonner";
import { toast } from "sonner";

// Import pages
import AuthPage from "./pages/AuthPage";
import HomePage from "./pages/HomePage";
import TopicsPage from "./pages/TopicsPage";
import TestsListPage from "./pages/TestsListPage";
import TestTakingPage from "./pages/TestTakingPage";
import TestResultPage from "./pages/TestResultPage";
import AdminPanel from "./pages/AdminPanel";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

// Telegram WebApp initialization
const tg = window.Telegram?.WebApp;

function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [telegramUser, setTelegramUser] = useState(null);

  useEffect(() => {
    // Initialize Telegram WebApp
    if (tg) {
      tg.ready();
      tg.expand();
      
      const initData = tg.initDataUnsafe;
      if (initData?.user) {
        setTelegramUser(initData.user);
        checkUser(initData.user.id.toString());
      } else {
        // For testing without Telegram
        setLoading(false);
      }
    } else {
      setLoading(false);
    }
  }, []);

  const checkUser = async (telegramId) => {
    try {
      const response = await axios.post(`${API}/auth/check`, null, {
        params: { telegram_id: telegramId }
      });
      
      if (response.data.exists) {
        setUser(response.data.user);
      }
      setLoading(false);
    } catch (error) {
      console.error("Error checking user:", error);
      toast.error("Ошибка проверки пользователя");
      setLoading(false);
    }
  };

  const handleRegistration = (newUser) => {
    setUser(newUser);
  };

  if (loading) {
    return (
      <div className="loading-screen" data-testid="loading-screen">
        <div className="loader"></div>
        <p>Загрузка...</p>
      </div>
    );
  }

  return (
    <div className="App">
      <BrowserRouter>
        <Routes>
          <Route
            path="/"
            element={
              user ? (
                <Navigate to="/home" replace />
              ) : (
                <AuthPage
                  telegramUser={telegramUser}
                  onRegister={handleRegistration}
                />
              )
            }
          />
          <Route
            path="/home"
            element={
              user ? <HomePage user={user} /> : <Navigate to="/" replace />
            }
          />
          <Route
            path="/topics/:subjectId"
            element={
              user ? <TopicsPage user={user} /> : <Navigate to="/" replace />
            }
          />
          <Route
            path="/tests/:subjectId/:topicId/:subtopicId"
            element={
              user ? <TestsListPage user={user} /> : <Navigate to="/" replace />
            }
          />
          <Route
            path="/test/:testPath"
            element={
              user ? <TestTakingPage user={user} /> : <Navigate to="/" replace />
            }
          />
          <Route
            path="/result/:testPath"
            element={
              user ? <TestResultPage user={user} /> : <Navigate to="/" replace />
            }
          />
          <Route
            path="/admin"
            element={
              user && user.is_admin ? (
                <AdminPanel user={user} />
              ) : (
                <Navigate to="/home" replace />
              )
            }
          />
        </Routes>
      </BrowserRouter>
      <Toaster position="top-center" richColors />
    </div>
  );
}

export default App;
