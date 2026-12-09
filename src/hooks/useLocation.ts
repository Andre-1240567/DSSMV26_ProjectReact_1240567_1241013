import { useCallback, useEffect, useState } from 'react';
import * as Location from 'expo-location';
import { Coordinates } from '../models/FoursquareMapper';

export type LocationStatus = 'requesting' | 'granted' | 'denied' | 'error';

/**
 * Foreground GPS position via expo-location (US5 AC01/AC02).
 */
export function useLocation() {
  const [coords, setCoords] = useState<Coordinates | null>(null);
  const [status, setStatus] = useState<LocationStatus>('requesting');
  const [canAskAgain, setCanAskAgain] = useState(true);

  const refreshLocation = useCallback(async () => {
    setStatus('requesting');
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (permission.status !== 'granted') {
        setCanAskAgain(permission.canAskAgain);
        setStatus('denied');
        return;
      }
      const position = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      setCoords({ latitude: position.coords.latitude, longitude: position.coords.longitude });
      setStatus('granted');
    } catch {
      // Typically the device location services (GPS) are turned off.
      setStatus('error');
    }
  }, []);

  useEffect(() => {
    void refreshLocation();
  }, [refreshLocation]);

  return { coords, status, canAskAgain, refreshLocation };
}
