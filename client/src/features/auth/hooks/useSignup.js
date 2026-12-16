import { useCallback, useEffect, useState } from "react";

export const RESEND_COOLDOWN_SECONDS = 180;

export const useSignup = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);

  useEffect(() => {
    if (resendCooldown <= 0) return undefined;
    const interval = setInterval(() => {
      setResendCooldown((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(interval);
  }, [resendCooldown]);

  const startResendCooldown = useCallback(
    (seconds = RESEND_COOLDOWN_SECONDS) => {
      setResendCooldown(seconds);
    },
    [],
  );

  return {
    sidebarOpen,
    setSidebarOpen,
    resendCooldown,
    startResendCooldown,
  };
};

export default useSignup;
