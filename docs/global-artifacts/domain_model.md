# Domain Model — CineTrackReact

## 1. Introduction and Conceptual Scope

The **Domain Model** defines the conceptual entities, value objects, domain constraints, and relationships of **CineTrackReact** (*ProjectReact* — Moment 2). It preserves full conceptual parity with the Android (*ProjectDroid*) domain while adapting implementation idioms to **pure strict TypeScript**.

In strict adherence to the **Model-View-Controller (MVC)** architectural pattern:
* Domain interfaces, enums, and entity factories/validators reside in `src/types/` and `src/models/`.
* The Model layer is written in **pure TypeScript**, completely decoupled from React Native, Expo, or Firebase SDK imports (`react-native`, `expo-*`, `firebase/*`).
* Domain rule violations throw explicit domain errors (`InvalidDataError`, `InvalidRatingError`).
* Pure domain utilities (`SavedMovieFilterSorter`, `MovieShareFormatter`, `UserMovieStats`) are independently unit-tested without needing an emulator or native runtime.

---

## 2. Domain Model Diagram (PlantUML)

Source file: [`puml/domain_model.puml`](puml/domain_model.puml)

![CineTrackReact Domain Model](svg/domain_model.svg)

---

## 3. Domain Class Diagram (TypeScript MVC)

Source file: [`puml/class_diagram.puml`](puml/class_diagram.puml)

![CineTrackReact Class Diagram](svg/class_diagram.svg)

---

## 4. Core Business Rules & Invariants

1. **User:** `userId` and `email` are mandatory; `email` must match standard RFC-like email format; passwords during authentication/registration must have length $\ge 6$.
2. **MovieList:** `listId` and `name` cannot be blank after trimming; violating this throws `InvalidDataError`.
3. **SavedMovie:** `title` cannot be empty (`InvalidDataError`); `tmdbId` links to external TMDB metadata; defaults to `WatchStatus.PLAN_TO_WATCH`.
4. **Rating:** `score` must fall strictly inside $[1.0, 5.0]$ in $0.5$ increments (throws `InvalidRatingError` otherwise); comment is optional and trimmed.
5. **UserPreferences:** `cinemaRadiusKm` $\in [1, 100]$ (default `10`); `defaultRegion` non-empty ISO-3166 code (default `'PT'`); `minRating` $\in [0.0, 10.0]$ (default `7.0`); `minReleaseYear` $= 0$ or $\ge 1888$; `shakeThreshold` $> 0$ (default `3.2`).
6. **Cinema:** `fsqId`, `name`, `latitude`, and `longitude` are required; `distanceMeters` $\ge 0$.
