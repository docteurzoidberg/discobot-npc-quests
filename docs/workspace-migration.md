# Étude — Passage en workspace pnpm

> Étude d'impact du passage du monorepo `npc-quests/` en workspace pnpm,
> Docker inclus. Rédigée sur la branche `agent-codec`.
> Statut : **implémentée** sur la branche `workspace` (voir §8 pour le bilan réel).

## 1. État des lieux : ce qui fait mal aujourd'hui

Le monorepo n'est **pas** un workspace. C'est 4 projets indépendants collés par des
`link:` relatifs et des scripts `prebuild` en `cd`. Symptômes dans le repo :

| Mécanisme actuel | Où | Coût |
|---|---|---|
| **4 lockfiles** distincts | `www-api/`, `bot-quests/`, `api-client/`, `shared-types/` | Résolutions divergentes possibles, 4× `pnpm install` |
| **`prebuild` en `cd`** | `www-api/package.json`, `bot-quests/package.json`, `api-client/package.json` | Ordre de build codé à la main, fragile, non parallélisable |
| **`link:` relatifs** | partout | Chaque projet a sa copie hoistée des deps → node_modules dupliqués |
| **`rootDir: "../"`** | `www-api/tsconfig.json`, `api-client/tsconfig.json` | Dist pollué : `dist/www-api/src/…`, `dist/api-client/src/…`, `dist/shared-types/…` |
| **Chemins de sortie tordus** | `main: dist/api-client/src/index.js`, `start:prod: node dist/www-api/src/index.js` | Conséquence directe du `rootDir: "../"` |

Point révélateur — le `rootDir: "../"` fait recompiler les sources de `shared-types`
**dans** le dist de chaque consommateur :

```
api-client/dist/shared-types/QuestObject.js   ← recompilé ici
api-client/dist/api-client/src/index.js
www-api/dist/shared-types/…                    ← et re-recompilé ici
www-api/dist/api-client/…                       ← même api-client s'y retrouve
```

Chaque package rebuild le code des autres au lieu de consommer un `.d.ts` + `.js`
déjà buildé. C'est exactement ce qu'un workspace élimine.

## 2. Ce que le workspace change (hors Docker)

**Fichiers à créer/modifier :**

- `pnpm-workspace.yaml` à la racine `npc-quests/` :
  ```yaml
  packages:
    - 'www-api'
    - 'bot-quests'
    - 'api-client'
    - 'shared-types'
  ```
- Un `package.json` racine (privé) pour porter les scripts orchestrés
  (`pnpm -r build`, `pnpm -r --filter …`).
- `link:../shared-types` → `workspace:*` dans les 3 consommateurs.
- Suppression des 3 hooks `prebuild` (l'ordre devient topologique automatique).
- **1 seul `pnpm-lock.yaml`** à la racine ; suppression des 4 lockfiles enfants.

**Gains :** un `pnpm install` unique, un `pnpm -r build` qui respecte le graphe,
store partagé (moins de node_modules), versions verrouillées de façon cohérente.

**Opportunité de nettoyage (optionnelle mais recommandée) :** avec un workspace, on
peut passer aux **TypeScript project references** et consommer les `.d.ts` buildés
(via le champ `types` des packages) au lieu de recompiler les sources. Ça permet de
virer `rootDir: "../"` et d'obtenir un `dist/` propre (`dist/index.js` au lieu de
`dist/www-api/src/index.js`).

> ⚠️ Ça touche les chemins `main`, `types`, `start:prod` et les
> `COPY --from=builder …/dist` des Dockerfiles. À faire dans un commit séparé, pas
> en même temps que le workspace.

## 3. Le cœur du sujet : implications Docker

4 Dockerfiles (`.dev` + `.prod` × 2 services) et 2 compose.
Contexte de build = `npc-quests/` (sauf `bot.prod` en compose qui monte à `../..`).

### 3.1 Contrainte lockfile — impact sur *tous* les Dockerfiles

Aujourd'hui chaque image fait `pnpm install --frozen-lockfile` avec **le lockfile
local du sous-projet**. En workspace, ce lockfile n'existe plus : il n'y en a qu'un,
à la racine, et `--frozen-lockfile` exige que pnpm voie **le workspace complet**
— `pnpm-workspace.yaml` + le `package.json` racine + **tous les `package.json` des
membres** (pnpm doit résoudre le graphe entier même pour installer un seul filtre).

**Conséquence concrète pour chaque builder stage :**

```dockerfile
# Copier d'abord TOUS les manifestes + le workspace + le lock racine
COPY pnpm-workspace.yaml package.json pnpm-lock.yaml ./
COPY www-api/package.json      ./www-api/
COPY bot-quests/package.json   ./bot-quests/
COPY api-client/package.json   ./api-client/
COPY shared-types/package.json ./shared-types/
RUN pnpm install --frozen-lockfile --filter <cible>...
# PUIS copier les sources, PUIS builder
```

