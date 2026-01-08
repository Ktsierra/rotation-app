import { useEffect, useState, useRef } from "react";

import {
  type RotationState,
  canWrite,
  setRotationState,
  getRotationState,
  requestWritePermission,
} from "expo-rotation-module";
import { Platform, AppState } from "react-native";
import * as ScreenOrientation from "expo-screen-orientation";

async function applyAppOrientation(
  state: RotationState,
  options?: { optimistic?: boolean },
) {
  const optimistic = options?.optimistic ?? false;
  try {
    if (state === "AUTOROTATE") {
      // When switching to AUTOROTATE optimistically, keep current orientation briefly
      if (optimistic) {
        try {
          const orientation = await ScreenOrientation.getOrientationAsync();
          // Lock to current specific orientation temporarily to avoid flip
          if (orientation === ScreenOrientation.Orientation.LANDSCAPE_LEFT) {
            await ScreenOrientation.lockAsync(
              ScreenOrientation.OrientationLock.LANDSCAPE_LEFT,
            );
          } else if (
            orientation === ScreenOrientation.Orientation.LANDSCAPE_RIGHT
          ) {
            await ScreenOrientation.lockAsync(
              ScreenOrientation.OrientationLock.LANDSCAPE_RIGHT,
            );
          } else if (
            orientation === ScreenOrientation.Orientation.PORTRAIT_UP
          ) {
            await ScreenOrientation.lockAsync(
              ScreenOrientation.OrientationLock.PORTRAIT_UP,
            );
          } else if (
            orientation === ScreenOrientation.Orientation.PORTRAIT_DOWN
          ) {
            await ScreenOrientation.lockAsync(
              ScreenOrientation.OrientationLock.PORTRAIT_DOWN,
            );
          } else {
            await ScreenOrientation.lockAsync(
              ScreenOrientation.OrientationLock.DEFAULT,
            );
          }
          return;
        } catch (e) {
          console.warn("applyAppOrientation AUTOROTATE optimistic error:", e);
          await ScreenOrientation.lockAsync(
            ScreenOrientation.OrientationLock.DEFAULT,
          );
          return;
        }
      }
      // Non-optimistic: allow system rotation
      await ScreenOrientation.lockAsync(
        ScreenOrientation.OrientationLock.DEFAULT,
      );
      return;
    }

    if (state === "PORTRAIT") {
      // Allow both portrait orientations
      await ScreenOrientation.lockAsync(
        ScreenOrientation.OrientationLock.PORTRAIT,
      );
      return;
    }

    if (state === "LANDSCAPE") {
      // Allow both landscape orientations
      await ScreenOrientation.lockAsync(
        ScreenOrientation.OrientationLock.LANDSCAPE,
      );
      return;
    }
  } catch (e) {
    console.warn("applyAppOrientation error:", e);
  }
}

export default function useRotation() {
  const [current, setCurrent] = useState<RotationState | null>(null);
  const [writePermission, setWritePermission] = useState(false);
  const [isSetting, setIsSetting] = useState(false);

  useEffect(() => {
    if (Platform.OS !== "android") {
      setCurrent("AUTOROTATE");
      return;
    }

    let mounted = true;
    (async () => {
      try {
        const writable = await canWrite();
        if (!mounted) return;
        setWritePermission(writable);
        const state = await getRotationState();
        if (!mounted) return;
        setCurrent(state);
        // Apply app orientation to reflect the current system setting
        await applyAppOrientation(state);
      } catch (e) {
        console.warn("error:", e);
      }
    })();

    return () => {
      mounted = false;
    };
  }, []);

  // Re-check permission/state when app comes to foreground (e.g., after user returns from Settings)
  useEffect(() => {
    const subscription = AppState.addEventListener("change", (next) => {
      if (next === "active") {
        (async () => {
          try {
            const writable = await canWrite();
            setWritePermission(writable);
            const state = await getRotationState();
            setCurrent(state);
            await applyAppOrientation(state);
          } catch (e) {
            console.warn("error on resume:", e);
          }
        })();
      }
    });

    return () => {
      subscription.remove();
    };
  }, []);

  // Serialize setState calls and apply optimistic UI updates to avoid race conditions
  const isSettingRef = useRef(false);
  const requestIdRef = useRef(0);

  const setState = async (state: RotationState) => {
    setIsSetting(true);
    if (Platform.OS !== "android") {
      setIsSetting(false);
      return;
    }
    if (isSettingRef.current) {
      // already setting; ignore
      return;
    }
    isSettingRef.current = true;
    const myRequestId = ++requestIdRef.current;

    // Optimistic UI update
    setCurrent(state);
    // Apply an immediate app orientation lock (optimistic) to reduce visual flipping
    try {
      await applyAppOrientation(state, { optimistic: true });
    } catch (e) {
      console.warn("optimistic applyAppOrientation error:", e);
      // ignore non-fatal errors from orientation APIs
    }

    // Small debounce for AUTOROTATE to avoid transient inversion when user quickly toggles
    if (state === "AUTOROTATE") {
      const debounceMs = 120;
      await new Promise((res) => setTimeout(res, debounceMs));
      if (requestIdRef.current !== myRequestId) {
        // a newer request superseded this one; bail out
        setIsSetting(false);
        isSettingRef.current = false;
        return;
      }
    }

    try {
      const writable = await canWrite();
      if (!writable) {
        setIsSetting(false);
        isSettingRef.current = false;
        return;
      }

      await setRotationState(state);

      // Poll for the real system state (some devices take a moment to apply)
      const maxAttempts = 10;
      const delayMs = 120;
      let attempt = 0;
      let actual: RotationState | null = null;
      while (attempt < maxAttempts) {
        try {
          actual = await getRotationState();
          if (actual === state) break;
        } catch (e) {
          console.warn("polling getRotationState error:", e);
          // ignore and retry
        }
        await new Promise((r) => setTimeout(r, delayMs));
        attempt++;
      }

      // If polling didn't detect the requested state, read once more
      if (actual == null) {
        try {
          actual = await getRotationState();
        } catch (e) {
          console.warn("final getRotationState error:", e);
          actual = null;
        }
      }

      // Only apply results if this is the latest request
      if (requestIdRef.current === myRequestId) {
        if (actual) {
          setCurrent(actual);
          await applyAppOrientation(actual);
        } else {
          // fallback: apply requested state to app orientation
          await applyAppOrientation(state);
        }
      } else {
        // A newer request superseded this one; do nothing
      }
    } catch (e) {
      console.warn(e);
    } finally {
      setIsSetting(false);
      isSettingRef.current = false;
    }
  };

  const requestPermission = () => {
    if (Platform.OS !== "android") return;
    requestWritePermission();
  };

  return {
    current,
    writePermission,
    isSetting,
    setState,
    requestPermission,
  } as const;
}
