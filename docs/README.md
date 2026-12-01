# Documentação de Engenharia — CineTrackReact (ProjectReact)

Documentação técnica e especificação de arquitetura seguindo a abordagem **Documentation-First** e o padrão **Model-View-Controller (MVC)** em React Native + Expo + TypeScript.

## Artefactos Globais (`global-artifacts/`)
* [Engenharia de Requisitos e Casos de Uso](global-artifacts/requirements.md)
* [Modelo de Domínio e Diagrama de Classes](global-artifacts/domain_model.md)
* [Plano de Divisão e Gestão de Trabalho](global-artifacts/team_work_division.md)
* [Glossário de Termos e Conceitos](global-artifacts/glossary.md)

## Casos de Uso (`Use Cases/`)

| US | Título | Epic | Responsável | Issue |
| :---: | :--- | :--- | :--- | :---: |
| [US1](Use%20Cases/US1/US1.md) | Registar e Autenticar Utilizador (Firebase Auth) | Auth | André (`1240567`) | #1 |
| [US2](Use%20Cases/US2/US2.md) | Criar e Gerir Listas de Filmes (Cloud Firestore) | CRUD | André (`1240567`) | #2 |
| [US3](Use%20Cases/US3/US3.md) | Adicionar Filmes às Listas e Submeter Avaliações | CRUD | André (`1240567`) | #3 |
| [US4](Use%20Cases/US4/US4.md) | Pesquisa de Filmes e Provedores de Streaming (TMDB) | API | Afonso (`1241013`) | #4 |
| [US5](Use%20Cases/US5/US5.md) | Localizar Salas de Cinema Próximas (GPS + Foursquare) | Mapas | Afonso (`1241013`) | #5 |
| [US6](Use%20Cases/US6/US6.md) | Sugestão Aleatória *Shake to Suggest* (Acelerómetro) | Hardware | Afonso (`1241013`) | #6 |
| [US7](Use%20Cases/US7/US7.md) | Gestão de Perfil do Utilizador e Logout | Auth | André (`1240567`) | #7 |
| [US8](Use%20Cases/US8/US8.md) | Guardar Preferências Locais (`AsyncStorage`) | Persistence | Afonso (`1241013`) | #8 |
| [US9](Use%20Cases/US9/US9.md) | Filtragem e Ordenação da Coleção Local | CRUD | André (`1240567`) | #9 |
| [US10](Use%20Cases/US10/US10.md) | Visualização de Trailers Oficiais (TMDB + Linking) | API | Afonso (`1241013`) | #10 |
| [US11](Use%20Cases/US11/US11.md) | Partilha Externa de Fichas de Filmes (`Share.share`) | Social | André (`1240567`) | #11 |
