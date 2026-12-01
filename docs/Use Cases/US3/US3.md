# US3: [Epic: CRUD] Adicionar Filmes às Listas e Submeter Avaliações

**Responsável:** André Pereira Moreira (`1240567`) — Issue #3  

## 1. Descrição da User Story
Como utilizador autenticado no **CineTrackReact**, pretendo abrir uma lista personalizada, adicionar filmes (definindo o `WatchStatus`: *Plan to Watch*, *Watching*, *Watched*, *Favorite*), atribuir avaliações de $[1.0, 5.0]$ estrelas com comentário facultativo e remover filmes da lista, com persistência no **Cloud Firestore** e sincronização de **Guest Rating REST** (`POST`/`DELETE`) na API do TMDB.

---

## 2. Critérios de Aceitação (Acceptance Criteria)
* **AC01 — Validação no Domínio Puro:**
  * `SavedMovie` valida título não vazio (`InvalidDataError`).
  * `Rating` valida pontuação estritamente em $[1.0, 5.0]$ (lançando `InvalidRatingError` fora desse intervalo).
* **AC02 — Navegação Contextual:** Tocar numa lista em `ListsScreen` navega para `ListDetailsScreen` passando `{ listId, listName }` via React Navigation (`NativeStackNavigationProp`).
* **AC03 — Listagem Reativa de Filmes (Read):** `ListDetailsScreen` subscreve `users/{userId}/lists/{listId}/movies` no Firestore e renderiza os filmes numa `FlatList` com poster, estado e nota.
* **AC04 — Adição e Avaliação (Create / Rate):** O utilizador pode adicionar filmes a partir da pesquisa (`MovieDetailsScreen`) ou diretamente na lista, escolhendo o `WatchStatus` e submetendo nota ($1.0$ a $5.0$ em passos de $0.5$) + comentário através do `RatingModal`.
* **AC05 — Remoção (Delete):** Cada item permite remover o filme da coleção após confirmação, atualizando o Firestore.
* **AC06 — Mutações REST no TMDB (`POST` e `DELETE`):** Sempre que um filme com `tmdbId > 0` é avaliado ou removido, o `TmdbService` submete de forma assíncrona `POST /3/movie/{id}/rating` (convertendo estrelas $[1..5]$ para escala TMDB $[2..10]$ via Guest Session) ou `DELETE /3/movie/{id}/rating`.

---

## 3. Pré-condições e Pós-condições
* **Pré-condições:** Utilizador autenticado e lista válida selecionada.
* **Pós-condições:** Filme/avaliação persistidos na subcoleção do Firestore e sincronizados com TMDB Guest Session quando aplicável.

---

## 4. Diagramas UML (UCD, SSD & SD)

### 4.1. Diagrama de Caso de Uso Dedicado (UCD)
Ficheiro PlantUML: [`puml/ucd_us3.puml`](puml/ucd_us3.puml)

![UCD US3](svg/ucd_us3.svg)

### 4.2. Diagrama de Sequência de Sistema (SSD)
Ficheiro PlantUML: [`puml/ssd_us3_add_movies_and_ratings.puml`](puml/ssd_us3_add_movies_and_ratings.puml)

![SSD US3](svg/ssd_us3_add_movies_and_ratings.svg)

### 4.3. Diagrama de Sequência de Realização (SD)
Ficheiro PlantUML: [`puml/sd_us3_add_movies_and_ratings.puml`](puml/sd_us3_add_movies_and_ratings.puml)

![SD US3](svg/sd_us3_add_movies_and_ratings.svg)

---

## 5. Mapeamento Arquitetural (MVC)
* **Model:** `SavedMovie`, `Rating`, `WatchStatus` (`src/types/index.ts`), `DomainValidator`, `InvalidDataError`, `InvalidRatingError` (`src/models/`).
* **API / Services:** `src/api/firestoreService.ts` e `src/api/tmdbService.ts` (`createGuestSession`, `submitGuestRating`, `deleteGuestRating`).
* **View:** `ListDetailsScreen.tsx`, `SavedMovieCard.tsx`, `RatingModal.tsx` em `src/components/`.
* **Controller:** `ListDetailsScreen.tsx` e `MovieDetailsScreen.tsx`.
