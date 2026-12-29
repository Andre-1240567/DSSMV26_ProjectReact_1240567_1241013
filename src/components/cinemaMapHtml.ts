/**
 * HTML page rendered inside the WebView of CinemaMap (US5 AC04).
 * Leaflet draws OpenStreetMap tiles, so no Google Maps API key is needed on Android.
 *
 * React Native -> page: window.cinetrackRender(data) and window.cinetrackFocus(lat, lng).
 * Page -> React Native: { type: 'ready' } once loaded, { type: 'select', id } on a marker tap.
 */
export const CINEMA_MAP_HTML = `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no" />
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"
  integrity="sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY=" crossorigin="" />
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"
  integrity="sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo=" crossorigin=""></script>
<style>
  html, body, #map { height: 100%; margin: 0; padding: 0; }
  .popup-name { font-weight: 700; margin-bottom: 2px; }
</style>
</head>
<body>
<div id="map"></div>
<script>
  function send(message) {
    window.ReactNativeWebView.postMessage(JSON.stringify(message));
  }

  var map = L.map('map', { zoomControl: false });
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; OpenStreetMap contributors'
  }).addTo(map);

  var userLayer = L.layerGroup().addTo(map);
  var cinemaLayer = L.layerGroup().addTo(map);
  var lastFrame = '';

  // Popup content built with textContent, so place names are never parsed as HTML.
  function popupFor(cinema) {
    var box = document.createElement('div');
    var name = document.createElement('div');
    name.className = 'popup-name';
    name.textContent = cinema.name;
    var details = document.createElement('div');
    details.textContent = cinema.details;
    box.appendChild(name);
    box.appendChild(details);
    return box;
  }

  window.cinetrackRender = function (data) {
    userLayer.clearLayers();
    cinemaLayer.clearLayers();

    var center = [data.center.latitude, data.center.longitude];

    // Re-frame only when the position or the radius changes, not on every selection.
    // The view is set before drawing, because Leaflet cannot place layers on a map without one.
    var frame = center.join(',') + ',' + data.radiusKm;
    if (frame !== lastFrame) {
      lastFrame = frame;
      map.fitBounds(L.latLng(center).toBounds(data.radiusKm * 2000), { padding: [12, 12] });
    }

    L.circle(center, {
      radius: data.radiusKm * 1000,
      color: 'rgba(33, 150, 243, 0.8)',
      fillColor: 'rgba(33, 150, 243, 0.12)',
      fillOpacity: 1,
      weight: 2
    }).addTo(userLayer);
    L.circleMarker(center, {
      radius: 8, color: '#FFFFFF', weight: 3, fillColor: '#2196F3', fillOpacity: 1
    }).bindPopup('Está aqui').addTo(userLayer);

    data.cinemas.forEach(function (cinema) {
      var selected = cinema.id === data.selectedId;
      L.circleMarker([cinema.latitude, cinema.longitude], {
        radius: selected ? 11 : 8,
        color: '#FFFFFF',
        weight: 2,
        fillColor: selected ? data.colors.selected : data.colors.marker,
        fillOpacity: 1
      })
        .bindPopup(popupFor(cinema))
        .on('click', function () { send({ type: 'select', id: cinema.id }); })
        .addTo(cinemaLayer);
    });
  };

  window.cinetrackFocus = function (latitude, longitude) {
    map.flyTo([latitude, longitude], 16, { duration: 0.4 });
  };

  send({ type: 'ready' });
</script>
</body>
</html>`;
