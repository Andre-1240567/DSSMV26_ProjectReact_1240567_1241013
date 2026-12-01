# Plano de Divisão e Gestão de Trabalho em Equipa — CineTrackReact

**Unidade Curricular:** Desenvolvimento de Software e Sistemas Móveis (DSSMV)  
**Curso:** Licenciatura em Engenharia de Telecomunicações e Informática (LETI) — ISEP (2026/27)  
**Equipa (Turma 2DA):**  
* **André Pereira Moreira (`1240567`)** — GitHub: `@Andre-1240567` — Ramo de Trabalho Git: `Andre-1240567`  
* **Afonso Martins Sobreiro (`1241013`)** — GitHub: `@AfonsoSobreiroISEP` — Ramo de Trabalho Git: `afonso-1241013`  

---

## 1. Princípios e Critérios de Gestão Pedagógica

Em conformidade com as normas de avaliação da unidade curricular e as diretrizes do docente responsável (**Prof. Paulo Baltarejo Sousa**):

1. **Equilíbrio Técnico e Domínio Transversal (Factor Individual):**  
   A componente prática aplica a avaliação ponderada da disciplina, exigindo que ambos os elementos da equipa dominem o ecossistema React Native / Expo: ciclo de vida de componentes e hooks (`useEffect`, `useFocusEffect`), gestão de estado global (`Context API`), navegação (`React Navigation` Stack + Bottom Tabs), consumo assíncrono de APIs REST e Firebase JS SDK, armazenamento local (`AsyncStorage`), sensores de hardware (`expo-location`, `expo-sensors`) e APIs de partilha/linking.

2. **Segregação de Ramos Git e Gestão por Issues:**  
   * Cada User Story (US1–US11) corresponde a uma **Issue** no GitHub com critérios de aceitação verificáveis e assignee definido.
   * Cada membro desenvolve na sua respetiva branch (`Andre-1240567` e `afonso-1241013`) ou feature branch dedicada (`feat/usX-...`).
   * A integração no ramo `main` realiza-se via Pull Request após verificação de compilação TypeScript (`npx tsc --noEmit`), validação funcional no Expo Go e execução dos testes unitários.

3. **Metodologia *Documentation-First*:**  
   Nenhuma User Story é implementada sem especificação formalizada em `docs/Use Cases/USx/` (critérios de aceitação, fluxos de eventos, mapeamento MVC e diagramas PlantUML/SVG).

---

## 2. Matriz Geral de Atribuição das 11 User Stories

| ID | User Story | Issue | Responsável | Módulos e Componentes React Native |
| :--- | :--- | :---: | :--- | :--- |
| **US1** | [Auth] Registar e Autenticar Utilizador | #1 | **André** | Firebase Auth (`firebase/auth`), `AuthContext`, `LoginScreen`, `RegisterScreen`. |
| **US2** | [CRUD] Criar e Gerir Listas de Filmes | #2 | **André** | Cloud Firestore CRUD (`firestoreService.ts`), `ListsScreen`, `FlatList`, modal de criação/remoção. |
| **US3** | [CRUD] Adicionar Filmes e Avaliações | #3 | **André** | Firestore + TMDB Guest Rating (`POST`/`DELETE`), `ListDetailsScreen`, `RatingModal`, validação $[1.0, 5.0]$. |
| **US4** | [API] Pesquisa TMDB e Streaming Providers | #4 | **Afonso** | `tmdbService.ts` (`/search/movie`, `/watch/providers`), `SearchScreen`, `MovieDetailsScreen`, `MovieCard`. |
| **US5** | [Mapas] Cinemas Próximos (GPS + Mapas) | #5 | **Afonso** | `useLocation` (`expo-location`), `foursquareService.ts`, mapa interativo + lista sincronizada, `Linking.openURL`. |
| **US6** | [Hardware] Sugestão ao Agitar (Acelerómetro) | #6 | **Afonso** | `useShakeDetector` (`expo-sensors` Accelerometer), limiar configurável, `expo-haptics`, cache TMDB Discover. |
| **US7** | [Auth] Gestão de Perfil e Logout | #7 | **André** | `ProfileScreen`, `signOut()`, estatísticas `UserMovieStats`, reset de navegação via `AuthContext`. |
| **US8** | [Persistence] Preferências Locais | #8 | **Afonso** | `preferencesStorage.ts` (`AsyncStorage`), `PreferencesContext`, `UserPreferences` model, UI de definições. |
| **US9** | [CRUD] Filtragem e Ordenação Local | #9 | **André** | `SavedMovieFilterSorter` em TypeScript puro, barra de pesquisa e chips de `WatchStatus` reativos. |
| **US10** | [API] Visualização de Trailers Oficiais | #10 | **Afonso** | Endpoint `/videos` do TMDB, `Linking.openURL` (`vnd.youtube:` com fallback web `https://youtube.com/...`). |
| **US11** | [Social] Partilha Externa de Fichas | #11 | **André** | `MovieShareFormatter` em TypeScript puro + API nativa `Share.share()`. |

