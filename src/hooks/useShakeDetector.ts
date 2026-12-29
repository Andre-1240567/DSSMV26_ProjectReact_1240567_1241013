import { useCallback, useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Accelerometer } from 'expo-sensors';
import * as Haptics from 'expo-haptics';
import { ShakeDetector } from '../models/ShakeDetector';

/** About 16 Hz, the same rate as SENSOR_DELAY_UI in the Android version. */
const UPDATE_INTERVAL_MS = 60;

interface UseShakeDetectorOptions {
  /** Shake threshold in g, from the user's preferences. */
  threshold: number;
  /** When false, shakes are ignored (e.g. while the suggestion modal is open, AC04). */
  enabled: boolean;
  onShake: () => void;
}

/**
 * Accelerometer shake detection (US6 AC01-AC05).
 * The sensor is subscribed only while the screen is focused and the app is in the
 * foreground, and removed immediately on blur or background to save battery.
 */
export function useShakeDetector({ threshold, enabled, onShake }: UseShakeDetectorOptions): void {
  const detectorRef = useRef(new ShakeDetector(threshold));
  const enabledRef = useRef(enabled);
  const onShakeRef = useRef(onShake);
  enabledRef.current = enabled;
  onShakeRef.current = onShake;

  useEffect(() => {
    detectorRef.current.setThreshold(threshold);
  }, [threshold]);

  useFocusEffect(
    useCallback(() => {
      const detector = detectorRef.current;
      let subscription: ReturnType<typeof Accelerometer.addListener> | null = null;

      const start = () => {
        if (subscription) return;
        detector.reset();
        Accelerometer.setUpdateInterval(UPDATE_INTERVAL_MS);
        subscription = Accelerometer.addListener(({ x, y, z }) => {
          if (!detector.onSample(x, y, z, Date.now()) || !enabledRef.current) return;
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => undefined);
          onShakeRef.current();
        });
      };

      const stop = () => {
        subscription?.remove();
        subscription = null;
      };

      // Screens only gain focus in the foreground. AppState.currentState is not trusted here
      // because on Android it can still read 'background' right after a cold start.
      start();
      const appStateSubscription = AppState.addEventListener('change', (state) => {
        if (state === 'active') start();
        else stop();
      });

      return () => {
        appStateSubscription.remove();
        stop();
      };
    }, [])
  );
}
