# CineTrackReact — DSSMV (ProjectReact)

Aplicação móvel multiplataforma desenvolvida em **React Native** no âmbito da unidade curricular de **Desenvolvimento de Software e Sistemas Móveis (DSSMV)** — LETI, ISEP (2026/27).

## Equipa — Turma 2DA
* **André Pereira Moreira** — `1240567`
* **Afonso Martins Sobreiro** — `1241013`

## Estrutura do Projeto (Arquitetura MVC)
* `docs/` — Documentação *Documentation-First* ([índice](docs/README.md)), artefactos globais, casos de uso (US1–US11) e relatório final em LaTeX.
  * `docs/global-artifacts/` — Requisitos, modelo de domínio, diagramas UML (`puml/`/`svg/`) e divisão de trabalho.
  * `docs/Use Cases/` — Especificação e diagramas de sequência de cada User Story (US1 a US11).
  * `docs/report_overleaf/` — Estrutura e ficheiros de suporte ao relatório final.
* `src/api/` — Clientes e serviços de comunicação com APIs externas (Firebase, TMDB, Foursquare) e `AsyncStorage`.
* `src/components/` — Componentes visuais reutilizáveis da interface gráfica.
* `src/constants/` — Definições de temas (Dark/Light mode) e configurações globais.
* `src/contexts/` — Gestão de estado global e contextos de sessão/preferências.
* `src/hooks/` — Custom hooks para sensores de hardware (Acelerómetro, GPS/Localização).
* `src/models/` — Regras de domínio em TypeScript puro, validações e testes unitários.
* `src/navigation/` — Configuração de navegação (Stack e Bottom Tabs).
* `src/screens/` — Ecrãs principais da aplicação.
* `src/types/` — Definições de tipos e interfaces de domínio em TypeScript.

## Pré-requisitos
* **Node.js** (v20+ recomendada; builds EAS configurados com `24.12.0`) e **npm**.
* **Expo Go** instalado no smartphone Android ou iOS (para execução em desenvolvimento).
* Chaves de API configuradas no ficheiro `.env` (Firebase, TMDB e Foursquare Places).

## Como Executar

1. **Instalar dependências:**
   ```bash
   npm install
   ```

2. **Configurar variáveis de ambiente:**
   Copiar o modelo e preencher as chaves reais (o ficheiro `.env` está ignorado pelo Git):
   ```bash
   cp .env.example .env
   ```

3. **Arrancar a aplicação (Expo Go):**
   ```bash
   npx expo start
   ```
   *(Se o telemóvel não conseguir ligar pela rede local, usar `npx expo start --tunnel ngrok`.)*

## Testes e Verificação
* **Testes unitários (Jest — 13 suites, 93 testes):**
  ```bash
  npm test
  ```
* **Verificação de tipos TypeScript (`strict`):**
  ```bash
  npx tsc --noEmit
  ```

## Gerar APK Android (EAS Build)
O perfil `apk` em [`eas.json`](eas.json) gera um `.apk` standalone instalável diretamente em Android:
```bash
npx eas-cli build -p android --profile apk
```
