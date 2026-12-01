# US2: [Epic: CRUD] Criar e Gerir Listas de Filmes (Cloud Firestore)

**Responsável:** André Pereira Moreira (`1240567`) — Issue #2  

## 1. Descrição da User Story
Como utilizador autenticado no **CineTrackReact**, pretendo criar, visualizar em tempo real e eliminar coleções personalizadas de filmes (ex.: "Favoritos", "Para Ver Mais Tarde", "Clássicos"), para que os meus catálogos fiquem persistidos e sincronizados no **Cloud Firestore**.

---

## 2. Critérios de Aceitação (Acceptance Criteria)
* **AC01 — Validação no Domínio Puro:** O nome da lista é validado por `DomainValidator.validateListName(name)` (`src/models/`). Nomes vazios ou só com espaços lançam `InvalidDataError` sem efetuar pedidos ao Firestore.
* **AC02 — Listagem Reativa em Tempo Real (`onSnapshot`):** A `ListsScreen` subscreve `users/{userId}/lists` com `onSnapshot` (via `useEffect` com cleanup automático no *unmount*) e renderiza as listas com `FlatList`.
* **AC03 — Criação de Nova Lista (Create):** Um botão flutuante (`+`) abre um modal (`CreateListModal`) para introdução do nome e gravação assíncrona no Firestore.
* **AC04 — Eliminação com Confirmação (Delete):** Cada cartão de lista dispõe de ação de remoção com `Alert.alert` de confirmação prévia, eliminando o documento no Firestore.
* **AC05 — Estado Vazio (*Empty State*):** Quando o utilizador não possui coleções, `FlatList` (`ListEmptyComponent`) apresenta mensagem amigável convidando à criação da primeira lista.
* **AC06 — Não-Bloqueio da UI Thread:** Todas as operações usam `async/await` e listeners assíncronos sem bloquear animações ou scroll.

---

## 3. Pré-condições e Pós-condições
* **Pré-condições:** Utilizador autenticado no `AuthContext` e ligação à Internet.
* **Pós-condições:** Coleções persistidas em `users/{userId}/lists/{listId}` no Cloud Firestore.

---

## 4. Fluxo Principal e Alternativos
1. Ao abrir `ListsScreen`, o hook subscreve `FirestoreService.subscribeToUserLists(user.userId)`.
2. A lista de coleções é renderizada num `FlatList`.
3. O utilizador toca no botão `+`, escreve o nome da lista e confirma.
4. O sistema valida o nome na camada de domínio, cria o documento no Firestore e o `onSnapshot` atualiza automaticamente a lista no ecrã.
* **FA1 (Eliminar):** O utilizador toca no ícone de apagar, confirma no `Alert.alert` e `FirestoreService.deleteList` remove o documento.
* **E1 (Nome inválido / erro de rede):** Exibição de feedback claro sem fechar a app.

---

## 5. Diagramas UML (UCD, SSD & SD)

### 5.1. Diagrama de Caso de Uso Dedicado (UCD)
Ficheiro PlantUML: [`puml/ucd_us2.puml`](puml/ucd_us2.puml)

![UCD US2](svg/ucd_us2.svg)

### 5.2. Diagrama de Sequência de Sistema (SSD)
Ficheiro PlantUML: [`puml/ssd_us2_manage_lists.puml`](puml/ssd_us2_manage_lists.puml)

![SSD US2](svg/ssd_us2_manage_lists.svg)

### 5.3. Diagrama de Sequência de Realização (SD)
Ficheiro PlantUML: [`puml/sd_us2_manage_lists.puml`](puml/sd_us2_manage_lists.puml)

![SD US2](svg/sd_us2_manage_lists.svg)

---

## 6. Mapeamento Arquitetural (MVC)
* **Model:** `MovieList` (`src/types/index.ts`), `DomainValidator`, `InvalidDataError` (`src/models/`).
* **API / Service:** `src/api/firestoreService.ts`.
* **View:** `ListsScreen.tsx` (`FlatList`), `ListCard.tsx` e `CreateListModal.tsx` em `src/components/`.
* **Controller:** Hooks de subscrição e handlers assíncronos em `src/screens/ListsScreen.tsx`.
