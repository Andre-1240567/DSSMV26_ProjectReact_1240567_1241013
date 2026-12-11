import React, { RefObject, useEffect } from 'react';
import { StyleSheet } from 'react-native';
import MapView, { Circle, Marker, Region } from 'react-native-maps';
import { useAppTheme } from '../contexts/PreferencesContext';
import { Coordinates, formatDistance } from '../models/FoursquareMapper';
import { Cinema } from '../types';

interface CinemaMapProps {
  mapRef: RefObject<MapView | null>;
  center: Coordinates;
  radiusKm: number;
  cinemas: Cinema[];
  selectedId: string | null;
  onSelect: (cinema: Cinema) => void;
}

const KM_PER_LATITUDE_DEGREE = 111;

/** Region that fits the search circle with a small margin. */
export function regionForRadius(center: Coordinates, radiusKm: number): Region {
  const delta = (radiusKm * 2.4) / KM_PER_LATITUDE_DEGREE;
  return { ...center, latitudeDelta: delta, longitudeDelta: delta };
}

/**
 * Interactive map with the user's position, the search radius and one pin per cinema (US5 AC04).
 */
export function CinemaMap({ mapRef, center, radiusKm, cinemas, selectedId, onSelect }: CinemaMapProps) {
  const theme = useAppTheme();

  // Re-frame the map when the position or the radius preference changes.
  useEffect(() => {
    mapRef.current?.animateToRegion(regionForRadius(center, radiusKm), 400);
  }, [mapRef, center, radiusKm]);

  return (
    <MapView
      ref={mapRef}
      style={StyleSheet.absoluteFill}
      initialRegion={regionForRadius(center, radiusKm)}
      showsUserLocation
      showsMyLocationButton={false}
      toolbarEnabled={false}
    >
      <Marker coordinate={center} title="Está aqui" pinColor="blue" />
      <Circle
        center={center}
        radius={radiusKm * 1000}
        strokeColor="rgba(33, 150, 243, 0.8)"
        fillColor="rgba(33, 150, 243, 0.12)"
        strokeWidth={2}
      />
      {cinemas.map((cinema) => (
        <Marker
          // Android does not repaint pinColor changes, so the key forces a new marker on selection.
          key={`${cinema.id}-${cinema.id === selectedId}`}
          coordinate={{ latitude: cinema.latitude, longitude: cinema.longitude }}
          title={cinema.name}
          description={
            cinema.distanceMeters !== undefined
              ? `${formatDistance(cinema.distanceMeters)}, ${cinema.address}`
              : cinema.address
          }
          pinColor={cinema.id === selectedId ? theme.primary : theme.secondary}
          onPress={() => onSelect(cinema)}
        />
      ))}
    </MapView>
  );
}
