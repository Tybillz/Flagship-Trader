"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { supabase } from "@/lib/supabase/client";

export const INACTIVITY_TIMEOUT_MS = 30 * 60 * 1000; // 30 minutes
export const INACTIVITY_WARNING_MS = 28 * 60 * 1000; // 28 minutes
export const INACTIVITY_STORAGE_KEY = "ft_last_activity_at";
export const INACTIVITY_MESSAGE =
  "You were signed out after 30 minutes of inactivity.";

const ACTIVITY_EVENTS: Array<keyof WindowEventMap> = [
  "click",
  "keydown",
  "scroll",
  "touchstart",
];

const WRITE_THROTTLE_MS = 5_000;
const CHECK_INTERVAL_MS = 10_000;

export function resetInactivityTimer(): void {
  try {
    localStorage.setItem(INACTIVITY_STORAGE_KEY, String(Date.now()));
  } catch {
    // localStorage unavailable
  }
}

export function clearInactivityTimer(): void {
  try {
    localStorage.removeItem(INACTIVITY_STORAGE_KEY);
  } catch {
    // localStorage unavailable
  }
}

export function isInactivityExpired(): boolean {
  const last = readLastActivity();
  if (last === null) return false;
  return Date.now() - last >= INACTIVITY_TIMEOUT_MS;
}

function readLastActivity(): number | null {
  try {
    const raw = localStorage.getItem(INACTIVITY_STORAGE_KEY);
    if (!raw) return null;
    const parsed = Number(raw);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
  } catch {
    return null;
  }
}

interface InactivityGuardProps {
  active: boolean;
  onTimeout: () => void;
}

export function InactivityGuard({ active, onTimeout }: InactivityGuardProps) {
  const [showWarning, setShowWarning] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(120);
  const lastWriteRef = useRef<number>(0);
  const signingOutRef = useRef<boolean>(false);

  const performSignOut = useCallback(
    async (withReason: boolean) => {
      if (signingOutRef.current) return;
      signingOutRef.current = true;
      setShowWarning(false);
      clearInactivityTimer();
      onTimeout();
      try {
        await supabase.auth.signOut({ scope: "local" });
      } catch {
        // Best-effort local sign-out
      }
      if (withReason) {
        window.location.href = "/member-area?reason=inactivity";
      } else {
        window.location.href = "/member-area";
      }
    },
    [onTimeout]
  );

  const checkInactivity = useCallback(() => {
    if (!active || signingOutRef.current) return;

    const last = readLastActivity();
    const now = Date.now();

    // If no timestamp exists yet (fresh session), start the timer now
    if (last === null) {
      resetInactivityTimer();
      lastWriteRef.current = now;
      setShowWarning(false);
      return;
    }

    const elapsed = now - last;
    if (elapsed >= INACTIVITY_TIMEOUT_MS) {
      void performSignOut(true);
    } else if (elapsed >= INACTIVITY_WARNING_MS) {
      setShowWarning(true);
      setSecondsLeft(
        Math.max(1, Math.ceil((INACTIVITY_TIMEOUT_MS - elapsed) / 1000))
      );
    } else {
      setShowWarning(false);
    }
  }, [active, performSignOut]);

  useEffect(() => {
    if (!active) {
      setShowWarning(false);
      signingOutRef.current = false;
      return;
    }

    // Immediate check on mount / becoming active (catches returning after closing browser)
    checkInactivity();

    const handleActivity = () => {
      if (signingOutRef.current) return;
      const now = Date.now();
      // If user clicks/types/scrolls/touches after already passing timeout, sign them out
      const last = readLastActivity();
      if (last !== null && now - last >= INACTIVITY_TIMEOUT_MS) {
        void performSignOut(true);
        return;
      }
      if (now - lastWriteRef.current >= WRITE_THROTTLE_MS || showWarning) {
        lastWriteRef.current = now;
        resetInactivityTimer();
      }
      if (showWarning) {
        setShowWarning(false);
      }
    };

    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        checkInactivity();
      }
    };

    const handleStorage = (e: StorageEvent) => {
      if (e.key === INACTIVITY_STORAGE_KEY) {
        checkInactivity();
      }
    };

    for (const evt of ACTIVITY_EVENTS) {
      window.addEventListener(evt, handleActivity, { passive: true });
    }
    window.addEventListener("focus", checkInactivity);
    window.addEventListener("pageshow", checkInactivity);
    window.addEventListener("storage", handleStorage);
    document.addEventListener("visibilitychange", handleVisibility);

    const interval = window.setInterval(checkInactivity, CHECK_INTERVAL_MS);

    return () => {
      for (const evt of ACTIVITY_EVENTS) {
        window.removeEventListener(evt, handleActivity);
      }
      window.removeEventListener("focus", checkInactivity);
      window.removeEventListener("pageshow", checkInactivity);
      window.removeEventListener("storage", handleStorage);
      document.removeEventListener("visibilitychange", handleVisibility);
      window.clearInterval(interval);
    };
  }, [active, checkInactivity, performSignOut, showWarning]);

  const handleStaySignedIn = () => {
    lastWriteRef.current = Date.now();
    resetInactivityTimer();
    setShowWarning(false);
  };

  const handleLogOut = () => {
    void performSignOut(false);
  };

  if (!showWarning) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="inactivity-warning-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
    >
      <div className="w-full max-w-md rounded-xl border border-[#DCE3F0] bg-white p-6 shadow-xl">
        <h2
          id="inactivity-warning-title"
          className="text-lg font-bold text-[#0A1633]"
        >
          Still there?
        </h2>
        <p className="mt-2 text-sm text-[#475569]">
          You will be signed out due to inactivity in{" "}
          <span className="font-mono font-semibold text-[#0A1633]">
            {Math.floor(secondsLeft / 60)}:
            {String(secondsLeft % 60).padStart(2, "0")}
          </span>
          .
        </p>
        <div className="mt-5 flex flex-wrap justify-end gap-3">
          <button
            type="button"
            onClick={handleLogOut}
            className="rounded-md border border-[#DCE3F0] bg-white px-4 py-2 text-sm font-semibold text-[#0A1633] hover:bg-[#F5F7FB] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F5BFF]"
          >
            Log out
          </button>
          <button
            type="button"
            onClick={handleStaySignedIn}
            className="rounded-md bg-[#1F5BFF] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1644C4] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F5BFF]"
          >
            Stay signed in
          </button>
        </div>
      </div>
    </div>
  );
}
