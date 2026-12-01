# US7: [Epic: Auth] Gestão de Perfil do Utilizador e Logout

**Responsável:** André Pereira Moreira (`1240567`) — Issue #7  

## 1. Descrição da User Story
Como utilizador autenticado no **CineTrackReact**, pretendo aceder ao ecrã de Perfil para consultar os metadados da minha conta (nome, email, UID Firebase, data de criação), visualizar estatísticas das minhas coleções/filmes e terminar a sessão de forma segura com limpeza automática do estado de navegação.

---

## 2. Critérios de Aceitação (Acceptance Criteria)
* **AC01 — Dados da Conta Firebase:** Apresentar no `ProfileScreen` o nome, email, Firebase UID e data de criação obtidos do `AuthContext`.
* **AC02 — Estatísticas de Coleção (`UserMovieStats`):** Consultar o Cloud Firestore para calcular o número de listas e métricas globais (filmes vistos, por ver, favoritos e média de avaliações) através da função pura `UserMovieStats.calculate()`.
* **AC03 — Confirmação e Logout Seguro:** Ao clicar em "Terminar Sessão", apresentar um `Alert.alert` de confirmação. Ao confirmar, invocar `signOut(auth)` via `AuthService`.
* **AC04 — Limpeza Reativa da Pilha de Navegação:** Com `user === null` no `AuthContext`, o `RootNavigator` desmonta o `MainStack` e monta automaticamente o `AuthStack` (`LoginScreen`), impedindo o regresso a ecrãs privados pelo botão *Back*.

---

## 3. Diagramas UML (UCD, SSD & SD)

### 3.1. Diagrama de Caso de Uso Dedicado (UCD)
Ficheiro PlantUML: [`puml/ucd_us7.puml`](puml/ucd_us7.puml)

![UCD US7](svg/ucd_us7.svg)

### 3.2. Diagrama de Sequência de Sistema (SSD)
Ficheiro PlantUML: [`puml/ssd_us7_profile_logout.puml`](puml/ssd_us7_profile_logout.puml)

![SSD US7](svg/ssd_us7_profile_logout.svg)

### 3.3. Diagrama de Sequência de Realização (SD)
Ficheiro PlantUML: [`puml/sd_us7_profile_logout.puml`](puml/sd_us7_profile_logout.puml)

![SD US7](svg/sd_us7_profile_logout.svg)

---

## 4. Mapeamento Arquitetural (MVC)
* **Model:** `User`, `MovieList` (`src/types/index.ts`), `UserMovieStats` (`src/models/`).
* **API / Service:** `src/api/authService.ts` e `src/api/firestoreService.ts`.
* **View:** `ProfileScreen.tsx` e componentes de métricas em `src/components/`.
* **Controller:** `AuthContext.tsx` e `RootNavigator.tsx`.
