// js/db.js
// IndexedDB storage for full Sonarr dataset (series, tags, languages, metadata).

(function () {
  const DB_NAME = "sonarr_ui";
  const DB_VERSION = 1;
  const STORE_SERIES = "series";
  const STORE_TAGS = "tags";
  const STORE_LANGUAGES = "languages";
  const STORE_META = "meta";

  /**
   * Open (or create) the IndexedDB database.
   * Returns a Promise<IDBDatabase>.
   */
  function openDB() {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION);

      req.onupgradeneeded = (event) => {
        const db = event.target.result;

        if (!db.objectStoreNames.contains(STORE_SERIES)) {
          const store = db.createObjectStore(STORE_SERIES, { keyPath: "id" });
          store.createIndex("byTitle", "title", { unique: false });
        }

        if (!db.objectStoreNames.contains(STORE_TAGS)) {
          db.createObjectStore(STORE_TAGS, { keyPath: "id" });
        }

        if (!db.objectStoreNames.contains(STORE_LANGUAGES)) {
          db.createObjectStore(STORE_LANGUAGES, { keyPath: "id" });
        }

        if (!db.objectStoreNames.contains(STORE_META)) {
          db.createObjectStore(STORE_META, { keyPath: "key" });
        }
      };

      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  function withStore(storeName, mode, fn) {
    return openDB().then(db => {
      return new Promise((resolve, reject) => {
        const tx = db.transaction(storeName, mode);
        const store = tx.objectStore(storeName);

        let result;
        try {
          result = fn(store);
        } catch (e) {
          reject(e);
          return;
        }

        tx.oncomplete = () => resolve(result);
        tx.onerror = () => reject(tx.error);
      });
    });
  }

  // ------------------------------------------------------------
  //  SERIES
  // ------------------------------------------------------------

  /**
   * Save full series list (replace existing).
   */
  function saveSeriesList(seriesList) {
    return withStore(STORE_SERIES, "readwrite", (store) => {
      store.clear();
      seriesList.forEach(s => store.put(s));
    });
  }

  /**
   * Get full series list.
   */
  function getSeriesList() {
    return withStore(STORE_SERIES, "readonly", (store) => {
      return new Promise((resolve, reject) => {
        const req = store.getAll();
        req.onsuccess = () => resolve(req.result || []);
        req.onerror = () => reject(req.error);
      });
    });
  }

  /**
   * Apply partial updates to series (by id).
   * updates: array of { id, ...fields }
   */
  function updateSeriesBatch(updates) {
    if (!updates || !updates.length) return Promise.resolve();

    return withStore(STORE_SERIES, "readwrite", (store) => {
      updates.forEach(update => {
        const getReq = store.get(update.id);
        getReq.onsuccess = () => {
          const existing = getReq.result || { id: update.id };
          const merged = Object.assign({}, existing, update);
          store.put(merged);
        };
      });
    });
  }

  // ------------------------------------------------------------
  //  TAGS
  // ------------------------------------------------------------

  function saveTagsMap(tagMap) {
    const entries = Object.entries(tagMap || {});
    return withStore(STORE_TAGS, "readwrite", (store) => {
      store.clear();
      entries.forEach(([id, label]) => {
        store.put({ id: Number(id), label });
      });
    });
  }

  function getTagsMap() {
    return withStore(STORE_TAGS, "readonly", (store) => {
      return new Promise((resolve, reject) => {
        const req = store.getAll();
        req.onsuccess = () => {
          const rows = req.result || [];
          const map = {};
          rows.forEach(r => { map[r.id] = r.label; });
          resolve(map);
        };
        req.onerror = () => reject(req.error);
      });
    });
  }

  // ------------------------------------------------------------
  //  LANGUAGES
  // ------------------------------------------------------------

  function saveLanguagesMap(langMap) {
    const entries = Object.entries(langMap || {});
    return withStore(STORE_LANGUAGES, "readwrite", (store) => {
      store.clear();
      entries.forEach(([id, name]) => {
        store.put({ id: Number(id), name });
      });
    });
  }

  function getLanguagesMap() {
    return withStore(STORE_LANGUAGES, "readonly", (store) => {
      return new Promise((resolve, reject) => {
        const req = store.getAll();
        req.onsuccess = () => {
          const rows = req.result || [];
          const map = {};
          rows.forEach(r => { map[r.id] = r.name; });
          resolve(map);
        };
        req.onerror = () => reject(req.error);
      });
    });
  }

  // ------------------------------------------------------------
  //  META
  // ------------------------------------------------------------

  function saveMeta(key, value) {
    return withStore(STORE_META, "readwrite", (store) => {
      store.put({ key, value });
    });
  }

  function getMeta(key) {
    return withStore(STORE_META, "readonly", (store) => {
      return new Promise((resolve, reject) => {
        const req = store.get(key);
        req.onsuccess = () => {
          resolve(req.result ? req.result.value : undefined);
        };
        req.onerror = () => reject(req.error);
      });
    });
  }

  // ------------------------------------------------------------
  //  HIGH-LEVEL HELPERS
  // ------------------------------------------------------------

  /**
   * Save full dataset (series + tags + languages + meta).
   */
  async function saveFullDataset({ series, tags, languages, lastRefresh }) {
    await Promise.all([
      saveSeriesList(series || []),
      saveTagsMap(tags || {}),
      saveLanguagesMap(languages || {}),
      saveMeta("lastRefresh", lastRefresh || Date.now())
    ]);
  }

  /**
   * Load full dataset (series + tags + languages + meta).
   */
  async function loadFullDataset() {
    const [series, tags, languages, lastRefresh] = await Promise.all([
      getSeriesList(),
      getTagsMap(),
      getLanguagesMap(),
      getMeta("lastRefresh")
    ]);

    return {
      series,
      tags,
      languages,
      lastRefresh: lastRefresh || null
    };
  }

  window.SonarrDB = {
    saveSeriesList,
    getSeriesList,
    updateSeriesBatch,
    saveTagsMap,
    getTagsMap,
    saveLanguagesMap,
    getLanguagesMap,
    saveMeta,
    getMeta,
    saveFullDataset,
    loadFullDataset
  };

})();