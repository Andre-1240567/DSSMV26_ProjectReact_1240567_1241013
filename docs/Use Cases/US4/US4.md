# US4: [Epic: API] Pesquisa de Filmes e Provedores de Streaming (TMDB)

**Responsável:** Afonso Martins Sobreiro (`1241013`) — Issue #4  

## 1. Descrição da User Story
Como utilizador do **CineTrackReact**, pretendo pesquisar filmes pelo título através da API REST do **The Movie Database (TMDB)** e consultar os metadados completos (poster, sinopse, ano, classificação) bem como as plataformas de streaming disponíveis em Portugal (ou na região configurada nas preferências), para decidir facilmente onde assistir a um filme.

---

## 2. Critérios de Aceitação (Acceptance Criteria)
* **AC01 — Cliente REST Assíncrono (`tmdbService.ts`):** Pedidos aos endpoints `/3/search/movie`, `/3/movie/{id}` e `/3/movie/{id}/watch/providers` executados assincronamente com `fetch`/`async-await` e tipagem estrita TypeScript.
* **AC02 — Segurança de Credenciais (RNF06):** A chave de API do TMDB é lida via `process.env.EXPO_PUBLIC_TMDB_API_KEY` (configurada em `.env`), nunca exposta em código rígido commitado no Git.
* **AC03 — Pesquisa com Debounce & Cancelamento:** A barra de pesquisa na `SearchScreen` aplica *debounce* ($\approx 400\text{ ms}$) ou submissão explícita, exibindo `ActivityIndicator` durante a consulta sem bloquear a UI.
* **AC04 — Listagem Otimizada (`FlatList`):** Resultados renderizados em `FlatList` com `Image` da CDN TMDB (`https://image.tmdb.org/t/p/w500/...`) e placeholder defensivo quando `posterPath === null`.
* **AC05 — Provedores de Streaming por Região:** No `MovieDetailsScreen`, os provedores da região configurada em `PreferencesContext` (omissão `"PT"`) são mapeados para `WatchProvider[]` com distinção de tipo (`flatrate`, `rent`, `buy`).
* **AC06 — Tolerância a Falhas:** Mensagens informativas para termos vazios, ausência de resultados, ausência de streaming na região ou erros de rede.

---

## 3. Diagramas UML (UCD, SSD & SD)

### 3.1. Diagrama de Caso de Uso Dedicado (UCD)
Ficheiro PlantUML: [`puml/ucd_us4.puml`](puml/ucd_us4.puml)

![UCD US4](svg/ucd_us4.svg)

### 3.2. Diagrama de Sequência de Sistema (SSD)
Ficheiro PlantUML: [`puml/ssd_us4_search_tmdb.puml`](puml/ssd_us4_search_tmdb.puml)

![SSD US4](svg/ssd_us4_search_tmdb.svg)

### 3.3. Diagrama de Sequência de Realização (SD)
Ficheiro PlantUML: [`puml/sd_us4_search_tmdb.puml`](puml/sd_us4_search_tmdb.puml)

![SD US4](svg/sd_us4_search_tmdb.svg)

---

## 4. Mapeamento Arquitetural (MVC)
* **Model:** `Movie`, `WatchProvider` (`src/types/index.ts`).
* **API / Service:** `src/api/tmdbService.ts`.
* **View:** `SearchScreen.tsx`, `MovieDetailsScreen.tsx`, `MovieCard.tsx`, `ProviderBadge.tsx`.
* **Controller:** Estado de pesquisa, debounce e seleção em `SearchScreen.tsx` + `PreferencesContext`.
