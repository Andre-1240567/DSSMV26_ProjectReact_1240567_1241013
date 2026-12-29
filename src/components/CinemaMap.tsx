import React, { RefObject, useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { StyleSheet } from 'react-native';
import { WebView, WebViewMessageEvent } from 'react-native-webview';
import { useAppTheme } from '../contexts/PreferencesContext';
import { Coordinates, formatDistance } from '../models/FoursquareMapper';
import { Cinema } from '../types';
import { CINEMA_MAP_HTML } from './cinemaMapHtml';

/** Imperative actions the screen can call on the map. */
export interface CinemaMapHandle {
  focusCinema: (cinema: Cinema) => void;
}

interface CinemaMapProps {
  mapRef: RefObject<CinemaMapHandle | null>;
  center: Coordinates;
  radiusKm: number;
  cinemas: Cinema[];
  selectedId: string | null;
  onSelect: (cinema: Cinema) => void;
}

/**
 * OpenStreetMap tile servers ask apps to identify themselves through the Referer header,
 * which the WebView sends based on this base URL.
 */
const MAP_BASE_URL = 'https://github.com/Andre-1240567/DSSMV26_ProjectReact_1240567_1241013';

/**
 * Interactive map with the user's position, the search radius and one pin per cinema (US5 AC04).
 * Rendered with Leaflet and OpenStreetMap inside a WebView, so it works in Expo Go and in a
 * standalone APK without a Google Maps API key.
 */
export function CinemaMap({ mapRef, center, radiusKm, cinemas, selectedId, onSelect }: CinemaMapProps) {
  const theme = useAppTheme();
  const webViewRef = useRef<WebView<object>>(null);
  const [isReady, setIsReady] = useState(false);

  useImperativeHandle(mapRef, () => ({
    focusCinema: (cinema) =>
      webViewRef.current?.injectJavaScript(
        `window.cinetrackFocus(${cinema.latitude}, ${cinema.longitude}); true;`
      ),
  }));

  // Redraw the circle and the markers whenever the data or the selection changes.
  useEffect(() => {
    if (!isReady) return;
    const data = {
      center,
      radiusKm,
      selectedId,
      colors: { marker: theme.secondary, selected: theme.primary },
      cinemas: cinemas.map((cinema) => ({
        id: cinema.id,
        name: cinema.name,
        latitude: cinema.latitude,
        longitude: cinema.longitude,
        details:
          cinema.distanceMeters !== undefined
            ? `${formatDistance(cinema.distanceMeters)}, ${cinema.address}`
            : cinema.address,
      })),
    };
    webViewRef.current?.injectJavaScript(`window.cinetrackRender(${JSON.stringify(data)}); true;`);
  }, [isReady, center, radiusKm, cinemas, selectedId, theme]);

  const handleMessage = useCallback(
    (event: WebViewMessageEvent) => {
      let message: { type?: string; id?: string };
      try {
        message = JSON.parse(event.nativeEvent.data);
      } catch {
        return;
      }
      if (message.type === 'ready') {
        setIsReady(true);
      } else if (message.type === 'select') {
        const cinema = cinemas.find((item) => item.id === message.id);
        if (cinema) onSelect(cinema);
      }
    },
    [cinemas, onSelect]
  );

  return (
    // The explicit generic avoids the library's default (undefined), which turns the props into never.
    <WebView<object>
      ref={webViewRef}
      style={StyleSheet.absoluteFill}
      originWhitelist={['*']}
      source={{ html: CINEMA_MAP_HTML, baseUrl: MAP_BASE_URL }}
      onMessage={handleMessage}
      // A reload of the page loses the drawn layers, so wait for a new 'ready' message.
      onLoadStart={() => setIsReady(false)}
      setSupportMultipleWindows={false}
    />
  );
}
