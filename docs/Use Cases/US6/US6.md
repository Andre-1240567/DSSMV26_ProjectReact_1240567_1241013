# US6: [Epic: Hardware] Sugestão Aleatória ao Agitar (Acelerómetro)

**Responsável:** Afonso Martins Sobreiro (`1241013`) — Issue #6  

## 1. Descrição da User Story
Como utilizador indeciso sobre que filme ver, pretendo agitar fisicamente o smartphone (*Shake to Suggest*) para que o **CineTrackReact** detete o movimento através do **acelerómetro (`expo-sensors`)**, emita um breve feedback tátil (**`expo-haptics`**) e me recomende imediatamente um filme aleatório (pré-carregado do TMDB Discover e filtrado pelas minhas preferências locais), sem repetições e sem sobreposição de modais.

---

## 2. Critérios de Aceitação (Acceptance Criteria)
* **AC01 — Leitura Contínua do Acelerómetro (`useShakeDetector.ts`):** Subscrição a `Accelerometer.addListener` (`expo-sensors`) com intervalo controlado (ex.: `setUpdateInterval(100)`), calculando a magnitude normalizada da aceleração:
  $$g = \sqrt{a_x^2 + a_y^2 + a_z^2}$$
* **AC02 — Deteção Multi-Pico e Cooldown Anti-Ruído:** Exigir pelo menos **2 picos** acima do limiar configurado (`preferences.shakeThreshold`, padrão $3.2g$ — ou alta/baixa sensibilidade) numa janela de $900\text{ ms}$, com cooldown de $1200\text{ ms}$ entre disparos.
* **AC03 — Preservação de Bateria e Ciclo de Vida (RNF05):** O hook `useShakeDetector` deve subscrever o sensor **apenas quando o ecrã está focado e a app ativa** (`useFocusEffect` do React Navigation + listener `AppState`), executando `subscription.remove()` imediatamente ao sair do ecrã ou ir para background.
* **AC04 — Bloqueio de Stacking de Modais:** Flags de estado (`isShakeModalVisible`) impedem empilhamento de múltiplos modais se o utilizador voltar a agitar o telemóvel com a sugestão aberta.
* **AC05 — Feedback Háptico (`expo-haptics`):** Disparo de `Haptics.notificationAsync(Success)` ou `Haptics.impactAsync(Medium)` ao reconhecer o shake.
* **AC06 — Cache de Pré-Carregamento e Zero Repetições:** Pré-carregar uma página de 20 filmes via TMDB Discover (`/discover/movie`) aplicando `minRating`, `minReleaseYear` e `streamingProviders` de `PreferencesContext`; manter registo de IDs já sorteados e fazer prefetch da página seguinte quando restarem $< 5$ filmes.

---

## 3. Diagramas UML (UCD, SSD & SD)

### 3.1. Diagrama de Caso de Uso Dedicado (UCD)
Ficheiro PlantUML: [`puml/ucd_us6.puml`](puml/ucd_us6.puml)

![UCD US6](svg/ucd_us6.svg)

### 3.2. Diagrama de Sequência de Sistema (SSD)
Ficheiro PlantUML: [`puml/ssd_us6_shake_suggest.puml`](puml/ssd_us6_shake_suggest.puml)

![SSD US6](svg/ssd_us6_shake_suggest.svg)

### 3.3. Diagrama de Sequência de Realização (SD)
Ficheiro PlantUML: [`puml/sd_us6_shake_suggest.puml`](puml/sd_us6_shake_suggest.puml)

![SD US6](svg/sd_us6_shake_suggest.svg)

---

## 4. Mapeamento Arquitetural (MVC)
* **Model:** `Movie`, `UserPreferences` (`src/types/index.ts`).
* **API / Cache:** `src/api/tmdbService.ts` (`discoverMovies`).
* **Hardware Hook (Controller):** `src/hooks/useShakeDetector.ts` (`expo-sensors`, `expo-haptics`, `useFocusEffect`, `AppState`).
* **View:** `ShakeSuggestionModal.tsx` em `src/components/`.
