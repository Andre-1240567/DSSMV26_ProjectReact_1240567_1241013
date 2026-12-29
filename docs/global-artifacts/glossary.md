# Glossário de Termos e Conceitos — CineTrackReact

Este glossário estabelece a terminologia oficial do projeto **CineTrackReact** (*ProjectReact* — Momento 2) em DSSMV (LETI, ISEP), destacando o mapeamento entre os conceitos de engenharia móvel e o ecossistema **React Native + Expo + TypeScript**.

---

## 1. Conceitos do Modelo de Domínio (Domain Concepts)

| Termo (Inglês) | Designação em Português | Definição e Papel no Sistema |
| :--- | :--- | :--- |
| **User** | Utilizador | Conta autenticada no Firebase Authentication (`uid`, `name`, `email`, `registrationDate`). |
| **MovieList** | Lista de Filmes | Coleção personalizada criada pelo utilizador no Cloud Firestore (ex.: "Favoritos", "Para Ver"). |
| **SavedMovie** | Filme Guardado | Referência a um filme numa lista pessoal, indexada ao `tmdbId`, com `WatchStatus` e `Rating` opcional. |
| **WatchStatus** | Estado de Visualização | Enumeração do progresso de consumo: `PLAN_TO_WATCH`, `WATCHING`, `WATCHED`, `FAVORITE`. |
| **Rating** | Avaliação / Crítica | Classificação quantitativa no intervalo $[1.0, 5.0]$ estrelas com comentário textual opcional. |
| **SavedMovieSortOption** | Critério de Ordenação | Enumeração: `TITLE_ASC`, `TITLE_DESC`, `RATING_DESC`, `RATING_ASC`, `YEAR_DESC`, `YEAR_ASC`, `DATE_ADDED_DESC`. |
| **SavedMovieFilterSorter** | Utilitário de Filtragem/Ordenação | Módulo TypeScript puro responsável por filtrar por estado/texto e ordenar coleções sem bloquear a rede. |
| **WatchProvider** | Fornecedor de Streaming | Plataforma de distribuição licenciada na região configurada (Netflix, HBO Max, Disney+, Prime Video, Apple TV+). |
| **Cinema** | Sala de Cinema / POI | Ponto de interesse geográfico obtido da Foursquare Places API (`fsqId`, `name`, coordenadas, morada, distância). |
| **UserPreferences** | Preferências do Utilizador | Definições locais persistidas em `AsyncStorage` (raio de cinemas, região, nota mínima, ano mínimo, streaming, sensibilidade de shake, tema). |

---

## 2. Arquitetura React Native, Expo & Navegação

| Termo | Equivalente Android (M1) | Definição Técnica em React Native (M2) |
| :--- | :--- | :--- |
| **MVC em React Native** | `model/` + `XML` + `Activity` | **Model:** `src/types/` e `src/models/` (TypeScript puro).<br>**View:** `src/components/` + JSX (`StyleSheet`).<br>**Controller:** `src/hooks/`, `src/contexts/` e `src/screens/`. |
| **React Navigation** | `Intent` + `BottomNavigationView` | Biblioteca de navegação declarativa (`NativeStackNavigator` para fluxos hierárquicos e `BottomTabNavigator` para os separadores principais). |
| **Context API (`AuthContext`, `PreferencesContext`)** | Singletons + `FirebaseAuth` / `SharedPrefManager` | Mecanismo nativo do React para injeção e partilha reativa de estado global (utilizador autenticado, preferências e tema) entre ecrãs. |
| **Custom Hooks (`useLocation`, `useShakeDetector`)** | Classes helper + lifecycle (`onResume`/`onPause`) | Funções `use*` que encapsulam efeitos colaterais, permissões e subscrições de hardware com limpeza automática no *unmount* ou perda de foco (`useFocusEffect`). |
| **`FlatList`** | `RecyclerView` + `Adapter` + `ViewHolder` | Componente nativo virtualizado do React Native que recicla células visuais para renderização fluida de listas extensas. |
| **`AsyncStorage`** | `SharedPreferences.apply()` | API assíncrona (`Promise`-based) de persistência chave-valor persistente entre sessões sem bloquear a JS Thread. |
| **`Linking.openURL()`** | *Implicit Intent* (`ACTION_VIEW`) | API do React Native para abrir URLs externos ou deep links nativos (ex.: `vnd.youtube:` ou coordenadas geográficas no Google Maps) com suporte a fallback web. |
| **`Share.share()`** | `Intent.ACTION_SEND` + `createChooser()` | API nativa multiplataforma do React Native para invocar a folha de partilha do sistema operativo (Android Share Sheet / iOS UIActivityViewController). |

---

## 3. Serviços Externos, Sensores e Qualidade

| Termo | Definição Técnica |
| :--- | :--- |
| **Firebase JS SDK** | Cliente oficial JavaScript para `firebase/auth` e `firebase/firestore`, partilhando o mesmo backend Cloud do *ProjectDroid*. |
| **TMDB API v3** | API REST para pesquisa de filmes, provedores de streaming (`/watch/providers`), trailers (`/videos`), Discover e *Guest Rating* (`POST`/`DELETE`). |
| **Foursquare Places API** | Pesquisa geoespacial de salas de cinema (categoria *Movie Theater*, `fsq_category_ids=4bf58dd8d48988d17f941735`) autenticada via Bearer Token e cabeçalho `X-Places-Api-Version`. |
| **`expo-location`** | Módulo Expo para pedido de permissões em tempo de execução (`requestForegroundPermissionsAsync`) e leitura de coordenadas GPS (`getCurrentPositionAsync`). |
| **`expo-sensors` (`Accelerometer`)** | Módulo Expo para leitura contínua dos eixos $(x, y, z)$ da aceleração em múltiplos de $g$ ($g_0 \approx 9.81\text{ m/s}^2$) com deteção multi-pico e cooldown. |
| **`expo-haptics`** | Módulo Expo que fornece feedback tátil nativo ao reconhecer o gesto *Shake to Suggest*. |
| **Mapa Interativo (Leaflet / OpenStreetMap)** | Página Leaflet com mosaicos OpenStreetMap apresentada numa `react-native-webview`, com marcador do utilizador, circunferência do raio de pesquisa e marcadores clicáveis dos cinemas. Não precisa de chave Google Maps, por isso funciona no Expo Go e num APK próprio. |
| **Jest & TypeScript (`tsc --noEmit`)** | Validação estática de tipos (`strict: true`) e testes unitários à camada pura de domínio (`src/models/`). |
