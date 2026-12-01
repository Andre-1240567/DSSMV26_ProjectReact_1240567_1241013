# US1: [Epic: Auth] Registar e Autenticar Utilizador (Firebase Auth)

**Responsável:** André Pereira Moreira (`1240567`) — Issue #1  

## 1. Descrição da User Story
Como um utilizador do **CineTrackReact**, pretendo criar uma conta ou iniciar sessão com o meu endereço de email e palavra-passe através do **Firebase Authentication (JS SDK)**, para que possa aceder às minhas listas personalizadas e avaliações na nuvem de forma segura em qualquer dispositivo.

---

## 2. Critérios de Aceitação (Acceptance Criteria)
* **AC01 — Validação Sintática na Camada de Domínio Puro:** O email tem de cumprir formato válido (`user@domain.ext`) e a password deve ter pelo menos 6 carateres (`DomainValidator` em `src/models/`). Entradas inválidas lançam `InvalidDataError` antes de qualquer chamada de rede.
* **AC02 — Autenticação Assíncrona (Login):** Utilizadores registados autenticam-se via `signInWithEmailAndPassword` (`firebase/auth`) sem bloquear a JS/UI Thread, apresentando `ActivityIndicator` durante o pedido.
* **AC03 — Criação de Conta (Registo):** Novos utilizadores registam-se via `createUserWithEmailAndPassword` após confirmação de password idêntica, criando o documento inicial de perfil em `users/{uid}` no Cloud Firestore.
* **AC04 — Gestão Reativa de Pilha via `AuthContext`:** A navegação entre `AuthStack` (`LoginScreen`, `RegisterScreen`) e `MainStack` (`MainTabs`) é controlada reativamente pelo `AuthContext` via `onAuthStateChanged`. Após autenticação, o utilizador não consegue regressar ao ecrã de Login através do botão físico *Back*.
* **AC05 — Design Responsivo (RNF03):** Interfaces estilizadas em `StyleSheet` usando Flexbox, `SafeAreaView` e tokens dark/light de `src/constants/theme.ts`.

---

## 3. Pré-condições e Pós-condições
* **Pré-condições:** Conectividade ativa à Internet e variáveis Firebase configuradas em `.env`.
* **Pós-condições:** Sessão autenticada ativa no `AuthContext` e estado `user` populado em memória.

---

## 4. Fluxo Principal de Eventos (Login)
1. O utilizador acede ao `LoginScreen` (apresentado automaticamente pelo `AuthContext` quando `user === null`).
2. O utilizador preenche email e palavra-passe e prime "Entrar".
3. O sistema valida os campos localmente com `DomainValidator`.
4. O `AuthContext` invoca `AuthService.login(email, password)` (`async/await`).
5. O Firebase Auth valida as credenciais e notifica `onAuthStateChanged`.
6. O navegador transita automaticamente do `AuthStack` para o `MainTabs`.

## 5. Fluxos Alternativos e Exceções
* **FA1 — Criação de Nova Conta (`RegisterScreen`):** Navegação dentro do `AuthStack`; validação de nome, email, password e confirmação de password; registo no Firebase Auth e criação do perfil inicial no Firestore.
* **E1 — Credenciais Sintaticamente Inválidas:** Apresentação imediata de mensagem de erro inline sem chamada de rede.
* **E2 — Falha de Autenticação Remota:** Captura defensiva de erros Firebase (`auth/invalid-credential`, `auth/email-already-in-use`, `auth/network-request-failed`) com mensagem amigável em português.

---

## 6. Diagramas UML (UCD, SSD & SD)

### 6.1. Diagrama de Caso de Uso Dedicado (UCD)
Ficheiro PlantUML: [`puml/ucd_us1.puml`](puml/ucd_us1.puml)

![UCD US1](svg/ucd_us1.svg)

### 6.2. Diagrama de Sequência de Sistema (SSD)
Ficheiro PlantUML: [`puml/ssd_us1_auth.puml`](puml/ssd_us1_auth.puml)

![SSD US1](svg/ssd_us1_auth.svg)

### 6.3. Diagrama de Sequência de Realização (SD)
Ficheiro PlantUML: [`puml/sd_us1_auth.puml`](puml/sd_us1_auth.puml)

![SD US1](svg/sd_us1_auth.svg)

---

## 7. Mapeamento Arquitetural (MVC)
* **Model:** `User` (`src/types/index.ts`), `DomainValidator` e `InvalidDataError` (`src/models/`).
* **API / Service:** `src/api/firebaseConfig.ts` e `src/api/authService.ts`.
* **View:** JSX + `StyleSheet` em `LoginScreen.tsx`, `RegisterScreen.tsx` e componentes reutilizáveis em `src/components/`.
* **Controller / State:** `src/contexts/AuthContext.tsx` e `src/navigation/RootNavigator.tsx`.
