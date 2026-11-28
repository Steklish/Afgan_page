# Руководство по управлению ресурсами через Cloudflare CDN (R2 + Workers)

В проекте **«Алексей Козлов: воин и фотолетописец»** тяжёлые медиафайлы (~138 МБ: 3D-модели `.glb`, 360° панорамы, архивные фото, сканы журналов и аудио) выносятся на **Cloudflare R2** и отдаются через глобальную CDN-сеть Cloudflare, а оболочка приложения (HTML/JS/CSS и декодер `draco/`) остаётся на **GitHub Pages**.

---

## 1. Что уже настроено в Cloudflare

- **Account ID:** `93154cd48a6c12fcb866d973ebffb8f2`
- **R2 Bucket:** `afgan-page-assets` (ID: `b982cf9be1e64dacb04c8bd37c96d89c`)
- **CDN-воркер (подключён к продакшену):** `https://afgan-page-cdn.afgan-page.workers.dev`
- **Прямой домен R2 (включён):** `https://pub-b982cf9be1e64dacb04c8bd37c96d89c.r2.dev`
- **Политика CORS (`afgan-page-cdn-cors`):** разрешены `GET`/`HEAD` с любых источников (`*`) и открыты заголовки `Content-Length`, `Content-Range`, `Accept-Ranges`, `ETag`, `Cache-Control` для WebGL/Three.js.

### Как работает резолвер путей в коде

Файл [src/config/assets.ts](../src/config/assets.ts) экспортирует функцию `assetUrl(path)`:
- В режиме локальной разработки (`npm run dev`, если `VITE_CDN_URL` не задана) ресурсы загружаются локально (`./models/...`, `./images/...`, `./album/...`) для мгновенной офлайн-работы.
- В production-сборке (`npm run build` и GitHub Pages) по умолчанию используется **`https://afgan-page-cdn.afgan-page.workers.dev`** (либо адрес из `VITE_CDN_URL`) — все пути к 3D-моделям, изображениям, журнальным сканам, альбому и аудио автоматически идут через Cloudflare CDN (с `encodeURI` для кириллических имён).
- Папка `public/draco/` (`draco_wasm_wrapper.js`, `draco_decoder.wasm`) **намеренно остаётся на одном домене с сайтом** (`./draco/`), так как браузеры запрещают запуск Web Worker с внешнего домена.

---

## 2. Первичная авторизация Wrangler (один раз)

Чтобы загружать бинарные файлы с компьютера или деплоить CDN-воркер, авторизуйте `wrangler`:

```bash
npx wrangler login
```

Откроется окно браузера Cloudflare — подтвердите доступ. Проверить статус:

```bash
npx wrangler whoami
```

*(Альтернатива для автоматизации/CI — задать переменную окружения `CLOUDFLARE_API_TOKEN` с правами **Workers R2 Storage: Edit** и **Workers Scripts: Edit**.)*

---

## 3. Загрузка и синхронизация всех ресурсов в Cloudflare R2

Перед загрузкой можно посмотреть список файлов и общий объём без отправки в облако:

```bash
npm run cdn:sync:dry
```

Загрузить все медиаресурсы из `public/` в бакет `afgan-page-assets` с правильными MIME-типами и заголовками кэширования:

```bash
npm run cdn:sync
```

Скрипт [scripts/sync-r2.mjs](../scripts/sync-r2.mjs) автоматически выставляет:
- Для `.glb`, `.jpg`, `.png`, `.webp`, `.mp3`, `.mp4` → `Cache-Control: public, max-age=31536000, s-maxage=31536000, immutable` (мгновенная отдача с ближайшего узла Cloudflare).
- Для `.json` (например, `album/album.json`) → `Cache-Control: public, max-age=60, s-maxage=60, stale-while-revalidate=300` (изменения списка фото появляются в течение 1 минуты).

### Выборочная загрузка (только изменившаяся папка)

Чтобы не перезаливать весь `tent.glb` (77 МБ) при обновлении альбома или журналов, используйте флаг `--only`:

