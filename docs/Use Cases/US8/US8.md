# US8: [Epic: Persistence] Guardar Preferências Locais (`AsyncStorage`)

**Responsável:** Afonso Martins Sobreiro (`1241013`) — Issue #8  

## 1. Descrição da User Story
Como utilizador do **CineTrackReact**, pretendo configurar e persistir localmente as minhas preferências (raio de pesquisa de cinemas, região de streaming, nota mínima, ano mínimo de lançamento, plataformas subscritas, sensibilidade do acelerómetro e tema Dark/Light), utilizando **`@react-native-async-storage/async-storage`**, para que as minhas definições sejam carregadas automaticamente ao iniciar a aplicação sem bloquear a interface.

---

## 2. Critérios de Aceitação (Acceptance Criteria)
* **AC01 — Validação no Domínio Puro (`DomainValidator`):**
  * `cinemaRadiusKm` $\in [1, 100]\text{ km}$ (omissão: `10`);
  * `defaultRegion` não vazio (omissão: `"PT"`);
  * `minRating` $\in [0.0, 10.0]$ (omissão: `7.0`);
  * `minReleaseYear` $= 0$ ou $\ge 1888$;
  * `shakeThreshold` $> 0$ (ex.: Alta `2.7`, Normal `3.2`, Baixa `3.8`);
  * `darkTheme` booleano (omissão: `true`).
  * Violações lançam `InvalidDataError` sem gravar dados inválidos.
* **AC02 — Persistência Assíncrona (`AsyncStorage`):** Leitura e gravação encapsuladas em `src/api/preferencesStorage.ts` com `AsyncStorage.getItem` / `AsyncStorage.setItem` (`async/await`) e `try/catch` defensivo.
* **AC03 — Estado Global Reativo (`PreferencesContext`):** Ao iniciar a app, o `PreferencesContext` carrega as preferências do `AsyncStorage` (aplicando defaults se inexistentes) e propaga alterações em tempo real para `SearchScreen`, `CinemasScreen`, `useShakeDetector` e tema da UI.
* **AC04 — Invalidação de Cache de Recomendações:** Ao guardar novas preferências de filtros/streaming, a cache de sugestões do *Shake to Suggest* é invalidada e recarregada em background.

---

## 3. Diagramas UML (UCD, SSD & SD)

### 3.1. Diagrama de Caso de Uso Dedicado (UCD)
Ficheiro PlantUML: [`puml/ucd_us8.puml`](puml/ucd_us8.puml)

![UCD US8](svg/ucd_us8.svg)

### 3.2. Diagrama de Sequência de Sistema (SSD)
Ficheiro PlantUML: [`puml/ssd_us8_preferences.puml`](puml/ssd_us8_preferences.puml)

![SSD US8](svg/ssd_us8_preferences.svg)

### 3.3. Diagrama de Sequência de Realização (SD)
Ficheiro PlantUML: [`puml/sd_us8_preferences.puml`](puml/sd_us8_preferences.puml)

![SD US8](svg/sd_us8_preferences.svg)

---

## 4. Mapeamento Arquitetural (MVC)
* **Model:** `UserPreferences` (`src/types/index.ts`), `DomainValidator`, `InvalidDataError` (`src/models/`).
* **Storage Service:** `src/api/preferencesStorage.ts` (`@react-native-async-storage/async-storage`).
* **Controller / State:** `src/contexts/PreferencesContext.tsx`.
* **View:** Secção de Preferências em `ProfileScreen.tsx` / `PreferencesModal.tsx`.
