import { useUserData } from "./custom-hooks/user-related-fetching/user-data";
import ProdXAuth from "./pages/Auth-page";
import ProdXDashboard from "./pages/Dashboard";
import ProdXLandingPage from "./pages/LandingPage";
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { userAppStore } from "./store";
import { useEffect, useState } from "react";
import { Loader } from "lucide-react";
import { ProtectedRoutes } from "./custom-components/protected-routes";
import { PublicRoutes } from "./custom-components/public-routes";
import ProfilePage from "./pages/Profile-page";
import TimerPage from "./pages/Productivity-timer-pages";
import { useSocketStatus } from "./context/socket-context";
import socket from "./lib/socket.io";
import { toast } from "sonner";
import { usePresence } from "./context/user-presence-context";
import {  useQueryClient } from "@tanstack/react-query";
import { QUERY_KEYS } from "./constants/query-keys";
import axios from "axios";
import { refreshAccessToken } from "./utils/Axios-client";


// * Have a single source of truth here for authentication right now there is !!accessToken and one is isAuthenticated. . .

function App() {
  // console.log("isAuthenticated : ", userAppStore((state) => state.isAuthenticated));
  const queryClient = useQueryClient();
  const isSocketConnected = useSocketStatus();

  // ? Debug this , isUserOnline is showing false when connected
  const { isUserOnline } = usePresence();

  console.log("Is User Online : ", !!isUserOnline);

  console.log(`Socket Connection : ${JSON.stringify(isSocketConnected)}`);

  const setIsAuthenticated = userAppStore((state) => state.setIsAuthenticated);
  const setUserId = userAppStore((state) => state.setUserId);
  const accessToken = userAppStore((state) => state.accessToken);
  const user_id = userAppStore((state) => state.user_id);
  const [isAuthInitialized, setIsAuthInitialized] = useState(false);
  const [authInitializationError, setAuthInitializationError] = useState(false);
  const [authInitializationAttempt, setAuthInitializationAttempt] = useState(0);

  const { data, isPending, isError } = useUserData();

  useEffect(() => {
    let active = true;
    setAuthInitializationError(false);

    refreshAccessToken().catch((error: unknown) => {
      if (!active) return;

      const store = userAppStore.getState();
      store.clearAccessToken();
      store.setIsAuthenticated(false);
      store.setUserId("");

      if (!axios.isAxiosError(error) || error.response?.status !== 401) {
        setAuthInitializationError(true);
      }
    }).finally(() => {
      if (active) setIsAuthInitialized(true);
    });

    return () => {
      active = false;
    };
  }, [authInitializationAttempt]);

  // * SINGLE source of truth for invitation toasts.
  // * (There used to be a second listener below with a broken cleanup that never
  // *  unregistered itself, which is why the same toast showed up 2-3 times.)
  useEffect(() => {
    const handleNotification = (payload: any) => {
      // The notification id dedupes the toast even if the event is emitted twice.
      toast.info(`You are invited to a group-timer by ${payload.username}`, { id: payload.notification._id });
      if (user_id) {
        queryClient.invalidateQueries({ queryKey: QUERY_KEYS.notificationKeys.list(user_id) });
      }
    };

    socket.on("invitation-notification", handleNotification);
    return () => {
      socket.off("invitation-notification", handleNotification);
    };
  }, [user_id, queryClient]);

  useEffect(() => {
    if (data?.success && accessToken) {
      setIsAuthenticated(true);
      setUserId(data.data._id);
    } else if (isError && accessToken) {
      setIsAuthenticated(false);
    }
  }, [data, isError, accessToken, setIsAuthenticated, setUserId]);

  if (!isAuthInitialized || (Boolean(accessToken) && isPending)) {
    return <div className="h-screen w-screen flex justify-center items-center">
      <Loader />
    </div>;
  }

  if (authInitializationError) {
    return (
      <div role="alert" className="h-screen w-screen flex flex-col justify-center items-center gap-4">
        <p>Unable to restore your session. Check your connection and try again.</p>
        <button onClick={() => {
          setIsAuthInitialized(false);
          setAuthInitializationAttempt((attempt) => attempt + 1);
        }}>
          Retry
        </button>
      </div>
    );
  }


  console.log("This is App.tsx : ", "data :", data, "ispending : ", isPending, "isError : ", isError);
  console.log("UserId in APP.tsx : ", user_id);

  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/"
          element={<PublicRoutes>
            <ProdXLandingPage />
          </PublicRoutes>}
        />
        <Route
          path="/auth"
          element={
            <PublicRoutes>
              <ProdXAuth />
            </PublicRoutes>
          }
        />
        <Route
          path="/dashboard"
          element={
            <ProtectedRoutes>
              <ProdXDashboard />
            </ProtectedRoutes>
          }
        />
        <Route
          path="/profile"
          element={
            <ProtectedRoutes>
              <ProfilePage />
            </ProtectedRoutes>
          }
        />
        <Route
          path="/timer"
          element={
            <ProtectedRoutes>
              <TimerPage />
            </ProtectedRoutes>
          }
        />

      </Routes>
    </BrowserRouter>
  )
}

export default App;