C'est le pattern « manifests d'abord » : il **améliore** le cache Docker (les deps
ne se réinstallent que si un `package.json` change, pas à chaque changement de
source). Gain, pas juste coût.

Le `.dockerignore` actuel exclut déjà `**/node_modules` et les `dist/` → compatible.
Rien à changer côté ignore pour ça.

### 3.2 Stage runner `www-api.prod` — impact modéré

Aujourd'hui : copie `www-api/package.json` + son lock, `pnpm install --prod`, copie
le dist. En workspace, `www-api` n'a plus de lock propre. Deux options :

- **Option A (moderne, recommandée) — `pnpm deploy`** : dans le builder,
  `pnpm --filter npc-quests-api deploy --prod /out` produit un dossier autonome avec
  `node_modules` à plat et les deps workspace **matérialisées en vrai** (plus de
  symlink). Le runner ne copie que `/out`.
- **Option B (conservatrice)** : garder `--prod` mais depuis la racine avec
  `--filter`, en copiant les manifestes comme en 3.1.

### 3.3 Stage runner `bot-quests.prod` — le gros gain

Le runner actuel de `bot-quests/Dockerfile.prod` contient ~25 lignes de gymnastique
manuelle pour **remplacer les symlinks pnpm par de vrais dossiers**
(`rm -f node_modules/npc-quests-api-client`, `mkdir`, `cp -r dist`, idem pour
`drz-ts-botapplication`). Cette plomberie existe *précisément parce que* pnpm
symlinke les `link:` et que Node ne résout pas au runtime.

**`pnpm --filter npc-quests deploy --prod /out` fait exactement ça, nativement.** Il
injecte `npc-quests-api-client` (dep workspace) comme vrai dossier dans le
`node_modules` de sortie. → **Toute la section « Replace pnpm symlinks » disparaît**
pour l'api-client.

> ⚠️ Sauf pour `drz-ts-botapplication` — voir §4. Lui reste un cas spécial et garde
> son traitement vendored.

### 3.4 Dockerfiles `.dev` + compose

- `www-api/Dockerfile.dev` et `docker-compose.dev.yml` montent `./www-api/data` en
  volume et lancent `pnpm start:prod` — inchangé fonctionnellement, seul le bloc
  install/copy suit le pattern §3.1.
- `bot-quests/Dockerfile.dev` fait tourner `pnpm dev` (rebuild api-client + bot à
  chaud). En workspace, `pnpm --filter … dev` marche mieux (le symlink workspace
  propage les rebuilds sans le `prebuild` en `cd`). Le hack symlink de
  `drz-ts-botapplication` en dev **reste nécessaire** (§4).
- `docker-compose.prod.yml` : le service `bot` build avec `context: ../..` (racine
  `discobots/`) alors que `api` build avec `context: .`. **Incohérence
  pré-existante** à surveiller — le workspace ne la crée pas mais il faudra décider
  d'un contexte unique.

## 4. Le point dur : `drz-ts-botapplication` reste hors workspace

C'est la limite structurelle. Un workspace pnpm ne peut inclure que des packages
**sous la racine du workspace** (`npc-quests/`). Or `drz-ts-botapplication` vit à
`../../libs/` — **hors** de `npc-quests/`, et il est partagé avec d'autres projets
(donc on ne le duplique pas).

**Verdict : le workspace ne résout PAS ce cas.** Le mécanisme `vendor:deps`
(`bot-quests/scripts/vendor-botapp.sh`) et le `link:../../libs/…` restent tels quels.
La lib continue d'être :

- vendored dans `bot-quests/vendor/` avant tout build Docker,
- copiée + dé-symlinkée à la main dans les deux Dockerfiles bot.

> Alternative écartée : mettre la racine du workspace à `discobots/` pour englober
> `libs/`. Ça élargit énormément le périmètre (tous les projets discobots), casse le
> contexte de build `npc-quests/`, et impose de revoir `.dockerignore`/compose
> partout. **Pas rentable** pour un seul consommateur d'une lib externe.