---

## 3. Detalhe Operacional por Membro da Equipa

### 3.1. André Pereira Moreira (`1240567`) — Branch `Andre-1240567`
**Foco:** Identidade e Sessão (`Firebase Auth`), Persistência Cloud NoSQL (`Cloud Firestore`), Gestão de Coleções e Avaliações, Filtragem em Domínio Puro e Partilha Social.

* **US1 — Registar e Autenticar Utilizador** (Issue #1)
* **US2 — Criar e Gerir Listas de Filmes** (Issue #2)
* **US3 — Adicionar Filmes às Listas e Submeter Avaliações** (Issue #3)
* **US7 — Gestão de Perfil e Terminar Sessão** (Issue #7)
* **US9 — Filtragem e Ordenação da Coleção Local** (Issue #9)
* **US11 — Partilha Externa de Fichas de Filmes** (Issue #11)

### 3.2. Afonso Martins Sobreiro (`1241013`) — Branch `afonso-1241013`
**Foco:** Consumo de APIs REST Externas (`TMDB` e `Foursquare Places`), Persistência Local Assíncrona (`AsyncStorage`), Hardware e Sensores Nativos (`GPS` e `Acelerómetro`), Mapas e Reprodução de Trailers.

* **US8 — Guardar Preferências Locais** (Issue #8)
* **US4 — Pesquisa de Filmes e Provedores de Streaming (TMDB)** (Issue #4)
* **US5 — Localizar Salas de Cinema Próximas (GPS + Foursquare + Mapa)** (Issue #5)
* **US6 — Sugestão Aleatória ao Agitar o Dispositivo (Acelerómetro)** (Issue #6)
* **US10 — Visualização de Trailers Oficiais (YouTube / Linking)** (Issue #10)

---

## 4. Roteiro de Execução em 3 Fases Paralelas

```text
Fase 1 (Fundação de Sessão, Navegação & Descoberta):
   André:  Navegação base + US1 (Firebase Auth) + US7 (Perfil/Logout)
   Afonso: US8 (AsyncStorage + PreferencesContext) + US4 (TMDB Search & Providers)
         ⬇ [Checkpoint 1: Sincronização, Code Review & Merge para main]

Fase 2 (Catálogo Pessoal, Cloud Firestore & Hardware/Sensores):
   André:  US2 (Listas Firestore) + US3 (Filmes, Avaliações Firestore & TMDB Guest Rating)
   Afonso: US5 (GPS + Foursquare + Mapa) + US6 (Acelerómetro Shake + Haptics)
         ⬇ [Checkpoint 2: Sincronização, Code Review & Merge para main]

Fase 3 (Enriquecimento, Filtros & Integrações Externas):
   André:  US9 (Ordenação/Filtros + Testes Unitários) + US11 (Share API + Testes Unitários)
   Afonso: US10 (Trailers YouTube Linking) + Polimento de UI e UX
         ⬇ [Validação Final, Testes E2E no Expo Go & Relatório LNCS]
```

---

## 5. Protocolo de Revisão e Preparação para a Defesa Oral

1. **Revisão Cruzada (*Peer Review*):**  
   Nenhum Pull Request é integrado em `main` sem verificação de tipagem (`npx tsc --noEmit`), passagem dos testes unitários da camada de domínio e revisão mútua do código.
2. **Alinhamento Arquitetural para Defesa:**  
   Antes de cada *merge*, ambos os membros validam:
   * Onde reside a lógica pura de **Model** (`src/types/`, `src/models/`) sem dependência de React Native;
   * Como a **View** (`src/components/`, JSX) permanece desacoplada da lógica de rede;
   * Como os **Controllers** (`src/hooks/`, `src/screens/`) gerem assincronismo, cleanup de listeners e ciclo de vida sem fugas de memória.
