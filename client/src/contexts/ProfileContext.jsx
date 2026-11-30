/* eslint-disable react-refresh/only-export-components */
import {
  useState,
  useContext,
  createContext,
  useEffect,
  useCallback,
} from "react";
import {
  addToFavoriteApi,
  profileRequest,
  removeFromFavoriteApi,
} from "../api/profile";
import { useAuth } from "./AuthContext";

const ProfileContext = createContext(null);

export const ProfileProvider = ({ children }) => {
  const { accessToken } = useAuth();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const fetchProfile = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await profileRequest();
      setProfile(data);
    } catch (err) {
      setError(err);
      setProfile(null);
    } finally {
      setLoading(false);
    }
  }, []);
  const toggleFavorite = async (service) => {
    if (!profile) {
      return { authRequired: true };
    }
    const isFav = isInFavorite(service.id);
    return isFav
      ? await removeFromFavorite(service)
      : await addToFavorite(service);
  };
  const addToFavorite = async (service) => {
    if (profile && service.id) {
      const resp = await addToFavoriteApi(service.id);
      if (resp) {
        const newFavElement = {
          id: service.id,
          service: {
            id: service.id,
            title: service.title,
            description: service.description,
          },
        };
        setProfile((p) => ({
          ...p,
          favorites: [...(p.favorites || []), newFavElement],
        }));
      }
      return resp;
    } else {
      return false;

      // TODO create error message
    }
  };
  const removeFromFavorite = async (service) => {
    if (profile && service.id) {
      const resp = await removeFromFavoriteApi(service.id);
      if (resp)
        setProfile((p) => ({
          ...p,
          favorites: (p.favorites || []).filter(
            (i) => i.service?.id !== service.id,
          ),
        }));
      return resp;
    } else {
      return false;

      // TODO create error message
    }
  };
  const isInFavorite = (id) => {
    if (!profile) return false;
    return (profile.favorites || []).some((i) => i.service?.id == id);
  };

  useEffect(() => {
    if (accessToken) {
      if (!profile) {
        fetchProfile();
      }
    } else {
      setProfile(null);
      setError(null);
    }
  }, [accessToken]);

  return (
    <ProfileContext.Provider
      value={{
        isInFavorite,
        toggleFavorite,
        profile,
        loading,
        error,
        fetchProfile,
        setProfile,
      }}
    >
      {children}
    </ProfileContext.Provider>
  );
};

export const useProfile = () => useContext(ProfileContext);
