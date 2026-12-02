(() => {
  "use strict";

  const preferences = {
    recent: "flurb.offlineRecentAudio",
    favorites: "flurb.offlineFavoritesAudio",
    playlists: "flurb.offlinePlaylistAudio"
  };
  const exclusionsKey = "flurb.offlinePlaylistExclusions";
  const enabledCategories = () => Object.keys(preferences).filter(category => localStorage.getItem(preferences[category]) === "on");
  function exclusions(library) {
    try { return new Set(JSON.parse(localStorage.getItem(exclusionsKey))?.[library] || []); }
    catch (_) { return new Set(); }
  }
  function setExcluded(library, id, excluded) {
    let all;
    try { all = JSON.parse(localStorage.getItem(exclusionsKey)); } catch (_) {}
    const ids = exclusions(library);
    if (excluded) ids.add(id);
    else ids.delete(id);
    localStorage.setItem(exclusionsKey, JSON.stringify({ ...all, [library]: [...ids] }));
  }
  let database;
  function openDatabase() {
    database ??= new Promise((resolve, reject) => {
      const request = indexedDB.open("flurb-offline-audio", 1);
      request.onupgradeneeded = () => request.result.createObjectStore("tracks");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    }).catch((error) => {
      database = null;
      throw error;
    });
    return database;
  }

  async function transaction(mode, run) {
    const db = await openDatabase();
    return new Promise((resolve, reject) => {
      const tx = db.transaction("tracks", mode);
      const request = run(tx.objectStore("tracks"));
      tx.oncomplete = () => resolve(request.result);
      tx.onabort = () => reject(request.error || tx.error);
    });
  }

  const get = (key) => transaction("readonly", (tracks) => tracks.get(key));
  const put = (key, blob) => transaction("readwrite", (tracks) => tracks.put(blob, key));

  const clear = () => transaction("readwrite", (tracks) => tracks.clear());

  async function scan(allowed) {
    const db = await openDatabase();
    return new Promise((resolve, reject) => {
      const saved = new Set();
      const sizes = new Map();
      let bytes = 0;
      const tx = db.transaction("tracks", allowed ? "readwrite" : "readonly");
      const tracks = tx.objectStore("tracks");
      const request = tracks.openCursor();
      request.onsuccess = () => {
        const cursor = request.result;
        if (!cursor) return;
        if (!allowed || allowed.has(cursor.key)) {
          saved.add(cursor.key);
          const size = cursor.value.size || 0;
          bytes += size;
          if (allowed) sizes.set(cursor.key, size);
        } else cursor.delete();
        cursor.continue();
      };
      tx.oncomplete = () => resolve({ saved, bytes, sizes });
      tx.onabort = () => reject(tx.error);
    });
  }

  const size = async () => (await scan()).bytes;
  window.FlurbOfflineAudio = { preferences, enabledCategories, exclusionsKey, exclusions, setExcluded, get, put, keep: scan, clear, size };
})();
