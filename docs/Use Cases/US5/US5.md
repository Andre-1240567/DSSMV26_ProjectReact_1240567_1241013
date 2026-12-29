# US5: [Epic: Mapas] Localizar Salas de Cinema Próximas (GPS + Foursquare)

**Responsável:** Afonso Martins Sobreiro (`1241013`) — Issue #5  

## 1. Descrição da User Story
Como utilizador do **CineTrackReact**, pretendo localizar salas de cinema próximas da minha posição geográfica atual usando o **GPS do dispositivo (`expo-location`)** e a **Foursquare Places API**, visualizando os resultados num **mapa interativo** (com circunferência de raio configurável e marcadores clicáveis) e numa **lista ordenada por distância**, podendo alternar o modo de visualização (`Both`, `Map`, `List`) e abrir direções de navegação GPS externas.

---

## 2. Critérios de Aceitação (Acceptance Criteria)
* **AC01 — Permissões de Localização em Runtime (`expo-location`):** Solicitar permissão em primeiro plano com `Location.requestForegroundPermissionsAsync()`. Se negada, apresentar ecrã explicativo com botão para tentar novamente ou abrir definições (`Linking.openSettings()`), sem bloquear a app.
* **AC02 — Leitura de Coordenadas GPS:** Obter latitude e longitude via `Location.getCurrentPositionAsync()` encapsulado no custom hook `useLocation.ts`.
* **AC03 — Integração REST com Foursquare Places API:** Consultar `GET https://places-api.foursquare.com/places/search` (`fsq_category_ids=4bf58dd8d48988d17f941735`, categoria *Movie Theater* da API atual, equivalente ao antigo `categories=10024`; `ll=lat,lon`, `radius=cinemaRadiusKm * 1000`, `sort=DISTANCE`, `limit=20`) com cabeçalho `Authorization: Bearer <EXPO_PUBLIC_FOURSQUARE_API_KEY>` e `X-Places-Api-Version: 2025-06-17`.
* **AC04 — Mapa Interativo OpenStreetMap (Leaflet numa `react-native-webview`, sem chave Google Maps):**
  * Centrar nas coordenadas GPS do utilizador;
  * Desenhar marcador de utilizador + circunferência translúcida azul correspondente ao raio das preferências;
  * Mostrar marcadores clicáveis para cada cinema encontrado.
* **AC05 — Modos de Visualização (`Both` / `Map` / `List`) e Sincronização:** Alternar entre vista dividida (Mapa + `FlatList`), mapa completo ou lista completa. Clicar num cinema na lista centra o mapa no respetivo marcador.
* **AC06 — Direções Externas via `Linking.openURL()`:** O botão "Direções" abre a app nativa de mapas (`geo:lat,lng?q=...` no Android / `maps://` no iOS, com fallback automático para `https://www.google.com/maps/search/?api=1&query=lat,lng`).

---

## 3. Diagramas UML (UCD, SSD & SD)

### 3.1. Diagrama de Caso de Uso Dedicado (UCD)
Ficheiro PlantUML: [`puml/ucd_us5.puml`](puml/ucd_us5.puml)

![UCD US5](svg/ucd_us5.svg)

### 3.2. Diagrama de Sequência de Sistema (SSD)
Ficheiro PlantUML: [`puml/ssd_us5_nearby_cinemas.puml`](puml/ssd_us5_nearby_cinemas.puml)

![SSD US5](svg/ssd_us5_nearby_cinemas.svg)

### 3.3. Diagrama de Sequência de Realização (SD)
Ficheiro PlantUML: [`puml/sd_us5_nearby_cinemas.puml`](puml/sd_us5_nearby_cinemas.puml)

![SD US5](svg/sd_us5_nearby_cinemas.svg)

---

## 4. Mapeamento Arquitetural (MVC)
* **Model:** `Cinema` (`src/types/index.ts`), `UserPreferences`.
* **API / Service:** `src/api/foursquareService.ts`.
* **Hardware Hook (Controller):** `src/hooks/useLocation.ts` (`expo-location`).
* **View:** `CinemasScreen.tsx`, `CinemaMap.tsx`, `CinemaCard.tsx`.