Après migration, l'archi devient : **workspace propre pour les 3 packages internes +
api-client**, et **un unique cas spécial vendored** pour la lib externe (au lieu de
traiter les 3 comme des cas spéciaux aujourd'hui).

## 5. Plan de migration recommandé (par commits isolés)

1. **Commit 1 — Workspace de base** : `pnpm-workspace.yaml`, `package.json` racine,
   `link:→workspace:*`, suppression des `prebuild`, régénération du lockfile unique,
   suppression des 4 lockfiles. Valider `pnpm install && pnpm -r build` en local.
2. **Commit 2 — Dockerfiles builder** : pattern « manifests d'abord » (§3.1) sur les
   4 Dockerfiles. Valider les 4 builds (`docker build` × 4).
3. **Commit 3 — Runners via `pnpm deploy`** : simplifier `www-api.prod` et surtout
   `bot-quests.prod` (suppression du dé-symlinkage api-client). Garder le cas
   `drz-ts-botapplication`.
4. **Commit 4 (optionnel) — Nettoyage TS** : project references, virer
   `rootDir: "../"`, corriger `main`/`start:prod`/`COPY dist`. Le plus risqué →
   séparé et bien testé.
5. **MàJ doc** : `CLAUDE.md` (section migration Docker + commandes), `README.md`.

Chaque étape est indépendamment vérifiable via la procédure Docker documentée dans
`CLAUDE.md`.

## 6. Risques & points de vigilance

- **`pnpm deploy`** : puissant mais historiquement capricieux selon la version de
  pnpm (ici `10.14.0`). À valider sur une vraie image avant de supprimer l'ancien
  code de dé-symlinkage.
- **`--frozen-lockfile`** échouera au build tant que le lockfile racine n'est pas
  régénéré et commité → migration atomique du lockfile obligatoire.
- **Incohérence de contexte** `docker-compose.prod.yml` (`../..` vs `.`) à trancher.
- **`.env.*`** et volumes `./www-api/data` : inchangés, mais re-tester la
  persistance après refonte des `WORKDIR`.
- **Le cas lib externe subsiste** : ne pas vendre la migration comme « tout devient
  uniforme ».

## 7. Verdict

| Axe | Impact |
|---|---|
| Ergonomie install/build | ✅ Fort gain (1 install, build topologique, cache Docker meilleur) |
| Dockerfiles | ⚠️ Réécriture des 4, mais **plus simples** au final (surtout bot.prod) |
| Lockfiles | ✅ 4 → 1 |
| Dist TypeScript | ✅ Nettoyable (optionnel) |
| Lib externe `drz-ts-botapplication` | ➖ **Inchangé** — reste vendored, hors périmètre workspace |
| Risque | 🟡 Moyen, maîtrisé si migration par commits isolés |

**Recommandation : oui, migrer — mais par étapes.** Le workspace supprime la
plomberie `prebuild`/`link:`/multi-lock et, via `pnpm deploy`, une bonne partie de la
gymnastique Docker. Il ne résout pas le cas de la lib externe (qui reste vendored),
mais il **isole** ce cas au lieu de le noyer dans une plomberie généralisée.

## 8. Bilan d'implémentation (branche `workspace`)

Migration réalisée (workspace + Docker + doc). Le cleanup TS optionnel du §5
(Commit 4) a **aussi** été fait : `rootDir` local (`.` / `./src`) au lieu de `../`
→ `dist/` plat (`dist/index.js`) ; `start:prod` et `main`/`types` d'api-client
mis à jour en conséquence. Écarts par rapport au plan initial :

- **Dérive de lockfile confirmée (§6).** L'install workspace frais a résolu
  `@types/express-serve-static-core@5.1.1` (vs `5.0.7` avant), dont
  `ParamsDictionary` passe à `string | string[]` → www-api ne compilait plus. Figé
  via un override pnpm dans le `package.json` racine. C'est le seul changement
  hors packaging pur.
- **`pnpm deploy` exige pnpm v10 `inject-workspace-packages` ou `--legacy`.** On a
  pris `--legacy` (dans le Dockerfile uniquement) pour ne pas activer l'injection
  globalement, qui casserait le live-reload symlink en dev.
- **`pnpm deploy` suit `.gitignore`** et excluait donc les `dist/` gitignorés.
  Corrigé avec `files: ["dist"]` (bot-quests ; api-client l'avait déjà).
- **`pnpm deploy` ne matérialise PAS les `link:` hors workspace.** Le bundle du
  bot gardait `drz-ts-botapplication` en symlink cassé (pointant hors du bundle).
  Le runner du bot réinjecte donc la lib vendored — **le dé-symlinkage manuel n'a
  disparu que pour api-client, pas pour la lib externe** (nuance vs §3.3).
- **`--frozen-lockfile --filter <pkg>...` fonctionne** même avec le manifeste
  bot-quests présent (et son `link:` externe) sans que `libs/` soit dans le
  contexte : l'install filtré ne résout pas les deps hors périmètre. ✅

**Vérifs passées :** `pnpm -r build` + 23 tests www-api + 1 test api-client ;
les 4 images Docker buildent ; api (prod+dev) répond `200 /channels` ; bot
(prod+dev) résout tous ses modules (échec attendu sur env `BOT_VERSION`).

**Reste à décider :** incohérence `context:` de `docker-compose.prod.yml` (§3.4),
et le cleanup TS optionnel (§2 / Commit 4).
