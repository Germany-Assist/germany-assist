/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useEffect, useState } from "react";
import { useSocket } from "./SocketContext";
import { useProfile } from "./ProfileContext";

const NotificationContext = createContext();

export const NotificationProvider = ({ children }) => {
  const socket = useSocket();
  const { profile, setProfile } = useProfile();
  const [latestNotification, setLatestNotification] = useState(null);
  const unreadCount = profile?.unReadNotifications || 0;

  useEffect(() => {
    if (!socket) return undefined;

    const handleNotification = (data) => {
      setLatestNotification(data);
      // Never create a partial profile object from a socket event. If the
      // profile is still loading, the next profile fetch will include it.
      setProfile((prev) =>
        prev
          ? {
              ...prev,
              unReadNotifications:
                (Number(prev.unReadNotifications) || 0) + 1,
            }
          : prev,
      );
    };

    socket.on("notification", handleNotification);

    return () => {
      socket.off("notification", handleNotification);
    };
  }, [socket, setProfile]);

  return (
    <NotificationContext.Provider
      value={{
        unreadCount,
        latestNotification,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
};

export const useNotifications = () => {
  return useContext(NotificationContext);
};

