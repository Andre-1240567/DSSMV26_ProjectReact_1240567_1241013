# US9: [Epic: CRUD] Filtragem e Ordenação da Coleção Local

**Responsável:** André Pereira Moreira (`1240567`) — Issue #9  

## 1. Descrição da User Story
Como utilizador autenticado no **CineTrackReact**, pretendo filtrar os filmes de uma lista por estado de visualização (`WatchStatus`: *Plan to Watch*, *Watching*, *Watched*, *Favorite*) e pesquisa textual, bem como ordená-los por título, nota atribuída ou ano de lançamento em memória ($0\text{ ms}$, sem pedidos redundantes à rede), para consultar rapidamente o meu catálogo.

---

## 2. Critérios de Aceitação (Acceptance Criteria)
* **AC01 — Lógica em TypeScript Puro (`src/models/`):** Implementação da classe/módulo puro `SavedMovieFilterSorter` e enum `SavedMovieSortOption` (`TITLE_ASC`, `TITLE_DESC`, `RATING_DESC`, `RATING_ASC`, `YEAR_DESC`, `YEAR_ASC`, `DATE_ADDED_DESC`) sem qualquer importação de `react-native`.
* **AC02 — Filtragem Combinada e Imutável:** `filterAndSort(movies, status, query, sortOption)` devolve sempre um novo array filtrado/ordenado preservando o array original vindo do Firestore. Filmes sem avaliação são colocados no final ao ordenar por nota.
* **AC03 — Reatividade na UI (`useMemo`):** Na `ListDetailsScreen`, o cálculo usa `useMemo` para atualizar a `FlatList` instantaneamente ao clicar nos chips de `WatchStatus`, alterar a barra de pesquisa ou escolher um critério de ordenação.
* **AC04 — Contadores e Estado Vazio:** Mostrar contagem dinâmica (ex.: *"3 de 10 filmes"*) e mensagem dedicada quando nenhum filme corresponder aos filtros.
* **AC05 — Cobertura de Testes Unitários (Jest):** Testes unitários em `src/models/__tests__/SavedMovieFilterSorter.test.ts` cobrindo ordenações, pesquisa case-insensitive, listas vazias e empates.

---

## 3. Diagramas UML (UCD, SSD & SD)

### 3.1. Diagrama de Caso de Uso Dedicado (UCD)
Ficheiro PlantUML: [`puml/ucd_us9.puml`](puml/ucd_us9.puml)

![UCD US9](svg/ucd_us9.svg)

### 3.2. Diagrama de Sequência de Sistema (SSD)
Ficheiro PlantUML: [`puml/ssd_us9_filter_sort.puml`](puml/ssd_us9_filter_sort.puml)

![SSD US9](svg/ssd_us9_filter_sort.svg)

### 3.3. Diagrama de Sequência de Realização (SD)
Ficheiro PlantUML: [`puml/sd_us9_filter_sort.puml`](puml/sd_us9_filter_sort.puml)

![SD US9](svg/sd_us9_filter_sort.svg)

---

## 4. Mapeamento Arquitetural (MVC)
* **Model:** `SavedMovie`, `WatchStatus`, `SavedMovieSortOption` (`src/types/index.ts`), `SavedMovieFilterSorter` (`src/models/`).
* **View:** Barra de pesquisa, `WatchStatus` Filter Chips e seletor de ordenação em `ListDetailsScreen.tsx`.
* **Controller:** Estado local (`searchQuery`, `selectedStatus`, `sortOption`) + `useMemo` em `ListDetailsScreen.tsx`.
* **Tests:** `src/models/__tests__/SavedMovieFilterSorter.test.ts`.