```bash
# Загрузить только фотоальбом и album.json
node scripts/sync-r2.mjs --only=album/

# Загрузить только 3D-модели
node scripts/sync-r2.mjs --only=models/

# Загрузить конкретный файл вручную
npx wrangler r2 object put afgan-page-assets/album/album.json --file public/album/album.json --content-type "application/json; charset=utf-8" --cache-control "public, max-age=60, s-maxage=60, stale-while-revalidate=300" --remote
```

---

## 4. Оптимальный CDN через Cloudflare Worker (рекомендуется для продакшена)

Прямой домен `*.r2.dev` предназначен Cloudflare для разработки и имеет лимит запросов. В репозитории уже подготовлен готовый Edge-CDN воркер [workers/cdn-worker.js](../workers/cdn-worker.js) и конфигурация [wrangler.toml](../wrangler.toml), который добавляет:
- **Cloudflare Edge Cache (`caches.default`)** на каждом PoP-сервере по всему миру;
- **HTTP Range-запросы (`206 Partial Content`)** для быстрой потоковой подгрузки крупных `.glb` и аудио/видео;
- Автоматические заголовки **CORS**, **ETag** и **Cache-Control** без лимитов `r2.dev`.

Деплой воркера одной командой:

```bash
npm run cdn:deploy-worker
```

После деплоя Wrangler выведет адрес вида:
`https://afgan-page-cdn.<ваш-субдомен>.workers.dev`

Его (или привязанный свой домен, например `https://cdn.example.com`) нужно использовать в качестве `VITE_CDN_URL`.

---

## 5. Включение Cloudflare CDN на GitHub Pages

1. Сначала синхронизируйте файлы в R2:
   ```bash
   npm run cdn:sync
   ```
2. Проверьте, что файлы доступны (например, откройте в браузере `<ВАШ_CDN_URL>/album/album.json`).
3. В репозитории на GitHub откройте **Settings → Secrets and variables → Actions**:
   - Во вкладке **Variables** создайте переменную **`VITE_CDN_URL`**:
     - `https://afgan-page-cdn.<ваш-субдомен>.workers.dev` *(если задеплоили Worker)*
     - или `https://pub-b982cf9be1e64dacb04c8bd37c96d89c.r2.dev` *(для прямого R2-домена)*
   - *(Опционально)* Во вкладке **Secrets** добавьте **`CLOUDFLARE_API_TOKEN`** и **`CLOUDFLARE_ACCOUNT_ID`** (`93154cd48a6c12fcb866d973ebffb8f2`) — тогда GitHub Actions в [deploy.yml](../.github/workflows/deploy.yml) будет сам синхронизировать новые ресурсы в R2 при каждом `git push` в `main`.
4. Перезапустите workflow **Deploy to GitHub Pages** (или сделайте `git push`).

Локально проверить production-сборку с CDN можно так:

```bash
npm run build:cdn
npm run preview
```

---

## 6. Ежедневное управление ресурсами

| Задача | Действие |
|---|---|
| **Добавить фото в альбом** | Положите файл в `public/album/photos/`, добавьте запись (`path`, опционально `name` и `description`) в `public/album/album.json`, затем выполните `node scripts/sync-r2.mjs --only=album/`. |
| **Заменить 3D-модель `.glb`** | Если оставляете старое имя файла — загрузите в R2 и при необходимости обновите кэш (либо задайте новое имя файла, например `tent_v2.glb`, так как `.glb` кэшируется как `immutable` на 1 год). |
| **Удалить файл из R2** | `npx wrangler r2 object delete afgan-page-assets/<путь/к/файлу> --remote` |
| **Оптимизировать `.glb` перед загрузкой** | Прогоняйте модели через `gltfpack` или `gltf.report` (Draco + WebP-текстуры) — например, `tent.glb` (77 МБ) можно сжать в несколько раз перед загрузкой на R2. |
| **Сбросить кэш при использовании своего домена** | В панели Cloudflare → **Caching → Configuration → Purge Cache** (очистка по URL или полная очистка). |
