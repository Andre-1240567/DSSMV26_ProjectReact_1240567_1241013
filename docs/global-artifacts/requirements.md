# Engenharia de Requisitos e Casos de Uso — CineTrackReact

## 1. Engenharia de Requisitos

A especificação de requisitos do **CineTrackReact** (*ProjectReact* — Momento 2) estrutura-se em **11 Requisitos Funcionais (RF)** mapeados diretamente para *Issues* do GitHub e num conjunto estrito de **Requisitos Não-Funcionais (RNF)** alinhados com os princípios de engenharia de software móvel multiplataforma em **React Native + Expo + TypeScript**.

### 1.1. Requisitos Funcionais (RF)

| ID | Designação | Issue | Responsável | Descrição | Prioridade |
| :--- | :--- | :---: | :--- | :--- | :--- |
| **RF01** | Registar e Autenticar Utilizador | #1 | André | Permitir a criação de conta e início de sessão via email/password com Firebase Auth (JS SDK). | Must Have |
| **RF02** | Criar e Gerir Listas de Filmes | #2 | André | Permitir ao utilizador criar, consultar, editar e eliminar coleções personalizadas no Cloud Firestore. | Must Have |
| **RF03** | Adicionar Filmes e Submeter Avaliações | #3 | André | Associar filmes a listas e registar classificações ($[1.0, 5.0]$ estrelas) com comentário, além de sincronização de Guest Rating na API TMDB (`POST`/`DELETE`). | Must Have |
| **RF04** | Pesquisa de Filmes e Provedores de Streaming | #4 | Afonso | Pesquisar filmes via TMDB API (`/search/movie`) e exibir fornecedores de streaming por região (`/watch/providers`). | Must Have |
| **RF05** | Localizar Cinemas Próximos | #5 | Afonso | Mapear salas de cinema num raio geográfico através de `expo-location` (GPS) e da Foursquare Places API, com mapa interativo e lista sincronizada. | Should Have |
| **RF06** | Sugestão Aleatória (*Shake to Suggest*) | #6 | Afonso | Recomendar um filme aleatório filtrado (TMDB Discover) quando o dispositivo for agitado fisicamente (`expo-sensors` Accelerometer + `expo-haptics`). | Should Have |
| **RF07** | Gestão de Perfil e Logout | #7 | André | Consultar dados da conta autenticada, estatísticas de coleção e terminar sessão com limpeza segura do estado/navegação. | Must Have |
| **RF08** | Guardar Preferências Locais | #8 | Afonso | Persistir localmente as preferências de utilizador (raio de cinemas, país, nota mínima, ano mínimo, provedores de streaming, sensibilidade do acelerómetro e tema) em `AsyncStorage`. | Should Have |
| **RF09** | Filtragem e Ordenação da Coleção | #9 | André | Ordenar por título/nota/ano e filtrar por estado de visualização e pesquisa textual na camada de domínio pura em TypeScript. | Should Have |
| **RF10** | Visualização de Trailers Oficiais | #10 | Afonso | Obter a chave de vídeo do YouTube via TMDB (`/videos`) e abrir o trailer no YouTube com fallback web via `Linking.openURL`. | Could Have |
| **RF11** | Partilha Externa de Filmes | #11 | André | Formatar ficha de filme no domínio puro e partilhar para apps externas através da API nativa `Share.share()`. | Could Have |

---

### 1.2. Requisitos Não-Funcionais (RNF)

* **RNF01 — Padrão Arquitetural MVC Adaptado a React Native:** O sistema mantém rigorosa separação entre **Model** (`src/types/`, `src/models/` — entidades puras, regras de validação, formatadores e ordenadores), **View** (`src/components/` e blocos JSX estilizados com `StyleSheet` e tokens em `src/constants/theme.ts`) e **Controller** (`src/hooks/`, `src/contexts/` e ecrãs em `src/screens/`).
* **RNF02 — Pureza e Tipagem Estrita em TypeScript (`strict: true`):** O código da camada de domínio (`src/types/` e `src/models/`) é escrito em **TypeScript puro**, totalmente desacoplado de bibliotecas nativas (`react-native`, `expo-*`), permitindo execução direta em testes unitários automatizados (Jest).
* **RNF03 — Design Responsivo e Temas:** Os layouts recorrem a Flexbox, dimensões proporcionais baseadas em unidades independentes de densidade do React Native, `SafeAreaView` (`react-native-safe-area-context`) e tokens centralizados em `src/constants/theme.ts` com suporte a Dark/Light mode.
* **RNF04 — Não-Bloqueio da JS/UI Thread (Concorrência Assíncrona):** Todas as chamadas REST (`fetch` / `axios`), operações do Firebase (`async/await`, `onSnapshot`) e leituras/escritas de `AsyncStorage` são estritamente assíncronas, utilizando estados de carregamento (`isLoading`) e cancelamento/debounce para manter 60 FPS na interface.
* **RNF05 — Persistência Assíncrona e Gestão de Sensores:** A persistência local usa `@react-native-async-storage/async-storage` sem bloquear a renderização. Sensores de hardware (`Accelerometer` via `expo-sensors`) devem ser subscritos apenas quando o ecrã está focado (`useFocusEffect` / `AppState`) e removidos no cleanup (`subscription.remove()`), preservando bateria.
* **RNF06 — Segurança de Credenciais e Tolerância a Falhas:** Chaves de API (`EXPO_PUBLIC_TMDB_API_KEY`, `EXPO_PUBLIC_FOURSQUARE_API_KEY`, configuração Firebase) são injetadas via variáveis de ambiente (`.env` ignorado pelo Git, documentado em `.env.example`). Falhas de rede, GPS ou permissões negadas são tratadas defensivamente com feedback visual claro sem encerramento da aplicação.

---

## 2. Diagrama Global de Casos de Uso

Ficheiro PlantUML: [`puml/ucd.puml`](puml/ucd.puml)

![Diagrama Global de Casos de Uso](svg/ucd.svg)

---

## 3. Fluxo Global de Navegação (React Navigation)

Ficheiro PlantUML: [`puml/ui_flow.puml`](puml/ui_flow.puml)

![Fluxo de Navegação e Ecrãs](svg/ui_flow.svg)
