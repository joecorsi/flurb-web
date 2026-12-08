(() => {
  "use strict";
  const API = "https://api.dropboxapi.com/2";
  const CATALOG_ROOT = "/catalog";
  const compareTrackNames = new Intl.Collator(undefined, { numeric: true, sensitivity: "base" }).compare;
  const DROPBOX_SIGNED_OUT = "flurb.dropbox.signedOutAt";
  const readDropboxToken = () => localStorage.getItem(DROPBOX_SIGNED_OUT) ? ""
    : localStorage.getItem("flurb.dropbox.accessToken") || sessionStorage.getItem("flurb.dropbox.accessToken") || "";
  const { FlurbCloud, FlurbArtworkCache, FlurbOfflineAudio } = window;
  const ARTWORK_HEADER_BYTES = 64 * 1024;
  const ARTWORK_REVISION_INTERVAL = 60000;
  const APPLE_EPOCH_OFFSET = 978307200;
  const appleTimestamp = () => Date.now() / 1000 - APPLE_EPOCH_OFFSET;
  const $ = (selector) => document.querySelector(selector);
  // Lucide 0.468.0, distributed under LICENSE-lucide. Clone only new placeholders.
  const iconMarkup = {
    "minus": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M5 12h14"/></svg>',
    "arrow-down": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14m-7-7 7 7 7-7"/></svg>',
    "maximize-2": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 3h6v6m0-6-7 7M9 21H3v-6m0 6 7-7"/></svg>',
    "info": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 11v5m0-8h.01"/></svg>',
    "plus": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M5 12h14"/></svg>',
    "arrow-down-up": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 16l4 4 4-4M7 20V4m6 4 4-4 4 4m-4-4v16"/></svg>',
    "list-filter": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M7 12h10m-7 5h4"/></svg>',
    "arrow-down-a-z": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m3 16 4 4 4-4M7 20V4m6 5 3-5 3 5m-5-2h4m-5 8h6l-6 5h6"/></svg>',
    "pencil": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m16 3 5 5M4 20l4-1 13-13a2 2 0 0 0-3-3L5 16l-1 4Z"/></svg>',
    "list-ordered": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 6h11M10 12h11M10 18h11M3 5l2-1v5M3 9h4M3 14a2 2 0 0 1 4 0c0 2-4 3-4 5h4"/></svg>',
    "check": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 4 4L19 6"/></svg>',
    "trash-2": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2M5 6l1 14a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1l1-14M10 10v7M14 10v7"/></svg>',
    "cloud-status": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 17a5 5 0 1 1 1.75-9.68A7 7 0 1 1 20 16"/><path class="cloud-check" d="m10 17 3 3 5-5"/></svg>',
    "chevron-down": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"m6 9 6 6 6-6\"></path></svg>",
    "clock-3": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"12\" cy=\"12\" r=\"10\"></circle><polyline points=\"12 6 12 12 16.5 12\"></polyline></svg>",
    "disc-3": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"12\" cy=\"12\" r=\"10\"></circle><path d=\"M6 12c0-1.7.7-3.2 1.8-4.2\"></path><circle cx=\"12\" cy=\"12\" r=\"2\"></circle><path d=\"M18 12c0 1.7-.7 3.2-1.8 4.2\"></path></svg>",
    "ellipsis": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"12\" cy=\"12\" r=\"1\"></circle><circle cx=\"19\" cy=\"12\" r=\"1\"></circle><circle cx=\"5\" cy=\"12\" r=\"1\"></circle></svg>",
    "folder": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z\"></path></svg>",
    "heart": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z\"></path></svg>",
    "house": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8\"></path><path d=\"M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z\"></path></svg>",
    "library": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"m16 6 4 14\"></path><path d=\"M12 6v14\"></path><path d=\"M8 8v12\"></path><path d=\"M4 4v16\"></path></svg>",
    "list-minus": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 12H3"/><path d="M16 6H3"/><path d="M16 18H3"/><path d="M21 12h-6"/></svg>',
    "list-music": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M21 15V6\"></path><path d=\"M18.5 18a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z\"></path><path d=\"M12 12H3\"></path><path d=\"M16 6H3\"></path><path d=\"M12 18H3\"></path></svg>",
    "loader-circle": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M21 12a9 9 0 1 1-6.219-8.56\"></path></svg>",
    "music-2": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"8\" cy=\"18\" r=\"4\"></circle><path d=\"M12 18V2l7 4\"></path></svg>",
    "pause": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"14\" y=\"4\" width=\"4\" height=\"16\" rx=\"1\"></rect><rect x=\"6\" y=\"4\" width=\"4\" height=\"16\" rx=\"1\"></rect></svg>",
    "play": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><polygon points=\"6 3 20 12 6 21 6 3\"></polygon></svg>",
    "repeat": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"m17 2 4 4-4 4\"></path><path d=\"M3 11v-1a4 4 0 0 1 4-4h14\"></path><path d=\"m7 22-4-4 4-4\"></path><path d=\"M21 13v1a4 4 0 0 1-4 4H3\"></path></svg>",
    "repeat-1": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"m17 2 4 4-4 4\"></path><path d=\"M3 11v-1a4 4 0 0 1 4-4h14\"></path><path d=\"m7 22-4-4 4-4\"></path><path d=\"M21 13v1a4 4 0 0 1-4 4H3\"></path><path d=\"M11 10h1v4\"></path></svg>",
    "search": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"11\" cy=\"11\" r=\"8\"></circle><path d=\"m21 21-4.3-4.3\"></path></svg>",
    "settings": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z\"></path><circle cx=\"12\" cy=\"12\" r=\"3\"></circle></svg>",
    "shuffle": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"m18 14 4 4-4 4\"></path><path d=\"m18 2 4 4-4 4\"></path><path d=\"M2 18h1.973a4 4 0 0 0 3.3-1.7l5.454-8.6a4 4 0 0 1 3.3-1.7H22\"></path><path d=\"M2 6h1.972a4 4 0 0 1 3.6 2.2\"></path><path d=\"M22 18h-6.041a4 4 0 0 1-3.3-1.8l-.359-.45\"></path></svg>",
    "skip-back": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><polygon points=\"19 20 9 12 19 4 19 20\"></polygon><line x1=\"5\" x2=\"5\" y1=\"19\" y2=\"5\"></line></svg>",
    "skip-forward": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><polygon points=\"5 4 15 12 5 20 5 4\"></polygon><line x1=\"19\" x2=\"19\" y1=\"5\" y2=\"19\"></line></svg>",
    "sparkles": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z\"></path><path d=\"M20 3v4\"></path><path d=\"M22 5h-4\"></path><path d=\"M4 17v2\"></path><path d=\"M5 18H3\"></path></svg>",
    "volume-2": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z\"></path><path d=\"M16 9a5 5 0 0 1 0 6\"></path><path d=\"M19.364 18.364a9 9 0 0 0 0-12.728\"></path></svg>",
    "x": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M18 6 6 18\"></path><path d=\"m6 6 12 12\"></path></svg>"
  };
  const iconTemplates = new Map();
  function renderLucideIcons(root = document) {
    for (const placeholder of root.querySelectorAll("i[data-lucide]")) {
      const name = placeholder.dataset.lucide;
      if (!iconTemplates.has(name)) {
        const template = document.createElement("template");
        template.innerHTML = iconMarkup[name];
        iconTemplates.set(name, template.content.firstElementChild);
      }
      const icon = iconTemplates.get(name).cloneNode(true);
      for (const { name, value } of placeholder.attributes) icon.setAttribute(name, value);
      icon.classList.add("lucide", "lucide-" + name);
      placeholder.replaceWith(icon);
    }
  }
  const els = {
    audio: $("#audio"), search: $("#search"), clearSearch: $("#clear-search"), breadcrumbs: $("#breadcrumbs"),
    librarySticky: $("#library-sticky"), playerArtworkButton: $("#player-artwork-button"), playerArtwork: $("#player-artwork"), playerArtworkShell: $("#player-artwork-shell"),
    artworkViewer: $("#artwork-viewer"), artworkViewerImage: $("#artwork-viewer-image"), artworkViewerCover: $("#artwork-viewer-cover"),
    settingsButton: $("#settings-button"), settingsOverlay: $("#settings-overlay"), settingsClose: $("#settings-close"), nowPlayingLink: $("#now-playing-link"), nowTitleViewport: $("#now-title-viewport"), emptyGlyph: $(".empty-glyph"),
    viewButton: $("#view-button"), viewLabel: $("#view-label"), viewMenu: $("#view-menu"),
    recentOption: $('[data-view="recent"]'), recentCount: $("#recent-count"), favoritesOption: $('[data-view="favorites"]'), favoritesCount: $("#favorites-count"),
    playlistsOption: $('[data-view="playlists"]'), playlistsCount: $("#playlists-count"), libraryOption: $('[data-view="library"]'), libraryCount: $("#library-count"),
    trackList: $("#track-list"), tableScroll: $("#table-scroll"), tableBody: $("#table-body"), emptyState: $("#empty-state"), trackCount: $("#track-count"), notice: $("#notice"), noticeMessage: $("#notice-message"),
    player: $("#player"), play: $("#play-button"),
    previous: $("#previous-button"), next: $("#next-button"), shuffle: $("#shuffle-button"), repeat: $("#repeat-button"), progress: $("#progress"),
    elapsed: $("#elapsed-time"), duration: $("#duration-time"), nowTitle: $("#now-title"), nowAlbum: $("#now-album"), nowFavorite: $("#now-favorite"),
    toast: $("#toast"), settingsLink: $("#settings-link"),
    playlistPicker: $("#playlist-picker"), playlistPickerList: $("#playlist-picker-list"),
    playlistPickerMessage: $("#playlist-picker-message"), playlistPickerClose: $("#playlist-picker-close"),
    playlistPickerCreate: $("#playlist-picker-create"),
    newPlaylist: $("#new-playlist"),
    newPlaylistName: $("#new-playlist-input"), newPlaylistCancel: $("#new-playlist-cancel"),
    newPlaylistSubmit: $("#new-playlist-submit"), newPlaylistMessage: $("#new-playlist-message")
  };
  const state = {
    token: readDropboxToken(),
    refreshToken: localStorage.getItem("flurb.dropbox.refreshToken") || "",
    tokenExpiresAt: Number(localStorage.getItem("flurb.dropbox.tokenExpiresAt") || 0),
    refreshPromise: null,
    libraryFolder: null,
    viewMode: "recent",
    activePlaylistId: null,
    playlists: [],
    cloud: null,
    cloudSnapshot: null,
    cloudStatus: "",
    cloudPhase: "",
    cloudLastSyncAt: null,
    catalog: new Map(),
    catalogFolders: new Map(),
    folderPath: CATALOG_ROOT,
    folderName: "Library",
    folderHistory: [],
    artworkLinks: new Map(),
    completedMetadata: new Set(),
    artworkCheckedAt: new Map(),
    artworkRechecks: new Set(),
    artworkLoading: new Set(),
    artworkElements: new Map(),
    artworkObserver: null,
    artworkQueue: [],
    activeArtworkDownloads: 0,
    preloadingArtwork: false,
    recentArtworkPreload: null,
    recentArtworkElements: new Map(),
    titleScrollGesture: false,
    entries: [],
    tracks: [],
    displayLimit: 100,
    searchScroll: null,
    recentGridReturn: null,
    recentAlbumCache: null,
    recentAlbumWindow: null,
    current: null,
    restoredTrack: false,
    viewerTrack: null,
    loadingTrack: false,
    shuffle: false,
    playback: null,
    audioTrackId: null,
    audioObjectURL: null,
    bufferingAudio: false,
    playbackPosition: 0,
    interruptedPosition: null,
    playbackLinks: new Map(),
    repeat: "off",
    favorites: new Set(),
    playRequest: 0,
    listObserver: null,
    toastTimer: null
  };
  try { state.libraryFolder = JSON.parse(localStorage.getItem("flurb.dropbox.libraryFolder") || "null"); } catch (_) {}
  els.audio.volume = 0.8;

  function showNotice(message, kind = "info") {
    els.noticeMessage.textContent = message;
    els.notice.classList.add("visible");
    els.notice.classList.toggle("error", kind === "error");
  }
  function hideNotice() { els.notice.classList.remove("visible", "error"); }
  function toast(message, kind = "info") {
    els.toast.dataset.kind = kind;
    els.toast.textContent = message;
    els.toast.classList.add("visible");
    clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(() => els.toast.classList.remove("visible"), 2600);
  }
  function friendlyError(error) {
    const text = String(error?.message || error || "Something went wrong.");
    if (/expired_access_token|invalid_access_token|401/i.test(text)) return "Your Dropbox session expired.";
    if (/missing_scope|insufficient_scope/i.test(text)) return "This Dropbox app needs files.metadata.read and files.content.read permissions.";
    if (/path\/not_found/i.test(text)) return "The selected library folder is no longer available.";
    return text;
  }
  function clearDropboxTokens() {
    state.token = "";
    state.refreshToken = "";
    state.tokenExpiresAt = 0;
    ["flurb.dropbox.accessToken", "flurb.dropbox.refreshToken", "flurb.dropbox.tokenExpiresAt", "flurb.dropbox.loginAt"].forEach((key) => {
      localStorage.removeItem(key);
      sessionStorage.removeItem(key);
    });
    updateConnection();
    configureOfflineAudio();
  }
  async function ensureAccessToken(force = false) {
    if (localStorage.getItem(DROPBOX_SIGNED_OUT)) throw new Error("Connect Dropbox in Settings.");
    if (!force && state.token && (!state.tokenExpiresAt || Date.now() < state.tokenExpiresAt - 60_000)) return state.token;
    if (!state.refreshToken) {
      if (state.token && !force) return state.token;
      throw new Error("Reconnect Dropbox once to enable a lasting session.");
    }
    if (!state.refreshPromise) {
      const credential = state.refreshToken;
      state.refreshPromise = (async () => {
        const form = new URLSearchParams({ grant_type: "refresh_token", refresh_token: credential, client_id: "b7db4q3upd3kspx" });
        const response = await fetch("https://api.dropboxapi.com/oauth2/token", {
          method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: form
        });
        const result = await response.json().catch(() => ({}));
        if (credential !== localStorage.getItem("flurb.dropbox.refreshToken") || localStorage.getItem(DROPBOX_SIGNED_OUT)) {
          throw new Error("Dropbox connection changed.");
        }
        if (!response.ok) {
          if (/invalid_grant|invalid_refresh_token/i.test(`${result.error || ""} ${result.error_description || ""}`)) clearDropboxTokens();
          throw new Error(result.error_description || result.error || "Could not renew your Dropbox session.");
        }
        state.token = result.access_token;
        state.tokenExpiresAt = Date.now() + (Number(result.expires_in) || 14_400) * 1000;
        localStorage.setItem("flurb.dropbox.accessToken", state.token);
        localStorage.setItem("flurb.dropbox.tokenExpiresAt", String(state.tokenExpiresAt));
        sessionStorage.setItem("flurb.dropbox.accessToken", state.token);
        sessionStorage.setItem("flurb.dropbox.tokenExpiresAt", String(state.tokenExpiresAt));
        return state.token;
      })().finally(() => { state.refreshPromise = null; });
    }
    return state.refreshPromise;
  }
  async function fetchTrackFile(track, range = null, retried = false, path = dropboxTrackPath(track), signal) {
    const accessToken = await ensureAccessToken();
    const response = await fetch("https://content.dropboxapi.com/2/files/download", {
      priority: "low",
      method: range ? "GET" : "POST",
      signal,
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Dropbox-API-Arg": JSON.stringify({ path }).replace(/[\u007f-\uffff]/g, (character) =>
          `\\u${character.charCodeAt(0).toString(16).padStart(4, "0")}`),
        ...(range ? { Range: range } : {})
      }
    });
    if (response.status === 401 && state.refreshToken && !retried) {
      await ensureAccessToken(true);
      return fetchTrackFile(track, range, true, path, signal);
    }
    if (response.status === 401) clearDropboxTokens();
    if (!response.ok) throw new Error(`Track metadata request failed (${response.status}).`);
    return response;
  }
  async function dropbox(path, body = {}, retried = false) {
    const accessToken = await ensureAccessToken();
    const response = await fetch(`${API}${path}`, {
      priority: path === "/files/get_temporary_link" ? "high" : "auto",
      signal: path === "/files/get_temporary_link" ? AbortSignal.timeout(8000) : undefined,
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(body)
    });
    const raw = await response.text();
    let payload = {};
    try { payload = raw ? JSON.parse(raw) : {}; } catch (_) {}
    if (!response.ok) {
      if (response.status === 401 && state.refreshToken && !retried) {
        await ensureAccessToken(true);
        return dropbox(path, body, true);
      }
      if (response.status === 401) {
        clearDropboxTokens();
      }
      const requestId = response.headers.get("x-dropbox-request-id");
      const detail = payload.error_summary || payload.error?.[".tag"] || raw || `Dropbox request failed (${response.status}).`;
      throw new Error(requestId ? `${detail} (request ${requestId})` : detail);
    }
    return payload;
  }
  function updateConnection() {
    els.search.disabled = !state.cloud || document.body.classList.contains("is-mobile-settings");
    $("#mobile-search-toggle").disabled = els.search.disabled;
    els.clearSearch.disabled = els.search.disabled || !els.search.value;
    updateQuickActions();
  }
  function playerArtist(track) {
    return track.artist || track.album_artist || "Unknown Artist";
  }
  function playerAlbum(track) {
    return track.album || "";
  }
  function trackTitle(track) {
    return track.title || track.name.replace(/\.[^.]+$/, "");
  }
  function dropboxTrackPath(track) {
    if (!state.libraryFolder?.path_lower || !FlurbCloud.safePath(track.path)) {
      throw new Error("Select this device’s Dropbox music folder in Settings.");
    }
    return `${state.libraryFolder.path_lower}/${track.path}`.normalize("NFC");
  }
  function updateMediaMetadata(track) {
    if (!track || state.restoredTrack || !navigator.mediaSession || !window.MediaMetadata) return;
    const metadata = {
      title: trackTitle(track),
      artist: playerArtist(track),
      album: playerAlbum(track)
    };
    const artwork = state.artworkLinks.get(track.id);
    if (artwork) metadata.artwork = [{ src: artwork }];
    try { navigator.mediaSession.metadata = new MediaMetadata(metadata); } catch (_) {}
  }
  function updatePlayerTitle(track) {
    const title = trackTitle(track);
    if (els.nowTitle.textContent !== title) {
      els.nowTitle.textContent = title;
      updateTitleMarquee();
    }
    updateNowPlayingLabel();
  }
  function updateNowPlayingLabel() {
    const title = els.nowTitle.textContent;
    const action = desktopLayout.matches || !els.artworkViewer.hidden ? "Open folder containing" : "View artwork and controls for";
    els.nowPlayingLink.setAttribute("aria-label", `${action} ${title}`);
  }
  function setPlayerMetadata(track) {
    updatePlayerTitle(track);
    els.nowAlbum.textContent = desktopLayout.matches && playerAlbum(track)
      ? `${playerArtist(track)} — ${playerAlbum(track)}` : playerArtist(track);
    updateMediaMetadata(track);
  }
  function updateTitleMarquee() {
    const viewport = els.nowTitleViewport;
    const title = els.nowTitle;
    viewport.classList.remove("is-overflowing", "is-manual-scrolling");
    viewport.scrollLeft = 0;
    title.style.width = "100%";
    title.style.removeProperty("transform");
    requestAnimationFrame(() => {
      const distance = Math.max(0, title.scrollWidth - viewport.clientWidth);
      if (distance > 2) {
        viewport.style.setProperty("--title-overflow", `-${distance}px`);
        viewport.classList.add("is-overflowing");
      } else viewport.style.removeProperty("--title-overflow");
    });
  }
  function goBackOneFolder() {
    if (state.viewMode === "recent" && state.folderPath !== CATALOG_ROOT) return returnToRecentGrid();
    if (state.viewMode === "playlists" && state.activePlaylistId) return selectPlaylistView(null);
    const root = CATALOG_ROOT;
    if (state.folderPath === root) return;
    const previous = state.folderHistory.pop();
    if (!previous || !(previous.path === root || previous.path.startsWith(`${root}/`))) {
      state.folderHistory = [];
      return loadLibraryFolder();
    }
    loadLibraryFolder(previous.path);
  }
  function goHomeLibrary() {
    if (state.viewMode === "recent" && state.folderPath !== CATALOG_ROOT) return returnToRecentGrid();
    if (state.viewMode === "playlists") return selectPlaylistView(null);
    if (!state.cloud) return;
    state.folderHistory = [];
    history.replaceState({ flurbRootGuard: true }, "", location.href);
    loadLibraryFolder();
  }
  function captureView() {
    saveViewScroll();
    return {
      view: state.viewMode,
      path: state.folderPath,
      playlistId: state.activePlaylistId,
      recentGridReturn: state.recentGridReturn,
      query: els.search.value,
      searchScroll: state.searchScroll,
      limit: state.displayLimit,
      top: catalogScroller().scrollTop
    };
  }
  function restoreView(view) {
    saveViewScroll();
    state.viewMode = view.view;
    state.folderPath = state.catalogFolders.has(view.path) ? view.path : CATALOG_ROOT;
    state.folderHistory = view.view === "library" ? folderAncestors(state.folderPath) : [];
    state.activePlaylistId = state.playlists.some((playlist) => playlist.id === view.playlistId) ? view.playlistId : null;
    state.recentGridReturn = view.recentGridReturn;
    state.searchScroll = view.searchScroll;
    state.displayLimit = view.limit;
    els.search.value = view.query;
    syncSearchState();
    refreshCatalogView(false, Number.isFinite(view.top) ? { top: view.top, limit: view.limit } : null);
    if (view.query && Number.isFinite(view.top)) scrollToSearchLetter(view.top);
  }
  function installHistoryNavigation() {
    history.scrollRestoration = "manual";
    history.replaceState({ flurbRootGuard: true }, "", location.href);
    history.pushState({ flurbRootGuard: true }, "", location.href);
    window.addEventListener("popstate", (event) => {
      if (event.state?.flurbView) return restoreView(event.state.flurbView);
      const root = CATALOG_ROOT;
      const atLibraryRoot = !state.folderPath || state.folderPath === root;
      if (state.viewMode === "playlists" && state.activePlaylistId) {
        goBackOneFolder();
        return;
      }
      if (atLibraryRoot) {
        // Keep iOS standalone-app edge swipes inside Flurb at the library boundary.
        history.pushState({ flurbRootGuard: true }, "", location.href);
        return;
      }
      goBackOneFolder();
    });
  }
  async function handleOAuthReturn() {
    const params = new URLSearchParams(location.search);
    const code = params.get("code");
    if (!code && !params.has("error")) return false;
    history.replaceState({}, document.title, location.pathname + location.hash);
    if (params.has("error")) {
      showNotice("Dropbox sign-in was not completed.", "error");
      return true;
    }
    let pending;
    try { pending = JSON.parse(localStorage.getItem("flurb.dropbox.pkce") || sessionStorage.getItem("flurb.dropbox.pkce") || "null"); } catch (_) {}
    localStorage.removeItem("flurb.dropbox.pkce");
    sessionStorage.removeItem("flurb.dropbox.pkce");
    if (!pending || params.get("state") !== pending.csrf) {
      showNotice("Dropbox sign-in could not be verified.", "error");
      return true;
    }
    try {
      const signedOutAt = localStorage.getItem(DROPBOX_SIGNED_OUT);
      const form = new URLSearchParams({ code, grant_type: "authorization_code", client_id: "b7db4q3upd3kspx", code_verifier: pending.verifier, redirect_uri: pending.redirectUri });
      const response = await fetch("https://api.dropbox.com/oauth2/token", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: form });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error_description || result.error || "Dropbox sign-in failed.");
      if (signedOutAt !== localStorage.getItem(DROPBOX_SIGNED_OUT)) return true;
      state.token = result.access_token;
      if (result.refresh_token) {
        state.refreshToken = result.refresh_token;
        localStorage.setItem("flurb.dropbox.refreshToken", state.refreshToken);
      }
      state.tokenExpiresAt = Date.now() + (Number(result.expires_in) || 14_400) * 1000;
      localStorage.setItem("flurb.dropbox.loginAt", String(Date.now()));
      localStorage.setItem("flurb.dropbox.accessToken", state.token);
      localStorage.setItem("flurb.dropbox.tokenExpiresAt", String(state.tokenExpiresAt));
      sessionStorage.setItem("flurb.dropbox.accessToken", state.token);
      sessionStorage.setItem("flurb.dropbox.tokenExpiresAt", String(state.tokenExpiresAt));
      localStorage.removeItem(DROPBOX_SIGNED_OUT);
      if (window.opener && !window.opener.closed) {
        window.opener.postMessage({ type: "flurb-dropbox-connected" }, location.origin);
        window.close();
        return true;
      }
      location.replace(new URL("./settings.html?connected=1", location.href).href);
    } catch (error) {
      showNotice(friendlyError(error), "error");
    }
    return true;
  }
  function updateQuickActions() {
    if (desktopLayout.matches) updateDesktopNavigation();
    const inlineSettings = document.body.classList.contains("is-mobile-settings");
    els.viewLabel.textContent = inlineSettings ? "Settings" : state.viewMode === "recent" ? "Recently added" : state.viewMode === "favorites" ? "Favorites" : state.viewMode === "playlists" ? "Playlists" : "Library";
    els.viewButton.setAttribute("aria-label", `View: ${els.viewLabel.textContent}`);
    $("#mobile-settings-option").setAttribute("aria-checked", String(inlineSettings));
    els.recentCount.textContent = String(recentAlbumWindow().trackCount);
    els.libraryCount.textContent = String(state.catalog.size);
    els.favoritesCount.textContent = String(state.favorites.size);
    els.playlistsCount.textContent = String(state.playlists.length);
    els.recentOption.setAttribute("aria-checked", String(!inlineSettings && state.viewMode === "recent"));
    els.favoritesOption.setAttribute("aria-checked", String(!inlineSettings && state.viewMode === "favorites"));
    els.playlistsOption.setAttribute("aria-checked", String(!inlineSettings && state.viewMode === "playlists"));
    els.libraryOption.setAttribute("aria-checked", String(!inlineSettings && state.viewMode === "library"));
  }
  function setViewMode(view) {
    if (!desktopLayout.matches && !els.settingsOverlay.hidden) closeSettings(false);
    saveViewScroll();
    if (view !== state.viewMode || state.activePlaylistId) {
      els.search.value = "";
      state.searchScroll = null;
      state.recentGridReturn = null;
      syncSearchState();
      els.clearSearch.disabled = true;
    }
    state.viewMode = view;
    state.activePlaylistId = null;
    state.folderHistory = [];
    els.viewMenu.hidden = true;
    els.viewButton.setAttribute("aria-expanded", "false");
    history.replaceState({ flurbRootGuard: true }, "", location.href);
    loadLibraryFolder();
  }
  const supportsArtwork = (track) => /\.(mp3|flac|m4a)$/i.test(track.name);
  function renderBreadcrumbs() {
    els.breadcrumbs.replaceChildren();
    const scroller = document.createElement("span");
    scroller.className = "breadcrumbs-path";
    const rootSlot = document.createElement("span");
    rootSlot.className = "breadcrumb-root-slot";
    els.breadcrumbs.append(rootSlot, scroller);
    const inlineSettings = document.body.classList.contains("is-mobile-settings");
    const rootLabel = state.viewMode === "recent" ? "recent" : state.viewMode === "favorites" ? "favorites" : state.viewMode === "playlists" ? "playlists" : "lib";
    let foldersDepth = 0;
    const addCrumb = (name, current, onClick, depth = 0, isRoot = false) => {
      const crumb = document.createElement("button");
      crumb.type = "button";
      const rootIcon = inlineSettings ? "settings" : ({ recent: "clock-3", favorites: "heart", playlists: "list-music", library: "library" })[state.viewMode];
      crumb.className = `breadcrumb${isRoot ? " breadcrumb-root" : ""}${isRoot && !inlineSettings && state.viewMode === "favorites" ? " favorites-root" : ""}${current ? " current" : ""}`;
      if (isRoot) {
        crumb.innerHTML = `<i data-lucide="${rootIcon}" aria-hidden="true"></i>`;
        crumb.setAttribute("aria-label", name);
        crumb.title = name;
      } else {
        crumb.textContent = name;
      }
      const distanceFromCurrent = state.viewMode === "playlists" ? (current ? 0 : 1) : Math.max(0, foldersDepth - depth);
      const opacity = Math.max(0.1, 1 - distanceFromCurrent * 0.15);
      crumb.style.setProperty("--breadcrumb-opacity", String(opacity));
      if (opacity < 0.45) crumb.classList.add("is-dark");
      if (current) crumb.setAttribute("aria-current", "page");
      crumb.addEventListener("click", () => {
        if (!els.artworkViewer.hidden) closeArtworkViewer();
        onClick();
      });
      (isRoot ? rootSlot : scroller).append(crumb);
      if (isRoot) renderLucideIcons(crumb);
    };
    if (inlineSettings) {
      addCrumb("Settings", true, () => $("#settings-frame").contentWindow?.scrollTo(0, 0), 0, true);
      return;
    }
    if (state.viewMode === "playlists") {
      const playlist = state.playlists.find((item) => item.id === state.activePlaylistId);
      addCrumb(rootLabel, !playlist, goHomeLibrary, 0, true);
      if (playlist) addCrumb(playlist.name, true, goHomeLibrary, 1);
      return;
    }
    const root = CATALOG_ROOT;
    if (!state.cloud) { els.breadcrumbs.replaceChildren(); return; }
    const folders = [{ path: root, name: "Library" }];
    if (state.viewMode === "library") folders.push(...folderAncestors(state.folderPath));
    if (state.folderPath !== root) folders.push({ path: state.folderPath, name: state.folderName });
    foldersDepth = folders.length - 1;
    folders.forEach((item, index) => addCrumb(index === 0 ? rootLabel : item.name, index === folders.length - 1, index === 0 ? goHomeLibrary : () => {
      state.folderHistory = folders.slice(1, index).map(({ path: folderPath, name }) => ({ path: folderPath, name }));
      loadLibraryFolder(item.path);
    }, index, index === 0));
    scroller.scrollLeft = scroller.scrollWidth;
  }
  function setLibraryLoading(loading) {
    const wasLoading = els.emptyState.classList.contains("is-loading");
    if (loading) {
      els.emptyState.classList.add("is-loading");
      els.emptyState.hidden = false;
      els.emptyState.querySelector("p").textContent = "Loading library…";
      const host = els.emptyGlyph;
      host.innerHTML = '<i id="empty-icon" data-lucide="loader-circle" class="library-loading-icon" aria-hidden="true"></i>';
      renderLucideIcons(host);
    } else if (wasLoading) {
      els.emptyState.classList.remove("is-loading");
      const host = els.emptyGlyph;
      host.innerHTML = '<i id="empty-icon" data-lucide="disc-3" aria-hidden="true"></i>';
      els.emptyState.querySelector("p").textContent = "No tracks";
      renderLucideIcons(host);
    }
  }
  function syncSettingsPlayerClearance() {
    const root = $("#settings-frame").contentDocument?.documentElement;
    if (!root) return;
    const player = els.player.getBoundingClientRect();
    if (document.body.classList.contains("is-mobile-settings") && player.height) {
      root.style.setProperty("--settings-player-clearance", `${Math.max(0, window.innerHeight - player.top) + 10}px`);
    } else root.style.removeProperty("--settings-player-clearance");
  }
  function restoreSettingsScroll() {
    syncSettingsPlayerClearance();
    const frame = $("#settings-frame");
    const saved = Number(localStorage.getItem("flurb.settingsScroll"));
    if (saved > 0) frame.contentWindow.scrollTo({ top: saved, behavior: "instant" });
  }
  function saveSettingsScroll() {
    if (els.settingsOverlay.hidden) return;
    const frame = $("#settings-frame");
    if (frame.contentDocument?.querySelector(".settings-shell")) {
      localStorage.setItem("flurb.settingsScroll", String(frame.contentWindow.scrollY));
    }
  }
  function openSettings() {
    if (!els.artworkViewer.hidden) closeArtworkViewer();
    const frame = $("#settings-frame");
    if (!frame.hasAttribute("src")) {
      frame.addEventListener("load", restoreSettingsScroll, { once: true });
      frame.src = frame.dataset.src;
    }
    els.settingsOverlay.hidden = false;
    updateSettingsPresentation();
    restoreSettingsScroll();
    if (desktopLayout.matches) els.settingsClose.focus();
    sendCloudStatus();
    sendOfflineStatus();
  }
  function updateSettingsPresentation() {
    const inline = !desktopLayout.matches && !els.settingsOverlay.hidden;
    document.body.classList.toggle("is-mobile-settings", inline);
    els.trackList.inert = inline;
    els.settingsOverlay.querySelector(".settings-dialog").setAttribute("aria-modal", String(!inline));
    if (inline) els.search.blur();
    syncSettingsPlayerClearance();
    updateConnection();
    renderBreadcrumbs();
  }
  function closeSettings(restoreFocus = true) {
    saveSettingsScroll();
    els.settingsOverlay.hidden = true;
    updateSettingsPresentation();
    if (restoreFocus) (desktopLayout.matches ? els.settingsButton : els.viewButton).focus();
  }
  function id3FrameSize(bytes, offset, version) {
    if (version === 4) return ((bytes[offset] & 0x7f) << 21) | ((bytes[offset + 1] & 0x7f) << 14) | ((bytes[offset + 2] & 0x7f) << 7) | (bytes[offset + 3] & 0x7f);
    return new DataView(bytes.buffer, bytes.byteOffset + offset, 4).getUint32(0, false);
  }
  function descriptionEnd(bytes, start, encoding) {
    if (encoding === 1 || encoding === 2) {
      for (let index = start; index + 1 < bytes.length; index += 2) {
        if (bytes[index] === 0 && bytes[index + 1] === 0) return index + 2;
      }
      return bytes.length;
    }
    const end = bytes.indexOf(0, start);
    return end < 0 ? bytes.length : end + 1;
  }
  function removeId3Unsynchronization(data) {
    const clean = new Uint8Array(data.length);
    let length = 0;
    for (let index = 0; index < data.length; index += 1) {
      clean[length++] = data[index];
      if (data[index] === 0xff && data[index + 1] === 0) index += 1;
    }
    return clean.subarray(0, length);
  }
  function* id3Frames(buffer) {
    let bytes = new Uint8Array(buffer);
    if (bytes.length < 10 || bytes[0] !== 0x49 || bytes[1] !== 0x44 || bytes[2] !== 0x33) return null;
    const version = bytes[3];
    if (version < 2 || version > 4) return null;
    let tagSize = ((bytes[6] & 0x7f) << 21) | ((bytes[7] & 0x7f) << 14) | ((bytes[8] & 0x7f) << 7) | (bytes[9] & 0x7f);
    let tagEnd = Math.min(bytes.length, 10 + tagSize);
    if (version === 2 && (bytes[5] & 0x40)) return null;
    if (bytes[5] & 0x80) {
      const tag = removeId3Unsynchronization(bytes.subarray(10, tagEnd));
      const clean = new Uint8Array(10 + tag.length);
      clean.set(bytes.subarray(0, 10));
      clean.set(tag, 10);
      bytes = clean;
      tagSize = tag.length;
      tagEnd = 10 + tagSize;
    }
    let offset = 10;
    if ((bytes[5] & 0x40) && version === 3 && offset + 4 <= tagEnd) {
      offset += 4 + new DataView(bytes.buffer, offset, 4).getUint32(0, false);
    } else if ((bytes[5] & 0x40) && version === 4 && offset + 4 <= tagEnd) {
      offset += id3FrameSize(bytes, offset, 4);
    }
    while (offset < tagEnd) {
      const headerSize = version === 2 ? 6 : 10;
      if (offset + headerSize > tagEnd || bytes[offset] === 0) break;
      const frameId = String.fromCharCode(...bytes.subarray(offset, offset + (version === 2 ? 3 : 4)));
      const frameSize = version === 2
        ? (bytes[offset + 3] << 16) | (bytes[offset + 4] << 8) | bytes[offset + 5]
        : id3FrameSize(bytes, offset + 4, version);
      if (!frameSize || offset + headerSize + frameSize > tagEnd) break;
      const payloadStart = offset + headerSize;
      let payload = bytes.subarray(payloadStart, payloadStart + frameSize);
      const frameFlags = version === 2 ? 0 : bytes[offset + 9];
      if ((version === 3 && (frameFlags & 0xc0)) || (version === 4 && (frameFlags & 0x0c))) {
        offset += headerSize + frameSize;
        continue;
      }
      if (version === 3 && (frameFlags & 0x20)) payload = payload.subarray(1);
      if (version === 4 && (frameFlags & 0x40)) payload = payload.subarray(1);
      if (version === 4 && (frameFlags & 0x01)) payload = payload.subarray(4);
      if (version === 4 && (bytes[offset + 9] & 0x02)) payload = removeId3Unsynchronization(payload);
      yield { frameId, payload, version };
      offset += headerSize + frameSize;
    }
  }
  function extractId3Artwork(buffer) {
    for (const { frameId, payload, version } of id3Frames(buffer)) {
      if (frameId === (version === 2 ? "PIC" : "APIC") && payload.length > 5) {
        const encoding = payload[0];
        let imageStart;
        let mime;
        if (version === 2) {
          const imageFormat = String.fromCharCode(...payload.subarray(1, 4)).toLowerCase();
          mime = imageFormat === "png" ? "image/png" : "image/jpeg";
          imageStart = descriptionEnd(payload, 5, encoding);
        } else {
          const mimeEnd = payload.indexOf(0, 1);
          if (mimeEnd < 0 || mimeEnd + 2 >= payload.length) return null;
          mime = new TextDecoder().decode(payload.subarray(1, mimeEnd)).toLowerCase();
          imageStart = descriptionEnd(payload, mimeEnd + 2, encoding);
        }
        if (imageStart < payload.length && mime.startsWith("image/")) {
          return new Blob([payload.subarray(imageStart)], { type: mime });
        }
      }
    }
    return null;
  }
  function showArtworkImage(image, link, trackId) {
    image._flurbArtworkId = trackId;
    image.src = link;
    image.classList.add("has-artwork");
    image.parentElement?.classList.add("has-artwork");
  }
  function clearArtworkImage(image) {
    image._flurbArtworkPending = null;
    image._flurbArtworkId = null;
    image.removeAttribute("src");
    image.classList.remove("has-artwork");
    image.parentElement?.classList.remove("has-artwork");
  }
  const decodedArtworkLinks = new Set();
  function revokeArtworkLink(link) {
    decodedArtworkLinks.delete(link);
    URL.revokeObjectURL(link);
  }
  function setArtworkImage(image, link, trackId) {
    if (!image._flurbArtworkMissing || decodedArtworkLinks.has(link)) {
      image._flurbArtworkPending = null;
      showArtworkImage(image, link, trackId);
      return;
    }
    if (image.getAttribute("src") === link || image._flurbArtworkPending?.link === link) return;
    const pending = { link, trackId };
    image._flurbArtworkPending = pending;
    const incoming = new Image();
    incoming.src = link;
    incoming.decode().then(() => {
      if (state.artworkLinks.get(trackId) !== link) return;
      decodedArtworkLinks.add(link);
      if (image._flurbArtworkPending === pending) showArtworkImage(image, link, trackId);
    }).catch(() => {}).finally(() => {
      if (image._flurbArtworkPending === pending) image._flurbArtworkPending = null;
    });
  }
  function registerTrackArtwork(image, track) {
    image._flurbTrack = track;
    let elements = state.artworkElements.get(track.id);
    if (!elements) state.artworkElements.set(track.id, elements = new Set());
    elements.add(image);
    const cached = state.artworkLinks.get(track.id);
    if (cached) setArtworkImage(image, cached, track.id);
    if (!state.artworkObserver && "IntersectionObserver" in window) {
      state.artworkObserver = new IntersectionObserver((observations) => {
        observations.forEach((observation) => {
          if (!observation.isIntersecting) return;
          state.artworkObserver.unobserve(observation.target);
          const image = observation.target;
          showCachedArtwork(image).then((track) => {
            if (image.isConnected && track) {
              queueTrackArtwork(track, true, state.completedMetadata.has(track.id) && artworkCheckDue(track.id));
            }
          });
        });
      }, { rootMargin: "220px 0px" });
    }
    if (state.artworkObserver) state.artworkObserver.observe(image);
    else queueTrackArtwork(track);
  }
  function queueTrackArtwork(track, prioritize = false, recheck = false) {
    if (!track || !supportsArtwork(track) || !state.token || !state.libraryFolder) return;
    const key = track.id;
    if (state.completedMetadata.has(key) && !recheck) return;
    const queue = state.artworkQueue;
    if (state.artworkLoading.has(key)) {
      if (recheck) state.artworkRechecks.add(key);
      if (prioritize) {
        const index = queue.findIndex((queued) => queued.id === key);
        if (index > 0) queue.unshift(queue.splice(index, 1)[0]);
      }
      return;
    }
    state.artworkLoading.add(key);
    if (prioritize) queue.unshift(track);
    else queue.push(track);
    pumpArtworkQueue();
  }
  function updatePlayerArtwork(track) {
    const link = track && state.artworkLinks.get(track.id);
    if (link) els.playerArtwork.src = link;
    else els.playerArtwork.removeAttribute("src");
    els.playerArtworkShell.classList.toggle("has-artwork", Boolean(link));
    els.playerArtworkButton.disabled = desktopLayout.matches ? !link : !track;
    if (!desktopLayout.matches && !els.artworkViewer.hidden && track && state.viewerTrack?.id !== track.id) {
      state.viewerTrack = track;
      updateViewerArtwork(track);
    }
  }
  function updateViewerArtwork(track) {
    const link = track && state.artworkLinks.get(track.id);
    els.artworkViewerImage.alt = track ? `${trackTitle(track)} artwork` : "";
    if (link) els.artworkViewerImage.src = link;
    else els.artworkViewerImage.removeAttribute("src");
    els.artworkViewerCover.classList.toggle("has-artwork", Boolean(link));
  }
  function openArtworkViewer(track) {
    if (!track || (desktopLayout.matches && !state.artworkLinks.has(track.id))) return;
    state.viewerTrack = track;
    updateViewerArtwork(track);
    els.artworkViewer.hidden = false;
    document.body.classList.add("is-artwork-viewing");
    updateNowPlayingLabel();
    updateTitleMarquee();
    if (desktopLayout.matches) $("#artwork-viewer-close").focus();
    els.playerArtworkButton.setAttribute("aria-label", "Close track artwork");
    const stickyBottom = els.librarySticky.getBoundingClientRect().bottom;
    const playerTop = els.player.getBoundingClientRect().top;
    els.artworkViewer.style.top = `${Math.max(0, stickyBottom)}px`;
    els.artworkViewer.style.bottom = `${Math.max(0, window.innerHeight - playerTop)}px`;
    if (supportsArtwork(track)) queueTrackArtwork(track);
  }
  function closeArtworkViewer() {
    els.artworkViewer.hidden = true;
    document.body.classList.remove("is-artwork-viewing");
    updateNowPlayingLabel();
    updateTitleMarquee();
    els.playerArtworkButton.setAttribute("aria-label", "View current track artwork");
    state.viewerTrack = null;
  }
  function id3TagEnd(buffer) {
    const bytes = new Uint8Array(buffer);
    if (bytes.length < 10 || bytes[0] !== 0x49 || bytes[1] !== 0x44 || bytes[2] !== 0x33 ||
        bytes[3] < 2 || bytes[3] > 4) return 0;
    return 10 + id3FrameSize(bytes, 6, 4);
  }
  function artworkRevision(response) {
    try { return JSON.parse(response.headers.get("Dropbox-API-Result"))?.rev || null; }
    catch (_) { return null; }
  }
  async function readMp3Artwork(track, path, onRevision) {
    const first = await fetchTrackFile(track, `bytes=0-${ARTWORK_HEADER_BYTES - 1}`, false, path);
    onRevision(artworkRevision(first));
    const buffer = await first.arrayBuffer();
    const cover = extractId3Artwork(buffer);
    const tagEnd = id3TagEnd(buffer);
    if (cover || first.status !== 206 || tagEnd <= buffer.byteLength) return cover;
    const tag = await fetchTrackFile(track, `bytes=0-${tagEnd - 1}`, false, path);
    onRevision(artworkRevision(tag));
    return extractId3Artwork(await tag.arrayBuffer());
  }
  function flacPicture(bytes) {
    const data = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    if (data.byteLength < 32) return null;
    const typeEnd = 8 + data.getUint32(4);
    if (typeEnd + 4 > data.byteLength) return null;
    const descriptionEnd = typeEnd + 4 + data.getUint32(typeEnd);
    const imageStart = descriptionEnd + 20;
    if (imageStart > data.byteLength) return null;
    const mime = new TextDecoder().decode(bytes.subarray(8, typeEnd));
    const imageEnd = imageStart + data.getUint32(imageStart - 4);
    if (!mime.startsWith("image/") || imageEnd <= imageStart || imageEnd > data.byteLength) return null;
    return { type: data.getUint32(0), cover: new Blob([bytes.subarray(imageStart, imageEnd)], { type: mime }) };
  }
  function artworkRangeReader(track, path, onRevision, signal) {
    let start = 0;
    let bytes = new Uint8Array();
    return async (offset, length) => {
      if (offset < start || offset + length > start + bytes.length) {
        const response = await fetchTrackFile(track, `bytes=${offset}-${offset + Math.max(length, ARTWORK_HEADER_BYTES) - 1}`, false, path, signal);
        onRevision(artworkRevision(response));
        bytes = new Uint8Array(await response.arrayBuffer());
        start = response.status === 206 ? offset : 0;
      }
      return bytes.subarray(offset - start, offset - start + length);
    };
  }
  async function readFlacArtwork(track, path, onRevision) {
    const read = artworkRangeReader(track, path, onRevision);
    const magic = await read(0, 4);
    if (String.fromCharCode(...magic) !== "fLaC") return null;
    let offset = 4;
    let alternate = null;
    for (let blocks = 0; blocks < 128; blocks += 1) {
      const header = await read(offset, 4);
      if (header.length < 4) return alternate;
      const [flags, high, middle, low] = header;
      const size = (high << 16) | (middle << 8) | low;
      if ((flags & 0x7f) === 6) {
        const picture = flacPicture(await read(offset + 4, size));
        if (picture?.type === 3) return picture.cover;
        alternate ||= picture?.cover || null;
      }
      if (flags & 0x80) return alternate;
      offset += 4 + size;
    }
    return alternate;
  }
  function m4aBoxFinder(read) {
    return async function findBox(type, start, end = Infinity) {
      for (let offset = start, count = 0; offset + 8 <= end && count < 1024; count += 1) {
        const bytes = await read(offset, 16);
        if (bytes.length < 8) return null;
        const header = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
        let size = header.getUint32(0);
        let headerSize = 8;
        if (size === 1) {
          if (bytes.length < 16) return null;
          size = Number(header.getBigUint64(8));
          headerSize = 16;
        } else if (size === 0) size = end - offset;
        const next = offset + size;
        if (!Number.isSafeInteger(next) || size < headerSize || next > end) return null;
        if (String.fromCharCode(...bytes.subarray(4, 8)) === type) return { start: offset + headerSize, end: next };
        offset = next;
      }
      return null;
    };
  }
  async function m4aMetadataList(findBox) {
    const movie = await findBox("moov", 0);
    if (!movie) return null;
    const userData = await findBox("udta", movie.start, movie.end);
    const metadata = (userData && await findBox("meta", userData.start, userData.end)) ||
      await findBox("meta", movie.start, movie.end);
    if (!metadata) return null;
    return findBox("ilst", metadata.start + 4, metadata.end);
  }
  async function readM4aArtwork(track, path, onRevision) {
    const read = artworkRangeReader(track, path, onRevision);
    const findBox = m4aBoxFinder(read);
    const list = await m4aMetadataList(findBox);
    if (!list) return null;
    const cover = await findBox("covr", list.start, list.end);
    if (!cover) return null;
    for (let offset = cover.start; offset < cover.end;) {
      const data = await findBox("data", offset, cover.end);
      if (!data) return null;
      offset = data.end;
      const length = data.end - data.start - 8;
      if (length <= 0 || length > 16 * 1024 * 1024) continue;
      const header = await read(data.start, 8);
      if (header.length !== 8) continue;
      const type = new DataView(header.buffer, header.byteOffset, 8).getUint32(0) & 0xffffff;
      const mime = { 13: "image/jpeg", 14: "image/png", 27: "image/bmp" }[type];
      if (!mime) continue;
      const image = await read(data.start + 8, length);
      if (image.length === length) return new Blob([image], { type: mime });
    }
    return null;
  }
  function updateTrackRowTitle(row, track) {
    const title = trackTitle(track);
    const playing = Boolean(row.querySelector(".playing-speaker, .desktop-track-speaker:not([hidden])"));
    row.setAttribute("aria-label", `${playing ? "Now playing" : "Play"} ${title}`);
    row.querySelector(".track-name").textContent = title;
    row.querySelector(".track-favorite").setAttribute("aria-label",
      state.favorites.has(track.id) ? `Remove ${title} from favorites` : `Favorite ${title}`);
    row.querySelector(".track-more")?.setAttribute("aria-label", `More actions for ${title}`);
  }
  function isRecentlyAddedGrid() {
    return Boolean(state.cloudSnapshot && state.viewMode === "recent" && state.folderPath === CATALOG_ROOT);
  }
  function nextRecentArtworkTrack() {
    if (!isRecentlyAddedGrid() || !state.token || !state.libraryFolder || !navigator.onLine) return null;
    const albums = recentAlbums("");
    if (state.recentArtworkPreload?.albums !== albums) {
      state.recentArtworkPreload = { albums, index: 0, candidates: null };
    }
    const preload = state.recentArtworkPreload;
    while (preload.index < albums.length) {
      const album = albums[preload.index];
      preload.candidates ??= artworkCandidates(album).slice(0, 3);
      if (!album.tracks.some((track) => state.artworkLinks.has(track.id))) {
        while (preload.candidates.length) {
          const track = preload.candidates[0];
          // A visible tile is already trying this track. Wait for its result.
          if (state.artworkLoading.has(track.id)) return null;
          preload.candidates.shift();
          if (!state.completedMetadata.has(track.id)) return track;
        }
      }
      preload.index += 1;
      preload.candidates = null;
    }
    return null;
  }
  function publishArtwork(track, cover) {
    const previous = state.artworkLinks.get(track.id);
    const link = cover ? URL.createObjectURL(cover) : null;
    if (link) state.artworkLinks.set(track.id, link);
    else state.artworkLinks.delete(track.id);
    const bound = state.artworkElements.get(track.id);
    const images = new Set(bound);
    for (const image of state.recentArtworkElements.get(recentAlbumPath(track)) || []) images.add(image);
    for (const image of images) {
      const selectedId = image._flurbArtworkPending?.trackId || image._flurbArtworkId;
      if (!image.isConnected || (selectedId !== track.id && state.artworkLinks.has(selectedId))) continue;
      if (link) {
        state.artworkObserver?.unobserve(image);
        setArtworkImage(image, link, track.id);
      } else {
        clearArtworkImage(image);
        if (image._flurbArtworkMissing) {
          bound?.delete(image);
          image._flurbArtworkMissing();
        }
      }
    }
    if (state.current?.id === track.id) {
      updateMediaMetadata(state.current);
      updatePlayerArtwork(state.current);
    }
    if (state.viewerTrack?.id === track.id) updateViewerArtwork(state.viewerTrack);
    if (trackInfo.open && trackInfoTarget?.track.id === track.id) updateTrackInfoArtwork(track);
    if (previous) revokeArtworkLink(previous);
  }
  function artworkCacheKey(folder, path) {
    return JSON.stringify([folder.id, path]);
  }
  function artworkTrackIsCurrent(track, folder) {
    return folder === state.libraryFolder && state.catalog.get(track.id)?.path === track.path;
  }
  async function showCachedArtwork(image) {
    const folder = state.libraryFolder;
    const initial = image._flurbTrack;
    if (!folder?.path_lower || !initial || !supportsArtwork(initial)) return initial;
    const shown = state.catalog.get(image._flurbArtworkId);
    if (shown && state.artworkLinks.has(shown.id)) return shown;
    const albumCandidates = image._flurbArtworkCandidates;
    const start = albumCandidates?.findIndex(track => track.id === initial.id) ?? -1;
    const candidates = start >= 0 ? albumCandidates.slice(start, start + 3) : [initial];
    const records = await Promise.all(candidates.map((track) =>
      FlurbArtworkCache.get(artworkCacheKey(folder, dropboxTrackPath(track))).catch(() => null)));
    if (!image.isConnected || folder !== state.libraryFolder) return null;
    for (const [index, track] of candidates.entries()) {
      if (!artworkTrackIsCurrent(track, folder)) continue;
      if (!state.artworkLinks.has(track.id) && !state.completedMetadata.has(track.id) && records[index]?.cover) {
        publishArtwork(track, records[index].cover);
      }
      const link = state.artworkLinks.get(track.id);
      if (link) {
        setArtworkImage(image, link, track.id);
        return track;
      }
    }
    return initial;
  }
  async function loadArtwork(track, folder) {
    const path = dropboxTrackPath(track);
    const key = artworkCacheKey(folder, path);
    const isCurrent = () => artworkTrackIsCurrent(track, folder);
    const cached = await FlurbArtworkCache.get(key).catch(() => null);
    if (!isCurrent()) return;
    if (cached?.cover && !state.artworkLinks.has(track.id)) publishArtwork(track, cached.cover);
    if (!navigator.onLine || !state.token) return;

    let revision = null;
    if (cached?.revision) {
      const metadata = await dropbox("/files/get_metadata", { path });
      revision = metadata.rev;
      if (!isCurrent()) return;
      if (revision && revision === cached.revision) {
        state.completedMetadata.add(track.id);
        state.artworkCheckedAt.set(track.id, Date.now());
        if (!cached.cover) publishArtwork(track, null);
        return;
      }
    }
    const extension = track.name.split(".").at(-1).toLowerCase();
    const readArtwork = { flac: readFlacArtwork, mp3: readMp3Artwork, m4a: readM4aArtwork }[extension];
    const cover = await readArtwork(track, path, (value) => { if (value) revision = value; });
    if (!isCurrent()) return;
    state.completedMetadata.add(track.id);
    state.artworkCheckedAt.set(track.id, Date.now());
    publishArtwork(track, cover);
    if (!revision) {
      try { revision = (await dropbox("/files/get_metadata", { path })).rev; }
      catch (_) {}
    }
    if (isCurrent()) await FlurbArtworkCache.put(key, cover, revision || null).catch(() => {});
  }
  function pumpArtworkQueue() {
    while (!state.loadingTrack && state.activeArtworkDownloads < 2) {
      let track = state.artworkQueue.shift();
      const preload = !track;
      if (preload) {
        // Leave room for visible artwork and the player when preloading.
        if (state.preloadingArtwork) return;
        track = nextRecentArtworkTrack();
        if (!track) return;
        state.preloadingArtwork = true;
        state.artworkLoading.add(track.id);
      }
      state.activeArtworkDownloads += 1;
      loadArtwork(track, state.libraryFolder).catch(() => {}).finally(() => {
        state.artworkLoading.delete(track.id);
        state.activeArtworkDownloads -= 1;
        if (preload) state.preloadingArtwork = false;
        if (state.artworkRechecks.delete(track.id)) queueTrackArtwork(state.catalog.get(track.id), true, true);
        pumpArtworkQueue();
      });
    }
  }
  function artworkCheckDue(id) {
    return Date.now() - (state.artworkCheckedAt.get(id) || 0) >= ARTWORK_REVISION_INTERVAL;
  }
  function checkVisibleArtwork(force = false) {
    if (!state.token || !state.libraryFolder || !navigator.onLine || document.hidden) return;
    const ids = new Set([state.current?.id]);
    const list = (desktopLayout.matches ? els.tableScroll : els.trackList).getBoundingClientRect();
    const collect = (image, id) => {
      const rect = image.getBoundingClientRect();
      if (rect.height && rect.bottom > Math.max(0, list.top) && rect.top < Math.min(window.innerHeight, list.bottom)) ids.add(id);
    };
    for (const [id, images] of state.artworkElements) for (const image of images) collect(image, id);
    for (const images of state.recentArtworkElements.values()) {
      for (const image of images) {
        const id = image._flurbArtworkId || image._flurbTrack?.id;
        if (id) collect(image, id);
      }
    }
    for (const id of ids) {
      if (!id || (!force && (state.artworkLoading.has(id) || !artworkCheckDue(id)))) continue;
      queueTrackArtwork(state.catalog.get(id), false, true);
    }
  }
  function addedDate(track) {
    if (Number.isFinite(track.flurb_added)) return track.flurb_added;
    return Number.isFinite(track.added) ? track.added : -Infinity;
  }
  function recentCutoff() {
    const cutoff = state.cloudSnapshot?.recentCutoff;
    if (Number.isSafeInteger(cutoff?.timestamp)) return cutoff.timestamp;
    // Match Rust's minute bucket and Apple-epoch Date Added values.
    const now = Math.floor(Date.now() / 60000) * 60 - APPLE_EPOCH_OFFSET;
    return now - (cutoff?.period === "week" ? 7 : 30) * 86400;
  }
  let offlinePlan;
  let offlineCutoff;
  let offlineTask;
  let offlineDownload;
  let offlineSaved = new Set();
  let offlineBytes = 0;
  let offlineCategoryBytes = {};
  function addOfflineCategoryBytes(plan, key, size) {
    for (const category of plan.membership.get(key)) {
      offlineCategoryBytes[category] = (offlineCategoryBytes[category] || 0) + size;
    }
  }
  let offlineCompletionPending = false;
  let offlineClear;
  let offlineRetryAt = Infinity;
  let offlineStatus = { phase: "off", saved: 0, total: 0 };
  const offlinePlayerProgress = $("#offline-player-progress");
  const offlinePlayerBar = $("#offline-player-bar");
  const offlineMimeTypes = {
    aac: "audio/aac", aif: "audio/aiff", aiff: "audio/aiff", alac: "audio/mp4",
    flac: "audio/flac", m4a: "audio/mp4", mp3: "audio/mpeg", mp4: "audio/mp4",
    oga: "audio/ogg", ogg: "audio/ogg", opus: "audio/ogg", wav: "audio/wav", webm: "audio/webm"
  };
  const savedIcon = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 21h20M4 10l5 5L20 4"/></svg>';
  $("#now-saved").innerHTML = savedIcon;
  function offlineTrackKey(track) {
    if (!track || !state.cloud || !state.libraryFolder) return null;
    const { origin, id } = state.cloud;
    const folder = state.libraryFolder;
    return JSON.stringify([origin, id, folder.id || folder.path_lower, folder.path_lower, track.path]);
  }
  function isSavedOffline(track) {
    return Boolean(offlinePlan?.enabled && offlineSaved.has(offlineTrackKey(track)));
  }
  function updateSavedIcons() {
    els.tableBody.querySelectorAll(".track-saved").forEach((icon) => {
      icon.hidden = !isSavedOffline(state.catalog.get(icon.closest(".track-row").dataset.trackId));
    });
    updatePlayerSavedIcon();
  }
  function updatePlayerSavedIcon() {
    const icon = $("#now-saved");
    const hidden = !isSavedOffline(state.current);
    if (icon.hidden !== hidden) {
      icon.hidden = hidden;
      updateTitleMarquee();
    }
  }
  function sendOfflineStatus() {
    if (els.settingsOverlay.hidden) return;
    $("#settings-frame").contentWindow?.postMessage({ type: "flurb-offline-audio-status", ...offlineStatus }, location.origin);
  }
  function setOfflineStatus(phase, total, track) {
    offlineStatus = { phase, saved: offlineSaved.size, total, bytes: offlineBytes, categoryBytes: offlineCategoryBytes, title: track ? trackTitle(track) : "" };
    offlinePlayerBar.max = total || 1;
    offlinePlayerBar.value = offlineStatus.saved;
    offlinePlayerProgress.hidden = phase !== "downloading" || !total;
    updateDesktopSyncIndicator();
    sendOfflineStatus();
  }
  function announceOfflineCompletion() {
    const { phase, saved, total } = offlineStatus;
    if (!offlineCompletionPending || document.hidden || !offlinePlan?.enabled ||
        phase !== "ready" || total === 0 || saved !== total) return;
    offlineCompletionPending = false;
    toast("Your downloads are ready for offline playback.", "success");
  }
  function offlineLibraryKey() { return JSON.stringify([state.cloud?.origin, state.cloud?.id]); }
  function configureOfflineAudio(categories = FlurbOfflineAudio.enabledCategories()) {
    updatePlaylistDownloadIcons(categories.includes("playlists"));
    const enabled = categories.length > 0;
    const connected = Boolean(state.cloud && state.token && state.libraryFolder);
    const waiting = enabled && connected && !state.cloudSnapshot;
    offlineCutoff = recentCutoff();
    const tracks = new Map();
    const membership = new Map();
    if (enabled && connected && !waiting) {
      const include = (category, track) => {
        if (!track) return;
        const key = offlineTrackKey(track);
        tracks.set(key, track);
        if (!membership.has(key)) membership.set(key, new Set());
        membership.get(key).add(category);
      };
      if (categories.includes("recent")) {
        for (const track of [...state.catalog.values()].filter(track => addedDate(track) >= offlineCutoff).sort(recentlyAdded)) include("recent", track);
      }
      if (categories.includes("favorites")) {
        for (const id of state.favorites) include("favorites", state.catalog.get(id));
      }
      if (categories.includes("playlists")) {
        const excluded = FlurbOfflineAudio.exclusions(offlineLibraryKey());
        for (const playlist of state.playlists) {
          if (!excluded.has(playlist.id)) for (const track of playlist.tracks) include("playlists", track);
        }
      }
    }
    const online = navigator.onLine;
    const previous = offlinePlan;
    if (previous?.enabled === enabled && previous.connected === connected && previous.waiting === waiting &&
        previous.online === online && previous.tracks.size === tracks.size &&
        [...membership].every(([key, categories]) => {
          const old = previous.membership.get(key);
          return old?.size === categories.size && [...categories].every(category => old.has(category));
        }) && Date.now() < offlineRetryAt) return;
    offlinePlan = { enabled, connected, waiting, tracks, membership, online };
    if (!enabled) offlineCompletionPending = false;
    if (!enabled || !connected || !online || !tracks.size) {
      offlinePlayerProgress.hidden = true;
      updateDesktopSyncIndicator();
    }
    if (offlineDownload && (!tracks.has(offlineDownload.key) || !offlinePlan.online)) offlineDownload.controller.abort();
    if (!enabled && previous?.enabled !== false) {
      // Queue deletion immediately so a quick re-enable cannot keep the old cache.
      offlineClear = FlurbOfflineAudio.clear().then(() => true, () => false);
    }
    for (const key of offlineSaved) {
      if (!tracks.has(key)) {
        offlineSaved.delete(key);
        state.playbackLinks.delete(`saved:${key}`);
      }
    }
    updateSavedIcons();
    runOfflineAudio();
  }
  function runOfflineAudio() {
    if (offlineTask) return;
    let handled;
    offlineTask = (async () => {
      while (handled !== offlinePlan) {
        handled = offlinePlan;
        const { enabled, connected, waiting, tracks, online } = handled;
        offlineRetryAt = Infinity;
        const clearing = offlineClear;
        if (clearing) {
          const cleared = await clearing;
          if (offlineClear === clearing) offlineClear = null;
          if (cleared) offlineBytes = 0;
          if (handled !== offlinePlan) continue;
          if (!cleared && !enabled) {
            setOfflineStatus("clear-error", 0);
            continue;
          }
        }
        offlineCategoryBytes = {};
        if (!enabled || !connected || waiting) {
          setOfflineStatus(!enabled ? "off" : waiting ? "waiting" : "connect", 0);
          continue;
        }
        try {
          const { saved, bytes, sizes } = await FlurbOfflineAudio.keep(tracks);
          if (handled !== offlinePlan) continue;
          offlineSaved = saved;
          offlineBytes = bytes;
          for (const [key, size] of sizes) addOfflineCategoryBytes(handled, key, size);
          updateSavedIcons();
          const needsDownloads = saved.size < tracks.size;
          let phase = !online && needsDownloads ? "offline" : "ready";
          if (online) {
            for (const [key, track] of tracks) {
              if (handled !== offlinePlan) break;
              if (saved.has(key)) continue;
              const controller = new AbortController();
              offlineDownload = { key, controller };
              setOfflineStatus("downloading", tracks.size, track);
              try {
                const response = await fetchTrackFile(track, null, false, dropboxTrackPath(track), controller.signal);
                const downloaded = await response.blob();
                if (controller.signal.aborted || !offlinePlan.tracks.has(key)) continue;
                if (!downloaded.size) throw new Error("Dropbox returned an empty file.");
                const extension = track.name.split(".").at(-1).toLowerCase();
                const blob = downloaded.type.startsWith("audio/") || !offlineMimeTypes[extension]
                  ? downloaded : downloaded.slice(0, downloaded.size, offlineMimeTypes[extension]);
                await FlurbOfflineAudio.put(key, blob);
                if (handled === offlinePlan) {
                  saved.add(key);
                  addOfflineCategoryBytes(handled, key, blob.size);
                  offlineBytes += blob.size;
                  offlineCompletionPending = true;
                  updateSavedIcons();
                }
              } catch (error) {
                if (controller.signal.aborted) continue;
                phase = error?.name === "QuotaExceededError" ? "storage" : "retry";
                if (phase === "storage") break;
              } finally {
                offlineDownload = null;
              }
            }
          }
          if (handled !== offlinePlan) continue;
          if (phase === "retry") offlineRetryAt = Date.now() + 60000;
          setOfflineStatus(phase, tracks.size);
          announceOfflineCompletion();
        } catch (_) {
          if (handled === offlinePlan) setOfflineStatus("error", tracks.size);
        }
      }
    })().finally(() => {
      offlineTask = null;
      if (handled !== offlinePlan) runOfflineAudio();
    });
  }
  const recentlyAdded = (a, b) => addedDate(b) - addedDate(a);
  const artistName = (track) => track.album_artist?.trim() || track.artist?.trim() || "Unknown Artist";
  const artistPath = (track) => `${CATALOG_ROOT}/${encodeURIComponent(artistName(track))}`;
  const albumPath = (track) => track.album?.trim()
    ? `${artistPath(track)}/${encodeURIComponent(track.album.trim())}` : artistPath(track);

  function compilationAlbumPath(track) {
    const album = track.album?.trim().normalize("NFC").toLowerCase();
    if (!track.compilation || !album || album === "unknown album") return null;
    // Like Rust's album browser, use the compilation title regardless of performer.
    // One artwork tile represents the whole release, including all discs.
    return `${CATALOG_ROOT}/@compilation-${encodeURIComponent(album)}`;
  }

  function catalogFolder(path, name, parent) {
    if (state.catalogFolders.has(path)) return state.catalogFolders.get(path);
    const folder = { path_lower: path, name, folders: [], tracks: [] };
    state.catalogFolders.set(path, folder);
    if (parent) parent.folders.push(folder);
    return folder;
  }

  function applyCloudSnapshot(snapshot, config) {
    if (config !== state.cloud || snapshot.generation <= (state.cloudSnapshot?.generation ?? -1)) return;
    const scroll = catalogScroller();
    const offset = scroll.scrollTop;
    const previousScrollKey = activeScrollKey;
    const previous = state.cloudSnapshot;
    const updatedArtworkInventory = previous && snapshot.artworkInventory !== previous.artworkInventory;
    state.cloudSnapshot = snapshot;
    if (previous && previous.viewTrackedGeneration === previous.generation &&
        snapshot.viewTrackedGeneration === snapshot.generation && previous.viewRevision === snapshot.viewRevision) {
      if (updatedArtworkInventory) {
        state.artworkCheckedAt.clear();
        checkVisibleArtwork(true);
      }
      return;
    }
    state.recentAlbumCache = null;
    const oldCatalog = state.catalog;
    const artworkUpdates = [];
    state.catalog = new Map();
    state.catalogFolders = new Map();
    state.favorites = new Set();
    const root = catalogFolder(CATALOG_ROOT, "Library");
    for (const raw of snapshot.tracks.values()) {
      const track = { ...raw, name: raw.path.split("/").at(-1) };
      state.catalog.set(track.id, track);
      const old = oldCatalog.get(track.id);
      if (old && (state.completedMetadata.has(track.id) || state.artworkLoading.has(track.id) || state.artworkLinks.has(track.id)) &&
          Object.keys(track).some((field) => field !== "favorite" && old[field] !== track[field])) {
        if (old.path !== track.path) {
          const link = state.artworkLinks.get(track.id);
          if (link) revokeArtworkLink(link);
          state.artworkLinks.delete(track.id);
        }
        state.completedMetadata.delete(track.id);
        artworkUpdates.push(track);
      }
      if (track.favorite) state.favorites.add(track.id);
      const artist = catalogFolder(artistPath(track), artistName(track), root);
      const album = albumPath(track);
      const folder = album === artist.path_lower ? artist : catalogFolder(album, track.album.trim(), artist);
      folder.tracks.push(track);
      const recentAlbum = recentAlbumPath(track);
      if (recentAlbum !== album) catalogFolder(recentAlbum, recentAlbumName(track)).tracks.push(track);
    }
    state.playlists = [...snapshot.playlists.values()].map((playlist) => {
      const members = playlist.smart_rule === "hearted" ? [...state.favorites] : snapshot.members.get(playlist.id) || [];
      return { ...playlist, tracks: members.map((id) => state.catalog.get(id)).filter(Boolean) };
    });
    if (state.activePlaylistId && !snapshot.playlists.has(state.activePlaylistId)) state.activePlaylistId = null;
    if (!state.catalogFolders.has(state.folderPath)) {
      state.folderPath = state.folderHistory.reverse().find((folder) => state.catalogFolders.has(folder.path))?.path || CATALOG_ROOT;
      state.folderHistory = folderAncestors(state.folderPath);
      state.recentGridReturn = null;
    }
    if (state.current && state.catalog.has(state.current.id)) {
      state.current = state.catalog.get(state.current.id);
      if (state.loadingTrack) updatePlayerTitle(state.current);
      else setPlayerMetadata(state.current);
      updatePlayerArtwork(state.current);
    } else if (!state.current) restoreLastTrack();
    configureOfflineAudio();
    prepareNextTrack();
    refreshCatalogView(false);
    if (previousScrollKey && previousScrollKey === activeScrollKey) scroll.scrollTo({ top: offset, behavior: "instant" });
    for (const track of artworkUpdates) queueTrackArtwork(track, false, true);
    if (updatedArtworkInventory) {
      state.artworkCheckedAt.clear();
      checkVisibleArtwork(true);
    }
  }

  function folderAncestors(path) {
    const segments = path.split("/").slice(2, -1);
    const folders = [];
    let parent = CATALOG_ROOT;
    for (const segment of segments) {
      parent += `/${segment}`;
      const folder = state.catalogFolders.get(parent);
      if (folder) folders.push({ path: parent, name: folder.name });
    }
    return folders;
  }

  function refreshCatalogView(scrollSearch = true, position = null) {
    const key = scrollViewKey();
    const change = key !== activeScrollKey;
    activeScrollKey = key;
    const saved = position || (change && key ? readViewScroll(key) || { top: 0, limit: 100 } : null);
    if (saved) state.displayLimit = saved.limit;

    const folder = state.catalogFolders.get(state.folderPath);
    state.folderName = folder?.name || "Library";
    state.entries = state.viewMode === "library" ? folder?.folders || [] : [];
    state.tracks = folder?.tracks || [];
    updateConnection();
    updateFavoriteButton();
    renderBreadcrumbs();
    renderTracks(scrollSearch && !saved);
    if (saved) catalogScroller().scrollTo({ top: saved.top, behavior: "instant" });
    schedulePlaybackWarmup();
  }

  function loadLibraryFolder(path = CATALOG_ROOT) {
    saveViewScroll();
    if (path !== state.folderPath) {
      els.search.value = "";
      state.searchScroll = null;
      syncSearchState();
    }
    state.folderPath = path;
    refreshCatalogView();
  }

  const cloudStatusLabels = {
    connecting: "Connecting to Turso",
    syncing: "Syncing with Turso",
    synced: "Synced with Turso",
    pending: "Turso changes pending",
    paused: "Turso sync paused",
    offline: "Turso offline"
  };
  function updateDesktopSyncIndicator() {
    const status = $("#desktop-sync-status");
    const downloading = !offlinePlayerProgress.hidden;
    const { saved, total } = offlineStatus;
    const label = downloading ? `Downloading offline audio: ${saved} of ${total} tracks saved`
      : cloudStatusLabels[state.cloudPhase] || "Turso is not connected";
    status.dataset.phase = downloading ? "downloading" : state.cloudPhase;
    status.title = label;
    $("#desktop-sync-label").textContent = label;
    $("#desktop-download-meter").setAttribute("stroke-dashoffset", downloading ? String(100 * (1 - saved / total)) : "100");
  }
  function sendCloudStatus() {
    updateDesktopSyncIndicator();
    const mobileSync = $("#mobile-sync-status");
    const label = cloudStatusLabels[state.cloudPhase] || "Turso is not connected";
    mobileSync.dataset.phase = state.cloudPhase;
    mobileSync.title = label;
    $("#mobile-sync-label").textContent = label;
    if (els.settingsOverlay.hidden) return;
    $("#settings-frame").contentWindow?.postMessage({
      type: "flurb-turso-status",
      config: state.cloud,
      phase: state.cloudPhase,
      message: state.cloudStatus,
      lastSyncAt: state.cloudLastSyncAt,
      queued: state.cloudSnapshot?.pending.length ?? null
    }, location.origin);
  }

  function setCloudStatus(phase, message = "") {
    state.cloudPhase = phase;
    state.cloudStatus = message;
    sendCloudStatus();
  }

  function setCloudSpinner(syncing) {
    els.settingsButton.classList.toggle("is-syncing", syncing);
    els.settingsButton.setAttribute("aria-label", syncing ? "Settings, syncing with Turso" : "Settings");
    els.settingsButton.title = syncing ? "Settings, syncing with Turso" : "Settings";
  }

  let runningCloud;
  let cloudSyncRequested = false;
  const cloudPollInterval = 10000;
  let nextCloudPoll = 0;
  let cloudFailureCount = 0;
  async function syncCloud() {
    cloudSyncRequested = true;
    if (runningCloud || !state.cloud) return;
    runningCloud = true;
    try {
      while (cloudSyncRequested && state.cloud) {
        cloudSyncRequested = false;
        const config = state.cloud;
        try {
          if (!navigator.onLine) {
            setCloudStatus("offline");
            continue;
          }
          setCloudSpinner(true);
          setCloudStatus("syncing");
          const syncedAt = await FlurbCloud.sync(config, (snapshot) => applyCloudSnapshot(snapshot, config));
          if (config === state.cloud) {
            cloudFailureCount = 0;
            nextCloudPoll = Date.now() + cloudPollInterval;
            if (syncedAt) state.cloudLastSyncAt = syncedAt;
            setCloudStatus(state.cloudSnapshot?.pending.length ? "pending" : "synced");
          }
        } catch (error) {
          if (config !== state.cloud) continue;
          if (navigator.onLine) {
            cloudFailureCount += 1;
            nextCloudPoll = Date.now() + Math.min(60000, cloudPollInterval * 2 ** Math.min(cloudFailureCount, 3));
            setCloudStatus("paused", error.message || "Could not reach Turso.");
            if (!state.cloudSnapshot?.cursor && !state.catalog.size) showNotice(`Turso sync paused. ${state.cloudStatus}`, "error");
          } else setCloudStatus("offline");
        }
      }
    } finally {
      setCloudSpinner(false);
      runningCloud = false;
    }
  }

  async function loadCloudConfig() {
    const config = FlurbCloud.readConfig();
    if (config?.origin === state.cloud?.origin && config?.id === state.cloud?.id) {
      if (!offlinePlan) configureOfflineAudio();
      syncCloud();
      return;
    }
    saveViewScroll();
    if (state.restoredTrack) {
      state.restoredTrack = false;
      state.current = null;
      closeArtworkViewer();
      els.nowTitle.textContent = "Nothing playing yet";
      els.nowAlbum.textContent = "";
      updatePlayerArtwork(null);
      updateFavoriteButton();
      updateTransport();
    }
    state.cloud = config;
    cloudFailureCount = 0;
    nextCloudPoll = 0;
    recentAlbumTiles.clear();
    state.cloudSnapshot = null;
    state.recentAlbumCache = null;
    state.cloudStatus = "";
    state.cloudPhase = config ? "connecting" : "";
    state.cloudLastSyncAt = null;
    state.folderPath = CATALOG_ROOT;
    state.folderHistory = [];
    state.activePlaylistId = null;
    state.recentGridReturn = null;
    state.playback = null;
    hideNotice();
    state.catalog = new Map();
    state.catalogFolders = new Map();
    state.favorites = new Set();
    state.playlists = [];
    configureOfflineAudio();
    refreshCatalogView();
    sendCloudStatus();
    if (!config) return;
    try {
      const [snapshot, lastSyncAt] = await Promise.all([FlurbCloud.load(config), FlurbCloud.lastSyncAt(config)]);
      if (config !== state.cloud) return;
      state.cloudLastSyncAt = Math.max(state.cloudLastSyncAt || 0, lastSyncAt || 0) || null;
      applyCloudSnapshot(snapshot, config);
      sendCloudStatus();
    } catch (error) {
      showNotice(error.message || "Could not open the Turso cache.", "error");
    }
    syncCloud();
  }

  async function editCloud(buildEvents) {
    const config = state.cloud;
    if (!config) {
      openSettings();
      return false;
    }
    try {
      applyCloudSnapshot(await FlurbCloud.edit(config, buildEvents), config);
      sendCloudStatus();
      syncCloud();
      return config === state.cloud;
    } catch (error) {
      showNotice(error.message || "Could not save the edit.", "error");
      return false;
    }
  }
  let filteredView;
  function filteredTracks() {
    const context = playbackContext();
    const cutoff = state.viewMode === "recent" ? recentCutoff() : null;
    if (filteredView?.catalog === state.catalog && filteredView.context === context && filteredView.cutoff === cutoff) {
      return filteredView.tracks;
    }
    const query = els.search.value.trim().toLocaleLowerCase();
    const visible = visibleTracks();
    const tracks = query ? visible.filter((track) =>
      [trackTitle(track), track.name, playerArtist(track)].some((name) => name.toLocaleLowerCase().includes(query))) : visible;
    filteredView = { catalog: state.catalog, context, cutoff, tracks };
    return tracks;
  }
  function visibleTracks() {
    if (state.viewMode === "favorites") {
      return [...state.favorites].map((id) => state.catalog.get(id)).sort((a, b) =>
        compareTrackNames(playerArtist(a), playerArtist(b)) || compareTrackNames(trackTitle(a), trackTitle(b)));
    }
    if (state.viewMode === "recent") {
      const cutoff = recentCutoff();
      const root = state.folderPath === CATALOG_ROOT;
      const tracks = root ? [...state.catalog.values()] : state.tracks;
      return tracks.filter((track) => addedDate(track) >= cutoff).sort(root ? recentlyAdded : albumTrackOrder);
    }
    if (state.viewMode === "playlists") return state.playlists.find((playlist) => playlist.id === state.activePlaylistId)?.tracks || [];
    return state.tracks;
  }
  function libraryLetter(name) {
    const first = String(name || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").charAt(0).toUpperCase();
    return /^[A-Z]$/.test(first) ? first : "Unknown";
  }
  function makeLibraryLetterRow(letter) {
    const row = document.createElement("div");
    row.className = `library-row library-letter-row${letter === "Unknown" ? " is-unknown" : ""}`;
    row.dataset.letter = letter;
    row.setAttribute("role", "separator");
    row.setAttribute("aria-label", letter);
    const marker = document.createElement("span");
    marker.className = "library-letter-marker";
    marker.textContent = letter;
    row.append(marker);
    return row;
  }
  function groupRowsByLetter(rows, includeUnknown) {
    const groups = new Map();
    rows.forEach((row) => {
      const letter = libraryLetter(row.kind === "track" ? trackTitle(row.item) : row.item.name);
      if (letter === "Unknown" && !includeUnknown) {
        if (!groups.has("#")) groups.set("#", []);
        groups.get("#").push(row);
        return;
      }
      if (!groups.has(letter)) groups.set(letter, []);
      groups.get(letter).push(row);
    });
    const letters = [...groups.keys()].filter((letter) => letter !== "#").sort((a, b) => a === "Unknown" ? 1 : b === "Unknown" ? -1 : a.localeCompare(b));
    const ordered = [];
    letters.forEach((letter) => ordered.push({ kind: "letter", letter }, ...groups.get(letter)));
    ordered.push(...(groups.get("#") || []));
    return ordered;
  }
  function searchLetter() {
    const query = els.search.value.trim();
    return query ? libraryLetter(query) : "";
  }
  let searchScrollFrame;
  function scrollToSearchLetter(savedTop = null) {
    const context = playbackContext();
    cancelAnimationFrame(searchScrollFrame);
    searchScrollFrame = requestAnimationFrame(() => {
      if (!els.search.value.trim() || context !== playbackContext()) return;
      const first = searchLetter();
      const target = els.tableBody.querySelector(`.library-letter-row[data-letter="${first}"]`) ||
        els.tableBody.querySelector(".library-letter-row");
      if (!target) return;
      const scroller = catalogScroller();
      const mobile = scroller === els.trackList;
      const listRect = els.trackList.getBoundingClientRect();
      const topEdge = mobile ? listRect.top : els.librarySticky.getBoundingClientRect().bottom;
      const bottomEdge = mobile ? listRect.bottom : els.player.getBoundingClientRect().top;
      els.tableBody.style.removeProperty("--letter-search-space");
      const rowTop = target.getBoundingClientRect().top;
      const resultsBelow = els.tableBody.getBoundingClientRect().bottom - rowTop;
      const endPadding = parseFloat(getComputedStyle(els.trackList).paddingBottom) || 0;
      const extra = Math.max(0, Math.ceil(bottomEdge - topEdge - resultsBelow - endPadding));
      els.tableBody.style.setProperty("--letter-search-space", `${extra}px`);
      scroller.scrollTo({ top: savedTop ?? scroller.scrollTop + rowTop - topEdge, behavior: "instant" });
    });
  }
  const trackNumber = (value) => Number(value) || Number.MAX_SAFE_INTEGER;
  function albumTrackOrder(a, b) {
    return (Number(a.disc_number) || 1) - (Number(b.disc_number) || 1) ||
      trackNumber(a.track_number) - trackNumber(b.track_number) ||
      compareTrackNames(trackTitle(a), trackTitle(b));
  }
  const phoneLandscape = window.matchMedia("(orientation: landscape) and (pointer: coarse) and (max-height: 699px)");
  function usesMobileList() {
    return phoneLandscape.matches || window.matchMedia("(max-width: 699px)").matches;
  }
  const desktopLayout = window.matchMedia("(min-width: 700px) and (pointer: fine), (min-width: 700px) and (min-height: 700px)");
  const desktopSort = new Map();
  function desktopHeaderSort() {
    return desktopSort.get(activeScrollKey) || (isRecentlyAddedGrid() ? { field: "date", direction: -1 } : null);
  }
  const desktopDate = new Intl.DateTimeFormat(undefined, { dateStyle: "short", timeStyle: "short" });
  let desktopTrackCache;
  let desktopPlaylistRows;
  let desktopPlaylistSortMode = "alpha";
  let desktopPlaylistOrderOnly = false;
  function desktopTrackValue(track, field) {
    switch (field) {
      case "number": return Number(track.track_number) || 0;
      case "title": return trackTitle(track);
      case "duration": return Number(track.duration) || 0;
      case "artist": return playerArtist(track);
      case "album": return knownAlbumName(track) || "";
      case "date": return addedDate(track);
    }
  }
  let desktopLibraryOrder;
  let desktopAlbumIndex;
  function desktopTracks() {
    const context = playbackContext();
    const cutoff = state.viewMode === "recent" ? recentCutoff() : null;
    const playlistOrder = currentDesktopPlaylistOrder();
    const sort = playlistOrder === true ? null : desktopSort.get(activeScrollKey);
    const cached = desktopTrackCache;
    if (cached?.catalog === state.catalog && cached.context === context && cached.cutoff === cutoff && cached.sort === sort) return cached.tracks;
    const query = els.search.value.trim().toLocaleLowerCase();
    let tracks;
    if (isRecentlyAddedGrid()) tracks = recentAlbums("").flatMap(album =>
      album.tracks.filter(track => addedDate(track) >= cutoff).sort(albumTrackOrder));
    else if (state.viewMode === "library" && state.folderPath === CATALOG_ROOT) {
      if (desktopLibraryOrder?.catalog !== state.catalog) {
        const entries = [...state.catalog.values()].map(track => ({
          track, artist: artistName(track), album: playerAlbum(track)
        }));
        entries.sort((a, b) => compareTrackNames(a.artist, b.artist) ||
          compareTrackNames(a.album, b.album) || albumTrackOrder(a.track, b.track));
        desktopLibraryOrder = { catalog: state.catalog, tracks: entries.map(entry => entry.track) };
      }
      tracks = sort ? desktopLibraryOrder.tracks.slice() : desktopLibraryOrder.tracks;
    } else tracks = visibleTracks().slice();
    if (query) tracks = tracks.filter(track =>
      [trackTitle(track), track.name, playerArtist(track), playerAlbum(track)].some(value => value.toLocaleLowerCase().includes(query)));
    if (playlistOrder === false && !sort) tracks.sort((a, b) =>
      compareTrackNames(artistName(a), artistName(b)) ||
      compareTrackNames(playerAlbum(a), playerAlbum(b)) || albumTrackOrder(a, b));
    if (sort) tracks.sort((a,b) => {
      const left = desktopTrackValue(a, sort.field);
      const right = desktopTrackValue(b, sort.field);
      return sort.direction * (left === right ? 0 : typeof left === "number" ? left - right : compareTrackNames(left, right));
    });
    state.recentAlbumCache ??= buildRecentAlbums();
    if (desktopAlbumIndex?.source !== state.recentAlbumCache) {
      const albums = new Map();
      for (const album of state.recentAlbumCache) {
        for (const track of album.tracks) albums.set(track.id, album);
      }
      desktopAlbumIndex = { source: state.recentAlbumCache, albums };
    }
    const groups = new Map();
    let previousPath;
    let run = 0;
    for (const track of tracks) {
      const album = desktopAlbumIndex.albums.get(track.id);
      const path = album.path;
      if (path !== previousPath) run += 1;
      previousPath = path;
      const key = playlistOrder === true ? run : path;
      if (!groups.has(key)) groups.set(key, { album, tracks: [] });
      groups.get(key).tracks.push(track);
    }
    const albumGroups = [...groups.values()];
    tracks = albumGroups.flatMap(group => group.tracks);
    desktopTrackCache = { catalog: state.catalog, context, cutoff, sort, tracks, albumGroups };
    return tracks;
  }
  const desktopColumnMinimum = { title: 80, duration: 55, artist: 70, album: 70 };
  const desktopColumnDonors = { title: ["artist", "album"], duration: ["artist", "album"],
    artist: ["album", "title"] };
  const desktopColumnFields = Object.keys(desktopColumnMinimum);
  function applyDesktopWidths(widths, save = false) {
    for (const field of desktopColumnFields) {
      els.trackList.style.setProperty(`--desktop-${field}-width`, `${widths[field]}px`);
      if (save) {
        try { localStorage.setItem(`flurb.desktopColumn.${field}`, String(widths[field])); } catch (_) {}
      }
    }
  }
  function resizeDesktopColumn(original, field, delta) {
    const widths = { ...original };
    const donors = desktopColumnDonors[field];
    if (delta >= 0) {
      for (const donor of donors) {
        const take = Math.min(delta, Math.max(0, widths[donor] - desktopColumnMinimum[donor]));
        widths[donor] -= take;
        widths[field] += take;
        delta -= take;
      }
    } else {
      const give = Math.min(-delta, Math.max(0, widths[field] - desktopColumnMinimum[field]));
      widths[field] -= give;
      widths[donors[0]] += give;
    }
    return widths;
  }
  function desktopTrackDate(track) {
    const added = addedDate(track);
    return Number.isFinite(added) ? desktopDate.format(new Date((added + APPLE_EPOCH_OFFSET) * 1000)) : "";
  }
  function installDesktopColumnResize() {
    const handles = [...document.querySelectorAll("[data-resize-column]")];
    const columns = [...document.querySelectorAll(".desktop-resizable-column")];
    const measure = () => Object.fromEntries(columns.map(column =>
      [column.querySelector("[data-track-sort]").dataset.trackSort, column.getBoundingClientRect().width]));
    let preferred;
    try {
      const saved = Object.fromEntries(desktopColumnFields.map(field =>
        [field, Number(localStorage.getItem(`flurb.desktopColumn.${field}`))]));
      if (desktopColumnFields.every(field => saved[field] >= desktopColumnMinimum[field] && Number.isFinite(saved[field]))) preferred = saved;
    } catch (_) {}
    const headingViewport = $(".desktop-column-viewport");
    const alignHeading = () => { headingViewport.scrollLeft = els.tableScroll.scrollLeft; };
    els.tableScroll.addEventListener("scroll", alignHeading, { passive: true });
    if ("ResizeObserver" in window) new ResizeObserver(() => {
      if (!desktopLayout.matches) return;
      const gutter = els.tableScroll.offsetWidth - els.tableScroll.clientWidth;
      els.trackList.style.setProperty("--desktop-scrollbar-width", `${gutter}px`);
      alignHeading();
      if (!preferred) return;
      const headings = $(".desktop-table-heading");
      const fixed = [...headings.children].filter(cell => !cell.classList.contains("desktop-resizable-column"))
        .reduce((sum, cell) => sum + cell.getBoundingClientRect().width, 0);
      const floor = Object.values(desktopColumnMinimum).reduce((sum, value) => sum + value, 0);
      const available = Math.max(floor, els.tableScroll.clientWidth - fixed);
      const total = desktopColumnFields.reduce((sum, field) => sum + preferred[field], 0);
      const widths = { ...preferred };
      if (total > available && total > floor) {
        const scale = (available - floor) / (total - floor);
        for (const field of desktopColumnFields) widths[field] = desktopColumnMinimum[field] +
          (preferred[field] - desktopColumnMinimum[field]) * scale;
      } else widths.album += available - total;
      applyDesktopWidths(widths);
    }).observe(els.tableScroll);
    for (const handle of handles) {
      const field = handle.dataset.resizeColumn;
      let drag;
      handle.addEventListener("pointerdown", event => {
        if (event.button !== 0) return;
        drag = { id: event.pointerId, x: event.clientX, widths: measure() };
        handle.setPointerCapture(event.pointerId);
        event.preventDefault();
      });
      handle.addEventListener("pointermove", event => {
        if (drag?.id !== event.pointerId) return;
        const delta = event.clientX - drag.x;
        applyDesktopWidths(resizeDesktopColumn(drag.widths, field, delta));
      });
      handle.addEventListener("lostpointercapture", () => {
        if (drag) {
          preferred = measure();
          applyDesktopWidths(preferred, true);
        }
        drag = null;
      });
      handle.addEventListener("keydown", event => {
        if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
        event.preventDefault();
        preferred = resizeDesktopColumn(measure(), field, event.key === "ArrowRight" ? 12 : -12);
        applyDesktopWidths(preferred, true);
      });
    }
  }
  let desktopSelectedTrack;
  let desktopDraggedTrack;
  const desktopTrackDragType = "application/x-flurb-track";
  function selectDesktopTrack(row, track) {
    desktopSelectedTrack = { id: track.id, context: playbackContext() };
    const previous = els.tableBody.querySelector('.track-row[aria-current="true"]');
    if (previous && previous !== row) previous.removeAttribute("aria-current");
    row.setAttribute("aria-current", "true");
  }
  function enablePlaylistDrop(button, playlist) {
    if (playlist.smart_rule) return;
    button.addEventListener("dragover", event => {
      if (!desktopDraggedTrack || !event.dataTransfer.types.includes(desktopTrackDragType)) return;
      event.preventDefault();
      event.dataTransfer.dropEffect = "copy";
      button.classList.add("is-drop-target");
    });
    button.addEventListener("dragleave", event => {
      if (!button.contains(event.relatedTarget)) button.classList.remove("is-drop-target");
    });
    button.addEventListener("drop", async event => {
      button.classList.remove("is-drop-target");
      const id = event.dataTransfer.getData(desktopTrackDragType);
      if (!id || id !== desktopDraggedTrack) return;
      event.preventDefault();
      const track = state.catalog.get(id);
      if (!track) return;
      const result = await addTrackToPlaylist(track, playlist);
      if (result === "added") toast(`Added to ${playlist.name}`, "success");
      else if (result === "duplicate") toast(`Already in ${playlist.name}`, "warning");
      else toast("Could not add this track to the playlist.", "error");
    });
  }
  function updateDesktopNavigation() {
    for (const button of document.querySelectorAll("[data-desktop-view]")) {
      button.setAttribute("aria-current", String(button.dataset.desktopView === state.viewMode));
    }
    const list = $(".desktop-playlists");
    if (desktopPlaylistRows !== state.playlists) {
      desktopPlaylistRows = state.playlists;
      list.replaceChildren();
      const playlists = state.playlists.filter(playlist =>
        !desktopPlaylistOrderOnly || (!playlist.smart_rule && playlist.manual_order != null));
      if (desktopPlaylistSortMode === "alpha") playlists.sort((a, b) => compareTrackNames(a.name, b.name));
      else {
        playlists.sort((a, b) => (a.created_at ?? -Infinity) - (b.created_at ?? -Infinity) || 0);
        if (desktopPlaylistSortMode === "newest") playlists.reverse();
      }
      for (const playlist of playlists) {
        const button = document.createElement("button");
        button.type = "button";
        button.dataset.playlistId = playlist.id;
        const ordered = !playlist.smart_rule && playlist.manual_order != null;
        button.innerHTML = ordered
          ? '<span class="desktop-ordered-playlist" aria-label="Saved playlist order"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" aria-hidden="true"><path d="m2 4 1-1v4M2 7h2M2 10c0-1 2-1 2 0s-2 2-2 3h2M7 4h7M7 8h7M7 12h7"/></svg></span><span></span>'
          : '<i data-lucide="list-music" aria-hidden="true"></i><span></span>';
        button.lastElementChild.textContent = playlist.name;
        button.append(makePlaylistDownloadIcon(playlist));
        button.addEventListener("click", () => {
          if (state.viewMode !== "playlists") setViewMode("playlists");
          selectPlaylistView(playlist.id);
        });
        button.addEventListener("contextmenu", event => {
          event.preventDefault();
          openDesktopPlaylistMenu(event, playlist);
        });
        enablePlaylistDrop(button, playlist);
        list.append(button);
      }
      renderLucideIcons(list);
    }
    for (const button of list.children) button.setAttribute("aria-current", String(
      state.viewMode === "playlists" && state.activePlaylistId === button.dataset.playlistId));
  }
  function arrangeDesktopControls() {
    els.newPlaylistName.type = desktopLayout.matches ? "text" : "search";
    updateNowPlayingLabel();
    const search = els.search.closest(".search-box");
    if (desktopLayout.matches) {
      $(".desktop-search").append(search);
      $(".desktop-settings").append(els.settingsButton);
      $(".player-track").append(els.nowAlbum);
      els.player.append(els.toast);
    } else {
      $(".search-row").append(search);
      $(".desktop-settings").append(els.settingsButton);
      els.nowPlayingLink.append(els.nowAlbum);
      els.audio.after(els.toast);
    }
  }
  function catalogScroller() {
    if (desktopLayout.matches) return els.tableScroll;
    return usesMobileList() ? els.trackList : document.scrollingElement;
  }
  let activeScrollKey = null;
  let saveScrollTimer;
  function scrollViewKey() {
    if (!state.cloudSnapshot) return null;
    const { origin, id } = state.cloud;
    return "flurb.viewScroll:" + JSON.stringify([origin, id, state.viewMode, state.folderPath, state.activePlaylistId]);
  }
  function readViewScroll(key) {
    try {
      const saved = JSON.parse(localStorage.getItem(key));
      if (Number.isFinite(saved?.top) && saved.top >= 0 && Number.isSafeInteger(saved.limit) && saved.limit >= 100) return saved;
    } catch (_) {}
    return null;
  }
  function saveViewScroll() {
    clearTimeout(saveScrollTimer);
    if (!activeScrollKey || activeScrollKey !== scrollViewKey()) return;
    const saved = state.searchScroll || { top: catalogScroller().scrollTop, limit: state.displayLimit };
    try { localStorage.setItem(activeScrollKey, JSON.stringify(saved)); } catch (_) {}
  }
  function scheduleViewScrollSave(event) {
    const scroller = catalogScroller();
    if (event.target !== scroller && !(event.target === document && scroller === document.scrollingElement)) return;
    clearTimeout(saveScrollTimer);
    saveScrollTimer = setTimeout(saveViewScroll, 180);
  }
  window.addEventListener("scroll", scheduleViewScrollSave, { passive: true });
  els.trackList.addEventListener("scroll", scheduleViewScrollSave, { passive: true });
  els.tableScroll.addEventListener("scroll", scheduleViewScrollSave, { passive: true });
  window.addEventListener("pagehide", () => {
    saveViewScroll();
    saveSettingsScroll();
  });

  function openRecentAlbum(album) {
    state.recentGridReturn = {
      top: catalogScroller().scrollTop,
      query: els.search.value,
      searchScroll: state.searchScroll,
      limit: state.displayLimit
    };
    history.pushState({ flurbFolder: album.path }, "", location.href);
    loadLibraryFolder(album.path);
  }
  function returnToRecentGrid() {
    saveViewScroll();
    const previous = state.recentGridReturn;
    state.recentGridReturn = null;
    state.folderPath = CATALOG_ROOT;
    state.displayLimit = previous?.limit ?? 100;
    els.search.value = previous?.query ?? "";
    state.searchScroll = previous?.searchScroll ?? null;
    syncSearchState();
    refreshCatalogView(false, previous);
  }
  function knownAlbumName(track) {
    const album = track.album?.trim();
    return album && album.toLowerCase() !== "unknown album" ? album : null;
  }
  function recentAlbumName(track) {
    return knownAlbumName(track) || trackTitle(track);
  }
  function recentAlbumPath(track) {
    if (knownAlbumName(track)) return compilationAlbumPath(track) || albumPath(track);
    return `${CATALOG_ROOT}/@untagged-${encodeURIComponent(track.id)}`;
  }
  function artworkCandidates(album) {
    return album.artworkCandidates ??= album.tracks.filter(supportsArtwork).sort(albumTrackOrder);
  }
  function buildRecentAlbums() {
    const albums = new Map();
    for (const track of state.catalog.values()) {
      const compilation = compilationAlbumPath(track);
      const path = recentAlbumPath(track);
      if (!albums.has(path)) {
        albums.set(path, {
          path, name: recentAlbumName(track), artist: compilation ? "Various Artists" : artistName(track),
          unknownAlbum: !knownAlbumName(track), added: addedDate(track), tracks: []
        });
      }
      const album = albums.get(path);
      album.added = Math.max(album.added, addedDate(track));
      album.tracks.push(track);
    }
    return [...albums.values()].sort((a, b) => b.added - a.added || a.name.localeCompare(b.name));
  }
  function recentAlbumWindow() {
    state.recentAlbumCache ??= buildRecentAlbums();
    const source = state.recentAlbumCache;
    const cutoff = recentCutoff();
    const previous = state.recentAlbumWindow;
    if (previous?.source !== source || previous.cutoff !== cutoff) {
      const albums = source.filter((album) => album.added >= cutoff);
      if (recentAlbumTiles.size) {
        const paths = new Set(albums.map((album) => album.path));
        for (const path of recentAlbumTiles.keys()) {
          if (!paths.has(path)) recentAlbumTiles.delete(path);
        }
      }
      let trackCount = 0;
      for (const album of albums) {
        for (const track of album.tracks) {
          if (addedDate(track) >= cutoff) trackCount += 1;
        }
      }
      state.recentAlbumWindow = {
        source, cutoff, trackCount,
        albums: previous?.source === source && albums.length === previous.albums.length ? previous.albums : albums
      };
    }
    return state.recentAlbumWindow;
  }
  function recentAlbums(query) {
    const { albums } = recentAlbumWindow();
    if (!query) return albums;
    return albums.filter((album) =>
      [album.name, album.artist, album.unknownAlbum ? "Unknown Album" : ""]
        .some((name) => name.toLocaleLowerCase().includes(query)));
  }
  function refreshRecentCutoff() {
    if (!state.cloudSnapshot || state.recentAlbumWindow?.cutoff === recentCutoff()) return;
    updateQuickActions();
    if (state.viewMode === "recent") {
      const scroll = catalogScroller();
      const top = scroll.scrollTop;
      renderTracks(false);
      scroll.scrollTo({ top, behavior: "instant" });
    }
  }
  const recentAlbumTiles = new Map();
  function recentAlbumTile(album) {
    const desktop = desktopLayout.matches;
    // A manually ordered playlist can contain several separate runs of one album.
    let tile = desktop ? null : recentAlbumTiles.get(album.path);
    if (!tile) {
      tile = makeRecentAlbumTile();
      if (!desktop) recentAlbumTiles.set(album.path, tile);
    }
    const { item, button, image, title, artist } = tile;
    if (tile.album !== album) {
      tile.album = album;
      title.textContent = album.name;
      artist.textContent = album.unknownAlbum ? `Unknown Album · ${album.artist}` : album.artist;
    }
    const candidates = artworkCandidates(album);
    image._flurbArtworkCandidates = desktopLayout.matches ? candidates : candidates.slice(0, 3);
    button.setAttribute("aria-label", desktopLayout.matches ? `View artwork for ${album.name}`
      : `Open ${album.name} by ${album.artist}${album.unknownAlbum ? " (Unknown Album)" : ""}`);
    item.classList.toggle("desktop-album-artwork", desktopLayout.matches);
    if (desktopLayout.matches) item.removeAttribute("role");
    else item.setAttribute("role", "listitem");
    let images = state.recentArtworkElements.get(album.path);
    if (!images) state.recentArtworkElements.set(album.path, images = new Set());
    images.add(image);
    image._flurbArtworkMissing();
    return item;
  }
  function makeRecentAlbumTile() {
    const item = document.createElement("div");
    item.setAttribute("role", "listitem");
    const button = document.createElement("button");
    button.type = "button";
    button.className = "recent-album-cover";
    const image = document.createElement("img");
    image.alt = "";
    const fallback = document.createElement("span");
    fallback.className = "recent-album-label";
    fallback.setAttribute("aria-hidden", "true");
    const title = document.createElement("strong");
    const artist = document.createElement("span");
    fallback.append(title, artist);
    const expand = document.createElement("span");
    expand.className = "artwork-expand";
    expand.setAttribute("aria-hidden", "true");
    expand.innerHTML = '<i data-lucide="maximize-2"></i>';
    button.append(image, fallback, expand);
    renderLucideIcons(expand);
    item.append(button);
    const tile = { item, button, image, title, artist, album: null };
    button.addEventListener("click", () => {
      if (desktopLayout.matches) {
        const track = state.catalog.get(image._flurbArtworkId);
        if (track) openArtworkViewer(track);
      } else openRecentAlbum(tile.album);
    });
    image._flurbArtworkMissing = () => {
      const tracks = tile.album.tracks;
      const selectedId = image._flurbArtworkPending?.trackId || image._flurbArtworkId;
      const cached = (state.artworkLinks.has(selectedId) && tracks.find((track) => track.id === selectedId)) ||
        tracks.find((track) => state.artworkLinks.has(track.id));
      const next = cached || image._flurbArtworkCandidates.find((track) => !state.completedMetadata.has(track.id));
      const previous = image._flurbTrack;
      if (previous && previous.id !== next?.id) {
        const bound = state.artworkElements.get(previous.id);
        bound?.delete(image);
        image._flurbTrack = null;
      }
      if (next) registerTrackArtwork(image, next);
      else if (image._flurbArtworkId) clearArtworkImage(image);
    };
    return tile;
  }
  function observeMoreRows(count, appendPage) {
    if (count <= state.displayLimit) return;
    const row = document.createElement("div");
    row.className = "list-sentinel";
    row.setAttribute("aria-hidden", "true");
    els.tableBody.append(row);
    state.listObserver = new IntersectionObserver((items) => {
      if (!items.some((item) => item.isIntersecting)) return;
      if (!row.isConnected) return;
      state.listObserver.disconnect();
      row.remove();
      const start = state.displayLimit;
      state.displayLimit += 100;
      appendPage(start);
      observeMoreRows(count, appendPage);
    }, { rootMargin: "500px 0px" });
    state.listObserver.observe(row);
  }
  function libraryRows(folders, tracks, atRoot) {
    const rows = [
      ...folders.map((item) => ({ kind: "folder", item })),
      ...tracks.map((item) => ({ kind: "track", item }))
    ].sort((a, b) => compareTrackNames(
      a.kind === "track" ? trackTitle(a.item) : a.item.name,
      b.kind === "track" ? trackTitle(b.item) : b.item.name));
    return atRoot ? groupRowsByLetter(rows, true) : rows;
  }
  function playlistRows(query) {
    const playlists = state.playlists.filter((playlist) => !query || playlist.name.toLocaleLowerCase().includes(query))
      .sort((a, b) => a.name.localeCompare(b.name));
    return groupRowsByLetter(playlists.map((item) => ({ kind: "playlist", item })), false);
  }
  let viewTotals;
  function updateViewTotals() {
    els.trackCount.hidden = !state.cloudSnapshot;
    if (!state.cloudSnapshot) return;
    const context = playbackContext() + String(desktopLayout.matches);
    const cutoff = state.viewMode === "recent" ? recentCutoff() : null;
    if (viewTotals?.snapshot !== state.cloudSnapshot || viewTotals.context !== context || viewTotals.cutoff !== cutoff) {
      const tracks = state.viewMode === "library" && state.folderPath === CATALOG_ROOT && !els.search.value.trim()
        ? state.catalog.values() : contextTracks();
      let count = 0;
      let seconds = 0;
      for (const track of tracks) {
        count += 1;
        const duration = Number(track.duration);
        if (Number.isFinite(duration) && duration > 0) seconds += duration;
      }
      const minutes = Math.floor(seconds / 60);
      const time = minutes >= 60 ? `${Math.floor(minutes / 60)} hr ${minutes % 60} min` : `${minutes} min`;
      viewTotals = { snapshot: state.cloudSnapshot, context, cutoff, text: `${count} ${count === 1 ? "track" : "tracks"} · ${time}` };
    }
    els.trackCount.textContent = viewTotals.text;
  }
  let desktopWindow;
  function makeDesktopAlbumGroup({ album, tracks }, index) {
    const group = document.createElement("div");
    group.className = "desktop-album-group";
    group.classList.toggle("has-album-divider", index > 0);
    group.setAttribute("role", "group");
    group.setAttribute("aria-label", album.name);
    group.append(recentAlbumTile(album));
    tracks.forEach((track, offset) => group.append(makeTrackRow(track, offset, true)));
    return group;
  }

  function mountDesktopWindow(groups) {
    const style = getComputedStyle(els.trackList);
    const artworkWidth = parseFloat(style.getPropertyValue("--desktop-art-width"));
    const rowHeight = parseFloat(style.getPropertyValue("--desktop-row-height"));
    const offsets = [0];
    const locations = new Map();
    groups.forEach(({ tracks }, index) => {
      const divider = index > 0 ? 1 : 0;
      offsets.push(offsets[index] + Math.max(artworkWidth, tracks.length * rowHeight + divider));
      tracks.forEach((track, row) => {
        if (!locations.has(track.id)) locations.set(track.id, offsets[index] + row * rowHeight + divider);
      });
    });
    const spacer = () => {
      const node = document.createElement("div");
      node.className = "desktop-table-spacer";
      node.setAttribute("aria-hidden", "true");
      return node;
    };
    const top = spacer();
    const bottom = spacer();
    els.tableBody.append(top, bottom);
    desktopWindow = { groups, offsets, locations, top, bottom, mounted: new Map() };
    renderDesktopWindow();
  }

  function trimDesktopArtwork() {
    const retainedLimit = 128;
    if (state.artworkLinks.size <= retainedLimit) return;
    const protectedIds = new Set([state.current?.id, state.viewerTrack?.id]);
    for (const images of state.recentArtworkElements.values()) {
      for (const image of images) {
        protectedIds.add(image._flurbTrack?.id);
        protectedIds.add(image._flurbArtworkId);
        protectedIds.add(image._flurbArtworkPending?.trackId);
      }
    }
    for (const [id, link] of state.artworkLinks) {
      if (protectedIds.has(id)) continue;
      state.artworkLinks.delete(id);
      // Let a remounted cover reload the blob from IndexedDB.
      state.completedMetadata.delete(id);
      revokeArtworkLink(link);
      if (state.artworkLinks.size <= retainedLimit) break;
    }
  }

  function renderDesktopWindow() {
    if (!desktopWindow) return;
    const { groups, offsets, top, bottom, mounted } = desktopWindow;
    const scroller = els.tableScroll;
    const overscan = 480;
    const findGroup = position => {
      let left = 0;
      let right = groups.length;
      while (left < right) {
        const mid = (left + right) >>> 1;
        if (offsets[mid + 1] <= position) left = mid + 1;
        else right = mid;
      }
      return left;
    };
    const first = findGroup(Math.max(0, scroller.scrollTop - overscan));
    const end = Math.min(groups.length, findGroup(scroller.scrollTop + scroller.clientHeight + overscan) + 1);
    for (const [index, group] of mounted) {
      if (index >= first && index < end) continue;
      const { album } = groups[index];
      const image = group.querySelector(".desktop-album-artwork img");
      state.artworkObserver?.unobserve(image);
      const elements = state.artworkElements.get(image._flurbTrack?.id);
      elements?.delete(image);
      if (elements && !elements.size) state.artworkElements.delete(image._flurbTrack.id);
      const covers = state.recentArtworkElements.get(album.path);
      covers?.delete(image);
      if (covers && !covers.size) state.recentArtworkElements.delete(album.path);
      group.remove();
      mounted.delete(index);
    }
    let anchor = bottom;
    for (let index = end - 1; index >= first; index--) {
      let group = mounted.get(index);
      if (!group) {
        group = makeDesktopAlbumGroup(groups[index], index);
        renderLucideIcons(group);
        anchor.before(group);
        mounted.set(index, group);
      }
      anchor = group;
    }
    top.style.height = `${offsets[first]}px`;
    bottom.style.height = `${offsets[groups.length] - offsets[end]}px`;
    trimDesktopArtwork();
  }
  let desktopWindowFrame = 0;
  function scheduleDesktopWindow() {
    if (!desktopWindow || desktopWindowFrame) return;
    desktopWindowFrame = requestAnimationFrame(() => {
      desktopWindowFrame = 0;
      renderDesktopWindow();
    });
  }
  els.tableScroll.addEventListener("scroll", scheduleDesktopWindow, { passive: true });
  if ("ResizeObserver" in window) new ResizeObserver(scheduleDesktopWindow).observe(els.tableScroll);

  function renderTracks(scrollSearch = true) {
    closeDesktopTrackMenu();
    closeDesktopPlaylistMenu();
    updateTransport();
    updateViewTotals();
    setLibraryLoading(false);
    state.listObserver?.disconnect();
    desktopWindow = null;
    state.artworkObserver?.disconnect();
    state.artworkElements.clear();
    state.recentArtworkElements.clear();
    els.tableBody.replaceChildren();
    const isLetterSearch = els.search.value.trim() && state.folderPath === CATALOG_ROOT &&
      (state.viewMode === "library" || (state.viewMode === "playlists" && !state.activePlaylistId));
    if (!isLetterSearch) els.tableBody.style.removeProperty("--letter-search-space");
    const showAlbumGrid = !desktopLayout.matches && isRecentlyAddedGrid();
    els.trackList.classList.toggle("is-recent-albums", showAlbumGrid);
    els.emptyState.hidden = true;
    if (!state.cloud) {
      els.emptyState.hidden = false;
      els.emptyState.querySelector("p").textContent = "Connect your Turso library";
      els.settingsLink.hidden = false;
      return;
    }
    els.settingsLink.hidden = true;
    if (!state.cloudSnapshot) { setLibraryLoading(true); return; }
    const query = els.search.value.trim().toLocaleLowerCase();
    if (desktopLayout.matches) {
      const tracks = desktopTracks();
      const ordered = currentDesktopPlaylistOrder() === true;
      const sort = ordered ? null : desktopHeaderSort();
      for (const button of document.querySelectorAll("[data-track-sort]")) {
        button.disabled = ordered;
        button.dataset.direction = sort?.field === button.dataset.trackSort ? String(sort.direction) : "";
      }
      if (!tracks.length) {
        els.emptyState.hidden = false;
        els.emptyState.querySelector("p").textContent = query ? "No results" : "No tracks";
        return;
      }
      const groups = desktopTrackCache.albumGroups;
      if (groups.length > 60) mountDesktopWindow(groups);
      else {
        const fragment = document.createDocumentFragment();
        groups.forEach((group, index) => fragment.append(makeDesktopAlbumGroup(group, index)));
        renderLucideIcons(fragment);
        els.tableBody.append(fragment);
      }
      return;
    }
    if (showAlbumGrid) {
      const albums = recentAlbums(query);
      requestAnimationFrame(pumpArtworkQueue);
      if (!albums.length) {
        els.emptyState.hidden = false;
        els.emptyState.querySelector("p").textContent = query ? "No results" : "No albums";
        return;
      }
      const appendAlbums = (start) => {
        for (const album of albums.slice(start, state.displayLimit)) els.tableBody.append(recentAlbumTile(album));
      };
      appendAlbums(0);
      observeMoreRows(albums.length, appendAlbums);
      return;
    }
    const tracks = filteredTracks();
    const folders = state.entries.filter((folder) => !query || folder.name.toLocaleLowerCase().includes(query));
    const atViewRoot = state.viewMode === "playlists"
      ? !state.activePlaylistId
      : state.folderPath === CATALOG_ROOT;
    if (state.viewMode === "playlists" && !state.activePlaylistId) {
      const create = document.createElement("button"); create.type = "button"; create.className = "library-row artist-row playlist-create"; create.textContent = "+ New playlist";
      create.addEventListener("click", () => openNewPlaylist()); els.tableBody.append(create);
      const renderedPlaylists = playlistRows(query);
      const searchHeaderIndex = renderedPlaylists.findIndex((row) => row.kind === "letter" && row.letter === searchLetter());
      if (searchHeaderIndex >= state.displayLimit) state.displayLimit = searchHeaderIndex + 100;
      renderedPlaylists.slice(0, state.displayLimit).forEach(({ kind, item, letter }) => {
        if (kind === "letter") els.tableBody.append(makeLibraryLetterRow(letter));
        else els.tableBody.append(makePlaylistRow(item));
      });
      if (!renderedPlaylists.length) els.tableBody.style.removeProperty("--letter-search-space");
      if (!state.playlists.length) { els.emptyState.hidden = false; els.emptyState.querySelector("p").textContent = "No playlists"; }
      if (scrollSearch && query) scrollToSearchLetter();
      return;
    }
    const rows = state.viewMode === "library"
      ? libraryRows(folders, tracks, atViewRoot)
      : tracks.map((item) => ({ kind: "track", item }));

    if (state.viewMode === "library" && !atViewRoot && !folders.length) filteredView.libraryRows = rows;
    if (!rows.length) {
      els.tableBody.style.removeProperty("--letter-search-space");
      els.emptyState.hidden = false;
      els.emptyState.querySelector("p").textContent = query ? "No results" : state.viewMode === "favorites" ? "No favorites" : state.viewMode === "playlists" ? "This playlist is empty" : "No tracks";
      els.emptyState.querySelector("span").textContent = "";
      return;
    }
    const searchHeaderIndex = rows.findIndex((row) => row.kind === "letter" && row.letter === searchLetter());
    if (searchHeaderIndex >= state.displayLimit) state.displayLimit = searchHeaderIndex + 100;
    const appendRows = (start) => {
      const fragment = document.createDocumentFragment();
      rows.slice(start, state.displayLimit).forEach(({ kind, item, letter }, offset) => {
        const index = start + offset;
        fragment.append(kind === "letter" ? makeLibraryLetterRow(letter)
          : kind === "folder" ? makeFolderRow(item, index) : makeTrackRow(item, index));
      });
      renderLucideIcons(fragment);
      els.tableBody.append(fragment);
    };
    appendRows(0);
    observeMoreRows(rows.length, appendRows);
    if (scrollSearch && query && atViewRoot) scrollToSearchLetter();
  }
  function playlistModified(id, now) {
    return { kind: "metadata", key: `playlist_modified_v1:${id}`, patch: { value: String(now) } };
  }

  let newPlaylistTrack = null;
  let renamePlaylistTarget = null;
  let newPlaylistBusy = false;

  function openNewPlaylist(track = null, rename = null) {
    newPlaylistTrack = track;
    renamePlaylistTarget = rename;
    $("#new-playlist-title").textContent = rename ? "Rename playlist" : "New playlist";
    els.newPlaylistSubmit.textContent = rename ? "Save" : "Create";
    els.newPlaylistName.value = rename?.name || "";
    els.newPlaylistMessage.textContent = "";
    els.newPlaylist.showModal();
    scheduleViewportSync();
  }
  async function createPlaylist(name, track) {
    const id = crypto.randomUUID();
    const now = appleTimestamp();
    let created = false;
    const saved = await editCloud((cache) => {
      if (track && !cache.tracks.has(track.id)) return [];
      created = true;
      return [
        { kind: "playlist", key: id, patch: { id, name, smart_rule: null, manual_order: null, created_at: now } },
        { kind: "members", key: id, patch: { tracks: track ? [track.id] : [] } },
        playlistModified(id, now)
      ];
    });
    if (!saved || !created) return false;
    if (track) toast(`Added to ${name}`, "success");
    else if (state.playlists.some((playlist) => playlist.id === id)) selectPlaylistView(id);
    return true;
  }
  function selectPlaylistView(id) {
    if (id === state.activePlaylistId) return;
    saveViewScroll();
    state.activePlaylistId = id;
    state.displayLimit = 100;
    els.search.value = "";
    state.searchScroll = null;
    syncSearchState();
    refreshCatalogView();
  }
  function isPlaylistExcluded(playlist) {
    return FlurbOfflineAudio.exclusions(offlineLibraryKey()).has(playlist.id);
  }

  function togglePlaylistExclusion(playlist) {
    FlurbOfflineAudio.setExcluded(offlineLibraryKey(), playlist.id, !isPlaylistExcluded(playlist));
    configureOfflineAudio();
  }

  function makePlaylistDownloadIcon(playlist) {
    const icon = document.createElement("span");
    icon.className = "playlist-download";
    icon.dataset.downloadPlaylist = playlist.id;
    icon.setAttribute("role", "img");
    icon.setAttribute("aria-label", "Enabled for offline downloads");
    icon.title = "Enabled for offline downloads";
    icon.innerHTML = savedIcon;
    icon.hidden = !FlurbOfflineAudio.enabledCategories().includes("playlists") || isPlaylistExcluded(playlist);
    return icon;
  }

  function updatePlaylistDownloadIcons(enabled) {
    const excluded = FlurbOfflineAudio.exclusions(offlineLibraryKey());
    for (const icon of document.querySelectorAll("[data-download-playlist]")) {
      icon.hidden = !enabled || excluded.has(icon.dataset.downloadPlaylist);
    }
  }

  function playlistExclusionIcon(playlist) { return isPlaylistExcluded(playlist) ? "plus" : "minus"; }
  function playlistExclusionLabel(playlist) {
    return isPlaylistExcluded(playlist) ? "Allow downloads" : "Skip downloads";
  }

  function makeMobileActions(label, items) {
    const overflow = document.createElement("div");
    overflow.className = "track-overflow";
    const more = document.createElement("button");
    more.type = "button";
    more.className = "icon-button track-more";
    more.setAttribute("aria-label", label);
    more.innerHTML = '<i data-lucide="ellipsis" aria-hidden="true"></i>';
    const menu = document.createElement("div");
    menu.className = "track-overflow-menu";
    menu.hidden = true;
    for (const [icon, labelText, action] of items) {
      const item = document.createElement("button");
      item.type = "button";
      const text = document.createElement("span");
      item.append(text);
      const updateLabel = () => {
        const iconName = typeof icon === "function" ? icon() : icon;
        if (item.dataset.actionIcon !== iconName) {
          item.dataset.actionIcon = iconName;
          item.replaceChildren(text);
          text.insertAdjacentHTML("beforebegin", `<i data-lucide="${iconName}" aria-hidden="true"></i>`);
          renderLucideIcons(item);
        }
        text.textContent = typeof labelText === "function" ? labelText() : labelText;
      };
      updateLabel();
      more.addEventListener("click", updateLabel);
      item.addEventListener("click", event => {
        event.stopPropagation();
        menu.hidden = true;
        action();
      });
      menu.append(item);
    }
    more.addEventListener("click", event => {
      event.stopPropagation();
      document.querySelectorAll(".track-overflow-menu").forEach(other => { if (other !== menu) other.hidden = true; });
      menu.hidden = !menu.hidden;
      menu.classList.remove("opens-up");
      if (menu.hidden) return;
      const right = overflow.getBoundingClientRect().right - els.viewButton.getBoundingClientRect().right;
      menu.style.insetInlineEnd = `${right}px`;
      if (menu.getBoundingClientRect().bottom > Math.min(window.innerHeight, els.player.getBoundingClientRect().top)) {
        menu.classList.add("opens-up");
      }
    });
    overflow.append(more, menu);
    return overflow;
  }

  function makePlaylistRow(playlist) {
    const row = document.createElement("div");
    row.className = "library-row artist-row playlist-row";
    const open = document.createElement("button");
    open.type = "button";
    open.className = "track-copy playlist-open";
    open.setAttribute("aria-label", `Open ${playlist.name}`);
    const title = document.createElement("span"); title.className = "track-name"; title.textContent = playlist.name;
    const meta = document.createElement("span"); meta.className = "track-meta"; meta.textContent = `${playlist.tracks.length} tracks`;
    open.append(title, meta);
    open.addEventListener("click", () => selectPlaylistView(playlist.id));
    const actions = makeMobileActions(`More actions for ${playlist.name}`, [
      [() => playlistExclusionIcon(playlist), () => playlistExclusionLabel(playlist), () => togglePlaylistExclusion(playlist)],
      ["pencil", "Rename", () => openNewPlaylist(null, playlist)],
      ["trash-2", "Delete", () => confirmPlaylistDeletion(playlist)]
    ]);
    row.append(open, makePlaylistDownloadIcon(playlist), actions);
    renderLucideIcons(actions);
    return row;
  }
  async function addTrackToPlaylist(track, playlist) {
    let result = "unavailable";
    const saved = await editCloud((cache) => {
      const current = cache.playlists.get(playlist.id);
      const tracks = cache.members.get(playlist.id) || [];
      if (!current || current.smart_rule || !cache.tracks.has(track.id)) return [];
      if (tracks.includes(track.id)) {
        result = "duplicate";
        return [];
      }
      result = "added";
      return [
        { kind: "members", key: playlist.id, patch: { tracks: [...tracks, track.id] } },
        playlistModified(playlist.id, appleTimestamp())
      ];
    });
    return saved ? result : "failed";
  }
  const desktopTrackMenu = $("#desktop-track-menu");
  const desktopRemoveTrack = $("#desktop-remove-track");
  const desktopShowAlbum = $("#desktop-show-album");
  let desktopMenuTarget = null;

  function closeDesktopTrackMenu() {
    desktopTrackMenu.hidden = true;
    desktopMenuTarget = null;
  }

  function positionDesktopMenu(menu, event) {
    menu.hidden = false;
    const { width, height } = menu.getBoundingClientRect();
    menu.style.left = `${Math.max(4, Math.min(event.clientX, window.innerWidth - width - 4))}px`;
    menu.style.top = `${Math.max(4, Math.min(event.clientY, window.innerHeight - height - 4))}px`;
  }

  function openDesktopTrackMenu(event, track) {
    closeDesktopPlaylistMenu();
    const playlist = state.viewMode === "playlists"
      ? state.playlists.find(item => item.id === state.activePlaylistId && !item.smart_rule)
      : null;
    desktopMenuTarget = { track, playlist };
    desktopRemoveTrack.hidden = !playlist;
    positionDesktopMenu(desktopTrackMenu, event);
  }

  const trackInfo = $("#track-info");
  const trackInfoForm = $("#track-info-form");
  const trackInfoFields = $("#track-info-fields");
  const trackInfoSave = $("#track-info-save");
  const trackInfoCancel = $("#track-info-cancel");
  const trackInfoError = $("#track-info-error");
  const sourceTagLimit = 16 * 1024 * 1024;

  function decodeId3Text(payload, offset = 1) {
    const encoding = ["iso-8859-1", "utf-16le", "utf-16be", "utf-8"][payload[0]];
    if (!encoding) return "";
    const bytes = payload.subarray(offset);
    const bigEndian = payload[0] === 1 && (bytes[0] === 0xfe && bytes[1] === 0xff ||
      payload[4] === 0xfe && payload[5] === 0xff && offset > 1 &&
      !(bytes[0] === 0xff && bytes[1] === 0xfe));
    return new TextDecoder(bigEndian ? "utf-16be" : encoding).decode(bytes).replace(/^\uFEFF|\0+$/g, "").trim();
  }

  async function readMp3SourceTags(read) {
    const header = await read(0, 10);
    const end = id3TagEnd(header);
    if (!end || end > sourceTagLimit) return {};
    const tags = {};
    for (const { frameId, payload } of id3Frames(await read(0, end))) {
      if (frameId === "TCOM" || frameId === "TCM") tags.composer ||= decodeId3Text(payload);
      if (frameId === "TRCK" || frameId === "TRK") tags.track_total ||= decodeId3Text(payload).split("/")[1];
      if (frameId === "COMM" || frameId === "COM") {
        tags.comment ||= decodeId3Text(payload, descriptionEnd(payload, 4, payload[0]));
      }
    }
    return tags;
  }

  async function readFlacSourceTags(read) {
    const decoder = new TextDecoder();
    if (decoder.decode(await read(0, 4)) !== "fLaC") return {};
    for (let offset = 4, blocks = 0; blocks < 128; blocks += 1) {
      const header = await read(offset, 4);
      if (header.length !== 4) break;
      const [flags, high, middle, low] = header;
      const size = (high << 16) | (middle << 8) | low;
      if ((flags & 0x7f) === 4) {
        const bytes = await read(offset + 4, size);
        if (bytes.length < 8) break;
        const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
        let cursor = 4 + view.getUint32(0, true);
        if (cursor + 4 > bytes.length) break;
        const count = view.getUint32(cursor, true);
        cursor += 4;
        const tags = {};
        for (let index = 0; index < count && cursor + 4 <= bytes.length; index += 1) {
          const length = view.getUint32(cursor, true);
          cursor += 4;
          if (cursor + length > bytes.length) break;
          const entry = decoder.decode(bytes.subarray(cursor, cursor + length));
          cursor += length;
          const divider = entry.indexOf("=");
          if (divider < 0) continue;
          const key = entry.slice(0, divider).toUpperCase();
          const value = entry.slice(divider + 1);
          if (key === "COMPOSER") tags.composer ||= value;
          if (key === "COMMENT" || key === "DESCRIPTION") tags.comment ||= value;
          if (key === "TRACKTOTAL" || key === "TOTALTRACKS") tags.track_total ||= value;
          if (key === "TRACKNUMBER") tags.track_total ||= value.split("/")[1];
        }
        return tags;
      }
      if (flags & 0x80) break;
      offset += size + 4;
    }
    return {};
  }

  async function readM4aSourceTags(read) {
    const findBox = m4aBoxFinder(read);
    const list = await m4aMetadataList(findBox);
    if (!list) return {};
    const tags = {};
    for (const [atom, key] of [["©wrt", "composer"], ["trkn", "track_total"], ["©cmt", "comment"]]) {
      const item = await findBox(atom, list.start, list.end);
      const data = item && await findBox("data", item.start, item.end);
      const length = data ? data.end - data.start - 8 : 0;
      if (length <= 0 || length > 65536) continue;
      const bytes = await read(data.start + 8, length);
      if (key === "track_total") {
        if (bytes.length >= 6) tags[key] = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getUint16(4);
      } else tags[key] = new TextDecoder().decode(bytes).replace(/\0+$/, "").trim();
    }
    return tags;
  }

  async function loadSourceTagFields(target) {
    const { track, controller } = target;
    const extension = track.path.split(".").at(-1).toLowerCase();
    const parse = { mp3: readMp3SourceTags, flac: readFlacSourceTags, m4a: readM4aSourceTags }[extension];
    if (!parse) return;
    const localKey = offlineTrackKey(track);
    const blob = localKey && await FlurbOfflineAudio.get(localKey).catch(() => null);
    if (controller.signal.aborted || (!blob && (!state.token || !state.libraryFolder || !navigator.onLine))) return;
    const read = blob
      ? async (offset, size) => new Uint8Array(await blob.slice(offset, offset + size).arrayBuffer())
      : artworkRangeReader(track, dropboxTrackPath(track), () => {}, controller.signal);
    const values = await parse(read);
    if (!trackInfo.open || trackInfoTarget !== target || controller.signal.aborted) return;
    for (const [key, , type] of catalogInfoFields) {
      if (type !== "source") continue;
      const input = trackInfoForm.elements.namedItem(key);
      if (!input.value && values[key]) input.value = values[key];
    }
  }

  const catalogInfoFields = [
    ["title", "Title"], ["artist", "Artist"], ["album", "Album"], ["album_artist", "Album artist"],
    ["composer", "Composer", "source"], ["genre", "Genre"], ["year", "Year", "number"],
    ["track_number", "Track number", "number"], ["track_total", "Track total", "source"],
    ["disc_number", "Disc number", "number"], ["disc_total", "Disc total", "number"],
    ["compilation", "Compilation", "checkbox"], ["comment", "Comment", "source"]
  ];
  let trackInfoTarget;
  let trackInfoSaving = false;

  function updateTrackInfoArtwork(track) {
    const image = $("#track-info-artwork");
    const artwork = state.artworkLinks.get(track.id);
    if (artwork) image.src = artwork;
    else image.removeAttribute("src");
    image.hidden = !artwork;
  }

  function openTrackInfo(track) {
    if (!track || trackInfo.open) return false;
    trackInfoTarget = { track, config: state.cloud, controller: new AbortController() };
    trackInfoError.textContent = "";
    trackInfoFields.replaceChildren();
    for (const [key, label, type = "text"] of catalogInfoFields) {
      const caption = document.createElement("label");
      caption.htmlFor = `track-info-input-${key}`;
      caption.textContent = label;
      const input = document.createElement("input");
      input.id = caption.htmlFor;
      input.name = key;
      input.type = type === "source" ? "text" : type;
      if (type === "source") {
        input.readOnly = true;
        input.placeholder = "Not recorded";
        input.title = "Read from the audio file";
      }
      if (type === "number") {
        input.min = "1";
        input.max = "2147483647";
        input.step = "1";
      }
      if (type === "checkbox") {
        input.checked = Boolean(track[key]);
        const option = document.createElement("label");
        option.className = "track-info-checkbox";
        option.append(input, "Part of a compilation");
        trackInfoFields.append(caption, option);
      } else {
        input.value = track[key] ?? "";
        trackInfoFields.append(caption, input);
      }
    }
    for (const [label, value] of [["Tag version", track.tag_version], ["Bitrate", track.bitrate], ["File type", track.path.match(/\.([^.\/]+)$/)?.[1].toUpperCase()]]) {
      const caption = document.createElement("span");
      caption.textContent = label;
      const detail = document.createElement("span");
      detail.className = "track-info-badge";
      detail.textContent = value || "Not recorded";
      trackInfoFields.append(caption, detail);
    }
    $("#track-info-path").textContent = track.path;
    updateTrackInfoArtwork(track);
    queueTrackArtwork(track, true);
    trackInfoSave.disabled = true;
    trackInfo.showModal();
    loadSourceTagFields(trackInfoTarget).catch(() => {});
    trackInfoFields.querySelector("input").focus();
    return true;
  }

  function trackInfoPatch() {
    const { track } = trackInfoTarget;
    const patch = {};
    for (const [key, , type] of catalogInfoFields) {
      if (type === "source") continue;
      const input = trackInfoForm.elements.namedItem(key);
      const value = type === "checkbox" ? Number(input.checked)
        : type === "number" ? (input.value === "" ? null : input.valueAsNumber) : input.value.trim();
      const original = type === "checkbox" ? Number(Boolean(track[key]))
        : type === "number" ? track[key] ?? null : (track[key] ?? "").trim();
      if (value !== original) patch[key] = value;
    }
    return patch;
  }

  trackInfoForm.addEventListener("input", () => {
    trackInfoSave.disabled = !trackInfoForm.checkValidity() || !Object.keys(trackInfoPatch()).length;
  });
  trackInfoCancel.addEventListener("click", () => trackInfo.close());
  trackInfo.addEventListener("close", () => {
    if (!trackInfo.open) trackInfoTarget.controller.abort();
  });
  trackInfo.addEventListener("cancel", event => {
    if (trackInfoSaving) event.preventDefault();
  });
  trackInfoForm.addEventListener("submit", async event => {
    event.preventDefault();
    if (trackInfoSave.disabled || trackInfoSaving) return;
    const { track, config } = trackInfoTarget;
    const patch = trackInfoPatch();
    if (state.cloud !== config || !state.catalog.has(track.id)) {
      trackInfoError.textContent = "This track is no longer available.";
      return;
    }
    trackInfoSaving = true;
    trackInfoSave.disabled = trackInfoCancel.disabled = true;
    trackInfoFields.inert = true;
    try {
      let found = false;
      const saved = await editCloud(cache => {
        found = cache.tracks.has(track.id);
        return found ? [{ kind: "track", key: track.id, patch }] : [];
      });
      if (saved && found) trackInfo.close();
      else trackInfoError.textContent = "Could not save track info.";
    } finally {
      trackInfoSaving = false;
      trackInfoSave.disabled = trackInfoCancel.disabled = false;
      trackInfoFields.inert = false;
    }
  });

  $("#desktop-track-info").addEventListener("click", () => {
    const { track } = desktopMenuTarget;
    closeDesktopTrackMenu();
    openTrackInfo(track);
  });

  desktopShowAlbum.addEventListener("click", () => {
    const { track } = desktopMenuTarget;
    closeDesktopTrackMenu();
    showAlbumInLibrary(track);
  });

  desktopRemoveTrack.addEventListener("click", () => {
    const { track, playlist } = desktopMenuTarget;
    closeDesktopTrackMenu();
    openDesktopPlaylistDialog("Delete from Playlist?",
      `Remove “${trackTitle(track)}” from “${playlist.name}”? The track will remain in your library.`,
      "Delete", () => removeDesktopPlaylistTrack(track, playlist));
  });

  async function removeDesktopPlaylistTrack(track, playlist) {
    let removed = false;
    const saved = await editCloud(cache => {
      const current = cache.playlists.get(playlist.id);
      const tracks = cache.members.get(playlist.id);
      if (!current || current.smart_rule || !tracks?.includes(track.id)) return [];
      removed = true;
      return [
        { kind: "members", key: playlist.id, patch: { tracks: tracks.filter(id => id !== track.id) } },
        playlistModified(playlist.id, appleTimestamp())
      ];
    });
    if (saved && removed) toast(`Removed from ${playlist.name}`, "success");
  }

  const desktopPlaylistMenu = $("#desktop-playlist-menu");
  const desktopPlaylistOrderButton = $("#desktop-playlist-order");
  const desktopPlaylistDialog = $("#desktop-playlist-dialog");
  const desktopPlaylistName = $("#desktop-playlist-name");
  const desktopPlaylistRule = $("#desktop-playlist-rule");
  let desktopPlaylistTarget;
  let desktopPlaylistAction;

  function desktopPlaylistOrderKey(playlist) {
    return `flurb.playlistOrder.${JSON.stringify([state.cloud?.origin, state.cloud?.id, playlist.id])}`;
  }

  function desktopPlaylistOrder(playlist) {
    if (playlist.smart_rule || playlist.manual_order == null) return null;
    const saved = localStorage.getItem(desktopPlaylistOrderKey(playlist));
    return saved === null ? Boolean(playlist.manual_order) : saved === "true";
  }

  function currentDesktopPlaylistOrder() {
    const playlist = state.viewMode === "playlists"
      ? state.playlists.find(item => item.id === state.activePlaylistId) : null;
    return playlist ? desktopPlaylistOrder(playlist) : null;
  }

  function closeDesktopPlaylistMenu() {
    desktopPlaylistMenu.hidden = true;
    desktopPlaylistTarget = null;
  }

  function openDesktopPlaylistMenu(event, playlist) {
    closeDesktopTrackMenu();
    desktopPlaylistTarget = playlist;
    const downloadAction = $("#desktop-offline-playlist");
    const downloadLabel = downloadAction.lastElementChild;
    downloadAction.replaceChildren(downloadLabel);
    downloadLabel.textContent = playlistExclusionLabel(playlist);
    downloadLabel.insertAdjacentHTML("beforebegin", `<i data-lucide="${playlistExclusionIcon(playlist)}" aria-hidden="true"></i>`);
    renderLucideIcons(downloadAction);
    const order = desktopPlaylistOrder(playlist);
    for (const option of desktopPlaylistMenu.querySelectorAll(".desktop-order-option")) option.hidden = order === null;
    desktopPlaylistOrderButton.setAttribute("aria-pressed", String(order === true));
    positionDesktopMenu(desktopPlaylistMenu, event);
  }

  function formatPlaylistDate(value) {
    if (value == null || (typeof value === "string" && !value.trim())) return "Not recorded";
    const date = new Date((Number(value) + APPLE_EPOCH_OFFSET) * 1000);
    return Number.isFinite(date.getTime()) ? desktopDate.format(date) : "Not recorded";
  }

  function openDesktopPlaylistDialog(title, message, submit, action, playlist = null) {
    $("#desktop-playlist-dialog-title").textContent = title;
    $("#desktop-playlist-dialog-message").textContent = message;
    $("#desktop-playlist-edit-fields").hidden = !playlist;
    desktopPlaylistName.disabled = !playlist;
    desktopPlaylistName.value = playlist?.name || "";
    if (playlist) {
      $("#desktop-playlist-created").textContent = formatPlaylistDate(playlist.created_at);
      $("#desktop-playlist-modified").textContent = formatPlaylistDate(state.cloudSnapshot?.modified.get(playlist.id));
    }
    desktopPlaylistRule.value = playlist?.smart_rule && playlist.smart_rule !== "hearted"
      ? "imported" : playlist?.smart_rule || "";
    $("#desktop-playlist-submit").textContent = submit;
    desktopPlaylistAction = action;
    desktopPlaylistDialog.showModal();
    (playlist ? desktopPlaylistName : $("#desktop-playlist-cancel")).focus();
  }

  $("#desktop-playlist-cancel").addEventListener("click", () => desktopPlaylistDialog.close());
  $("#desktop-playlist-form").addEventListener("submit", event => {
    event.preventDefault();
    const name = desktopPlaylistName.value.trim();
    if (!desktopPlaylistName.disabled && !name) return;
    const action = desktopPlaylistAction;
    desktopPlaylistDialog.close();
    action(name, desktopPlaylistRule.value);
  });

  $("#desktop-edit-playlist").addEventListener("click", () => {
    const playlist = desktopPlaylistTarget;
    closeDesktopPlaylistMenu();
    openDesktopPlaylistDialog("Edit playlist", "", "Save", (name, rule) => editCloud(cache => {
      const current = cache.playlists.get(playlist.id);
      if (!current) return [];
      const smartRule = rule === "imported" ? current.smart_rule : rule || null;
      if (current.name === name && (current.smart_rule || null) === smartRule) return [];
      return [
        { kind: "playlist", key: playlist.id, patch: { name, smart_rule: smartRule } },
        playlistModified(playlist.id, appleTimestamp())
      ];
    }), playlist);
  });

  desktopPlaylistOrderButton.addEventListener("click", () => {
    const playlist = desktopPlaylistTarget;
    closeDesktopPlaylistMenu();
    localStorage.setItem(desktopPlaylistOrderKey(playlist), String(!desktopPlaylistOrder(playlist)));
    desktopTrackCache = null;
    renderTracks(false);
  });

  $("#desktop-offline-playlist").addEventListener("click", () => {
    const playlist = desktopPlaylistTarget;
    closeDesktopPlaylistMenu();
    togglePlaylistExclusion(playlist);
  });
  $("#desktop-delete-playlist").addEventListener("click", () => {
    const playlist = desktopPlaylistTarget;
    closeDesktopPlaylistMenu();
    confirmPlaylistDeletion(playlist);
  });
  function confirmPlaylistDeletion(playlist) {
    openDesktopPlaylistDialog("Delete playlist?", `Delete “${playlist.name}”? Its tracks will remain in your library.`,
      "Delete", async () => {
        const active = state.activePlaylistId === playlist.id;
        let deleted = false;
        const saved = await editCloud(cache => {
          if (!cache.playlists.has(playlist.id)) return [];
          deleted = true;
          return [
            { kind: "playlist", key: playlist.id, patch: null },
            { kind: "metadata", key: `playlist_modified_v1:${playlist.id}`, patch: null }
          ];
        });
        if (saved && deleted) {
          if (isPlaylistExcluded(playlist)) FlurbOfflineAudio.setExcluded(offlineLibraryKey(), playlist.id, false);
          if (active && state.viewMode === "playlists" && !state.activePlaylistId) setViewMode("library");
        }
      });
  }

  function renamePlaylist(playlist, name) {
    return editCloud(cache => cache.playlists.has(playlist.id) ? [
      { kind: "playlist", key: playlist.id, patch: { name } },
      playlistModified(playlist.id, appleTimestamp())
    ] : []);
  }

  document.addEventListener("pointerdown", event => {
    if (!desktopTrackMenu.contains(event.target)) closeDesktopTrackMenu();
    if (!desktopPlaylistMenu.contains(event.target)) closeDesktopPlaylistMenu();
  });
  els.tableScroll.addEventListener("scroll", closeDesktopTrackMenu);
  $(".desktop-playlists").addEventListener("scroll", closeDesktopPlaylistMenu);

  let playlistPickerTrack = null;
  let playlistPickerBusy = false;

  function openPlaylistPicker(track) {
    playlistPickerTrack = track;
    playlistPickerBusy = false;
    els.playlistPickerMessage.textContent = "";
    els.playlistPickerMessage.classList.remove("is-error");
    els.playlistPickerList.removeAttribute("aria-busy");
    els.playlistPickerList.replaceChildren();
    const playlists = state.playlists.filter((playlist) => !playlist.smart_rule)
      .sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: "base" }));
    for (const playlist of playlists) {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = playlist.name;
      button.addEventListener("click", () => selectPlaylist(playlist));
      els.playlistPickerList.append(button);
    }
    els.playlistPickerList.scrollTop = 0;
    if (!playlists.length) els.playlistPickerMessage.textContent = "No editable playlists yet.";
    els.playlistPicker.showModal();
  }
  async function selectPlaylist(playlist) {
    const track = playlistPickerTrack;
    if (!track || playlistPickerBusy) return;
    playlistPickerBusy = true;
    els.playlistPickerList.setAttribute("aria-busy", "true");
    const result = await addTrackToPlaylist(track, playlist);
    if (playlistPickerTrack !== track || !els.playlistPicker.open) return;
    playlistPickerBusy = false;
    els.playlistPickerList.removeAttribute("aria-busy");
    if (result === "added") {
      els.playlistPicker.close();
      toast(`Added to ${playlist.name}`, "success");
      return;
    }
    els.playlistPickerMessage.classList.add("is-error");
    els.playlistPickerMessage.textContent = result === "duplicate"
      ? `This track is already in ${playlist.name}.`
      : result === "unavailable" ? "This track or playlist is no longer available." : "Could not add this track. Try again.";
  }
  function showAlbumInLibrary(track) {
    const catalogTrack = state.catalog.get(track.id);
    if (!catalogTrack) return;
    const origin = captureView();
    const path = compilationAlbumPath(catalogTrack) || albumPath(catalogTrack);
    history.replaceState({ ...history.state, flurbView: origin }, "", location.href);
    restoreView({ view: "library", path, playlistId: null, recentGridReturn: null, query: "", searchScroll: null, limit: 100 });
    history.pushState({ flurbView: captureView() }, "", location.href);
  }
  function makeFolderRow(folder, index = 0) {
    const row = document.createElement("button");
    row.type = "button";
    row.className = "library-row folder-row artist-row";
    row.setAttribute("aria-label", `Open ${folder.name}`);
    const leading = document.createElement("span");
    leading.className = "track-leading folder-leading";
    leading.innerHTML = '<i class="folder-icon" data-lucide="folder" aria-hidden="true"></i>';
    const copy = document.createElement("span");
    copy.className = "track-copy";
    const title = document.createElement("span");
    title.className = "track-name";
    title.textContent = folder.name;
    const meta = document.createElement("span");
    meta.className = "track-meta";
    meta.textContent = state.folderPath === CATALOG_ROOT ? "ARTIST" : "FOLDER";
    copy.append(title, meta);
    row.append(leading, copy);
    row.addEventListener("click", () => {
      state.folderHistory = folderAncestors(folder.path_lower);
      history.pushState({ flurbFolder: folder.path_lower }, "", location.href);
      loadLibraryFolder(folder.path_lower);
    });
    return row;
  }
  function makeTrackRow(track, index, grouped = false) {
    const row = document.createElement("div");
    row.setAttribute("role", "listitem");
    row.setAttribute("tabindex", "0");
    const isCurrent = state.current?.id === track.id;
    const isPlaying = isCurrent && !els.audio.paused && !els.audio.ended;
    row.dataset.trackId = track.id;
    row.className = `library-row track-row${isCurrent ? " is-playing" : ""}`;
    row.classList.toggle("desktop-group-track", grouped);
    const artworkShell = document.createElement("span");
    artworkShell.className = "track-artwork-shell";
    const placeholder = document.createElement("i");
    placeholder.className = "artwork-placeholder";
    placeholder.setAttribute("data-lucide", isPlaying ? "volume-2" : "music-2");
    placeholder.setAttribute("aria-hidden", "true");
    if (grouped) {
      artworkShell.setAttribute("aria-hidden", "true");
    } else if (isPlaying) {
      artworkShell.classList.add("playing-speaker");
      artworkShell.append(placeholder);
    } else {
      const artwork = document.createElement("img");
      artwork.className = "track-artwork";
      artwork.alt = "";
      artwork.width = 44;
      artwork.height = 44;
      artworkShell.append(artwork, placeholder);
      registerTrackArtwork(artwork, track);
    }
    const copy = document.createElement("div");
    copy.className = "track-copy";
    const title = document.createElement("span");
    title.className = "track-name";
    const meta = document.createElement("span");
    meta.className = "track-meta";
    meta.textContent = playerArtist(track);
    copy.append(title, meta);
    const actions = document.createElement("div");
    actions.className = "track-actions";
    const favorite = document.createElement("button");
    favorite.type = "button";
    favorite.className = `icon-button track-favorite${state.favorites.has(track.id) ? " active" : ""}`;
    favorite.innerHTML = '<i data-lucide="heart" aria-hidden="true"></i>';
    favorite.addEventListener("click", (event) => { event.stopPropagation(); toggleFavorite(track); });
    const saved = document.createElement("span");
    saved.className = "track-saved";
    saved.setAttribute("role", "img");
    saved.setAttribute("aria-label", "Saved offline");
    saved.title = "Saved offline";
    saved.innerHTML = savedIcon;
    saved.hidden = !isSavedOffline(track);
    if (desktopLayout.matches) copy.append(saved);
    else actions.append(saved);
    actions.append(favorite);
    if (!desktopLayout.matches) {
      actions.append(makeMobileActions(`More actions for ${trackTitle(track)}`, [
        ["list-music", "Add to playlist", () => openPlaylistPicker(track)],
        ["library", "Show album in library", () => showAlbumInLibrary(track)]
      ]));
    }
    if (desktopLayout.matches) {
      const cell = (value) => {
        const element = document.createElement("span");
        element.className = "desktop-track-cell";
        element.textContent = value;
        return element;
      };
      if (!grouped) row.append(artworkShell);
      const number = cell(track.track_number || "");
      number.classList.add("desktop-track-number");
      const speaker = document.createElement("span");
      speaker.className = "desktop-track-speaker";
      speaker.hidden = !isPlaying;
      speaker.innerHTML = '<i data-lucide="volume-2" aria-hidden="true"></i>';
      number.append(speaker);
      row.append(number, copy, actions,
        cell(formatTime(Number(track.duration))), cell(playerArtist(track)), cell(playerAlbum(track)),
        cell(desktopTrackDate(track)));
    } else row.append(artworkShell, copy, actions);
    updateTrackRowTitle(row, track);
    if (desktopLayout.matches) {
      row.draggable = true;
      if (desktopSelectedTrack?.id === track.id && desktopSelectedTrack.context === playbackContext()) {
        row.setAttribute("aria-current", "true");
      }
      row.addEventListener("click", event => {
        if (!event.target.closest("button")) selectDesktopTrack(row, track);
      });
      row.addEventListener("focus", () => selectDesktopTrack(row, track));
      row.addEventListener("dragstart", event => {
        if (!event.dataTransfer || event.target.closest("button")) { event.preventDefault(); return; }
        desktopDraggedTrack = track.id;
        selectDesktopTrack(row, track);
        event.dataTransfer.effectAllowed = "copy";
        event.dataTransfer.setData(desktopTrackDragType, track.id);
      });
      row.addEventListener("dragend", () => {
        desktopDraggedTrack = null;
        $(".desktop-playlists .is-drop-target")?.classList.remove("is-drop-target");
      });
    }
    row.addEventListener(desktopLayout.matches ? "dblclick" : "click", (event) => {
      if (!event.target.closest("button")) playTrack(track);
    });
    if (desktopLayout.matches) row.addEventListener("contextmenu", (event) => {
      event.preventDefault();
      selectDesktopTrack(row, track);
      openDesktopTrackMenu(event, track);
    });
    row.addEventListener("keydown", (event) => {
      if (!desktopLayout.matches && (event.key === "Enter" || event.key === " ") && event.target === row) {
        event.preventDefault();
        playTrack(track);
      }
    });
    return row;
  }
  function updatePlayingRows() {
    updateTransport();
    const current = state.current?.id;
    const selector = current ? '.track-row.is-playing, .track-row[data-track-id="' + CSS.escape(current) + '"]' : ".track-row.is-playing";
    for (const row of els.tableBody.querySelectorAll(selector)) {
      const track = state.catalog.get(row.dataset.trackId);
      if (!track) continue;
      const selected = track.id === current;
      const playing = selected && !els.audio.paused && !els.audio.ended;
      row.classList.toggle("is-playing", selected);
      if (row.classList.contains("desktop-group-track")) {
        row.querySelector(".desktop-track-speaker").hidden = !playing;
        updateTrackRowTitle(row, track);
        continue;
      }
      const shell = row.querySelector(".track-artwork-shell");
      if (shell.classList.contains("playing-speaker") === playing) continue;
      const oldImage = shell.querySelector("img");
      if (oldImage) {
        state.artworkObserver?.unobserve(oldImage);
        state.artworkElements.get(track.id)?.delete(oldImage);
      }
      shell.className = "track-artwork-shell";
      shell.classList.toggle("playing-speaker", playing);
      shell.innerHTML = '<i class="artwork-placeholder" aria-hidden="true"></i>';
      shell.firstElementChild.dataset.lucide = playing ? "volume-2" : "music-2";
      if (!playing) {
        const image = document.createElement("img");
        image.className = "track-artwork";
        image.alt = "";
        image.width = image.height = 44;
        shell.prepend(image);
        registerTrackArtwork(image, track);
      }
      renderLucideIcons(shell);
      updateTrackRowTitle(row, track);
    }
  }
  function playbackContext() {
    return JSON.stringify([state.viewMode, state.folderPath, state.activePlaylistId, els.search.value.trim().toLocaleLowerCase()]);
  }
  function* contextTracks() {
    if (desktopLayout.matches) {
      yield* desktopTracks();
      return;
    }
    const query = els.search.value.trim().toLocaleLowerCase();
    if (isRecentlyAddedGrid()) {
      const cutoff = recentCutoff();
      for (const album of recentAlbums(query)) {
        yield* album.tracks.filter((track) => addedDate(track) >= cutoff).sort(albumTrackOrder);
      }
    } else if (state.viewMode === "playlists" && !state.activePlaylistId) {
      const seen = new Set();
      for (const { item } of playlistRows(query)) {
        for (const track of item?.tracks || []) {
          if (seen.has(track.id)) continue;
          seen.add(track.id);
          yield track;
        }
      }
    } else if (state.viewMode === "library") {
      function* collect(folders, tracks, atRoot = false) {
        for (const { kind, item } of libraryRows(folders, tracks, atRoot)) {
          if (kind === "track") yield item;
          else if (kind === "folder") yield* collect(item.folders, item.tracks);
        }
      }
      yield* collect(state.entries.filter((folder) => folder.name.toLocaleLowerCase().includes(query)),
        filteredTracks(), state.folderPath === CATALOG_ROOT);
    } else {
      yield* filteredTracks();
    }
  }
  let warmPlaybackTimer;
  function schedulePlaybackWarmup() {
    clearTimeout(warmPlaybackTimer);
    warmPlaybackTimer = setTimeout(() => {
      if (!state.cloudSnapshot || !state.token || !state.libraryFolder || state.shuffle ||
          state.loadingTrack || !els.audio.paused ||
          (state.playback?.context === playbackContext() && !state.playback.finished)) return;
      const track = contextTracks().next().value;
      if (track) playbackLink(track).pending.catch(() => {});
    }, 200);
  }
  let streamConnection;
  function preconnectStream(link) {
    const url = new URL(link, location.href);
    if (url.protocol !== "https:" || streamConnection?.href === url.origin + "/") return;
    streamConnection?.remove();
    streamConnection = document.createElement("link");
    streamConnection.rel = "preconnect";
    streamConnection.href = url.origin;
    document.head.append(streamConnection);
  }
  function playbackLink(track, refresh = false, remoteOnly = false) {
    const path = dropboxTrackPath(track);
    const localKey = offlineTrackKey(track);
    const local = !remoteOnly && (isSavedOffline(track) || (!navigator.onLine && offlinePlan?.tracks.has(localKey)));
    const key = local ? `saved:${localKey}` : path;
    const links = state.playbackLinks;
    const previous = links.get(key);
    if (!refresh && previous && previous.expires > Date.now()) return previous;
    const entry = { expires: Date.now() + 2 * 60 * 60 * 1000 };
    entry.pending = (async () => {
      if (local) {
        entry.blob = await FlurbOfflineAudio.get(localKey).catch(() => null);
        if (entry.blob) { entry.expires = Infinity; return; }
      }
      if (!navigator.onLine) throw new Error("This track hasn’t been saved for offline playback.");
      entry.link = (await dropbox("/files/get_temporary_link", { path })).link;
      if (typeof entry.link !== "string" || !entry.link) throw new Error("Dropbox didn’t return a playback link.");
      if (!state.loadingTrack) preconnectStream(entry.link);
    })().catch((error) => {
      if (links.get(key) === entry) links.delete(key);
      throw error;
    });
    links.delete(key);
    links.set(key, entry);
    if (links.size > 32) links.delete(links.keys().next().value);
    return entry;
  }
  function prepareNextTrack() {
    const queue = state.playback;
    if (!queue || queue.finished || !state.token || !state.libraryFolder || state.repeat === "one") return;
    const next = FlurbPlayback.upcoming(queue, state.repeat === "all");
    const ids = [next, ...queue.order.slice(queue.position + 2, queue.position + 3)];
    for (const id of ids) {
      const track = state.catalog.get(id);
      if (track && (navigator.onLine || isSavedOffline(track))) playbackLink(track).pending.catch(() => {});
    }
  }
  els.tableBody.addEventListener("pointerdown", (event) => {
    if (!event.isPrimary || event.button !== 0 || event.target.closest("button") ||
        !state.token || !state.libraryFolder) return;
    const row = event.target.closest(".track-row");
    const track = state.catalog.get(row?.dataset.trackId);
    if (track) playbackLink(track).pending.catch(() => {});
  }, { passive: true });

  let hoverWarmup;
  els.tableBody.addEventListener("pointerover", (event) => {
    const row = event.target.closest(".track-row");
    if (event.pointerType !== "mouse" || !row || row.contains(event.relatedTarget)) return;
    clearTimeout(hoverWarmup);
    hoverWarmup = setTimeout(() => {
      const track = state.catalog.get(row.dataset.trackId);
      if (row.matches(":hover") && track && state.token && state.libraryFolder &&
          !state.loadingTrack && !navigator.connection?.saveData) playbackLink(track).pending.catch(() => {});
    }, 100);
  });
  function lastTrackKey() {
    return `flurb.lastTrack:${offlineLibraryKey()}`;
  }
  let lastTrackSavedAt = 0;
  function rememberPlayback(force = false) {
    if (!state.cloud || state.loadingTrack || state.restoredTrack ||
        state.current?.id !== state.audioTrackId || !state.catalog.has(state.audioTrackId)) return;
    const now = Date.now();
    if (!force && now - lastTrackSavedAt < 5000) return;
    lastTrackSavedAt = now;
    localStorage.setItem(lastTrackKey(), JSON.stringify({ id: state.audioTrackId, position: state.playbackPosition }));
  }
  function restoreLastTrack() {
    const saved = localStorage.getItem(lastTrackKey());
    let checkpoint;
    try { checkpoint = JSON.parse(saved); } catch (_) {}
    const track = state.catalog.get(checkpoint?.id ?? saved);
    if (!track) return;
    state.current = track;
    state.restoredTrack = true;
    state.playbackPosition = Number.isFinite(checkpoint?.position) && checkpoint.position > 0 ? checkpoint.position : 0;
    setPlayerMetadata(track);
    updatePlayerArtwork(track);
    queueTrackArtwork(track, true);
    updateFavoriteButton();
    updateTransport();
    renderProgress();
  }
  function playTrack(track) {
    startPlayback({ selected: track.id });
  }
  function startPlayback({ selected = null, restore = false } = {}) {
    if (!state.token || !state.libraryFolder) return openSettings();
    if (selected && !navigator.onLine && !isSavedOffline(state.catalog.get(selected))) {
      return toast("This track hasn’t been saved for offline playback");
    }

    const listView = !isRecentlyAddedGrid() && state.viewMode !== "library" &&
      (state.viewMode !== "playlists" || state.activePlaylistId);
    let tracks;
    const visible = listView || state.viewMode === "library" ? filteredTracks() : null;
    if (!desktopLayout.matches && navigator.onLine && state.viewMode === "library" && filteredView.libraryRows) {
      tracks = filteredView.ids ??= filteredView.libraryRows.map(({ item }) => item.id);
    } else if (!desktopLayout.matches && listView && navigator.onLine) {
      tracks = filteredView.ids ??= visible.map((track) => track.id);
    } else {
      tracks = [];
      for (const track of contextTracks()) {
        if (navigator.onLine || isSavedOffline(track)) tracks.push(track.id);
      }
    }
    if (restore && selected && !tracks.includes(selected)) tracks = [selected];
    if (!tracks.length) return toast(navigator.onLine ? "No playable tracks in this view" : "No saved tracks in this view");
    const queue = FlurbPlayback.create(tracks, { start: selected, shuffle: state.shuffle });
    queue.context = playbackContext();
    state.playback = queue;
    return playQueuedTrack({ position: restore ? state.playbackPosition : 0 });
  }
  function setAudioSessionType(type) {
    try {
      if (navigator.audioSession && navigator.audioSession.type !== type) navigator.audioSession.type = type;
    } catch (_) {}
  }
  let cancelAudioStart;
  function startAudio() {
    cancelAudioStart?.();
    setAudioSessionType("playback");
    const { audio } = els;
    return new Promise((resolve, reject) => {
      const finish = error => {
        clearTimeout(deadline);
        audio.removeEventListener("playing", onPlaying);
        audio.removeEventListener("error", onError);
        if (cancelAudioStart === cancel) cancelAudioStart = null;
        if (error) reject(error);
        else resolve();
      };
      const onPlaying = () => { if (!audio.paused && audio.readyState >= 2) finish(); };
      const onError = () => finish(new Error("The audio stream failed before playback started."));
      const cancel = () => finish(new DOMException("Playback request was superseded.", "AbortError"));
      const deadline = setTimeout(() => finish(new DOMException("The stream did not start playing in time.", "TimeoutError")), 8000);
      cancelAudioStart = cancel;
      audio.addEventListener("playing", onPlaying);
      audio.addEventListener("error", onError);
      try {
        // Invoke play on the original click or lock-screen action's call stack.
        Promise.resolve(audio.play()).then(() => {
          if (!audio.paused && !audio.seeking && audio.readyState >= 3) finish();
        }, finish);
      } catch (error) {
        finish(error);
      }
    });
  }
  function playbackFailure(error) {
    if (error.name === "NotAllowedError") return "The browser blocked playback. Tap Play to try again.";
    if (error.name === "TimeoutError") return "The stream did not start playing in time.";
    const messages = {
      2: "The audio stream was interrupted while loading.",
      3: "The browser couldn’t decode the audio file.",
      4: "The audio file is unavailable or its format isn’t supported."
    };
    return messages[els.audio.error?.code] || friendlyError(error);
  }
  function playAudioSource(track, entry, position) {
    state.bufferingAudio = true;
    state.playbackPosition = position;
    const previousObjectURL = state.audioObjectURL;
    state.audioObjectURL = entry.blob ? URL.createObjectURL(entry.blob) : null;
    els.audio.src = state.audioObjectURL || entry.link;
    if (previousObjectURL) URL.revokeObjectURL(previousObjectURL);
    state.audioTrackId = track.id;
    if (position > 0) els.audio.currentTime = position;
    const started = startAudio();
    renderProgress();
    return started;
  }
  async function playQueuedTrack({ position = 0, refreshLink = false } = {}) {
    const track = state.catalog.get(FlurbPlayback.current(state.playback));
    if (!track) return;
    const requestId = ++state.playRequest;
    cancelAudioStart?.();
    state.loadingTrack = true;
    state.restoredTrack = false;
    state.interruptedPosition = null;
    state.current = track;
    state.bufferingAudio = true;
    state.playbackPosition = position;
    try {
      const entry = playbackLink(track, refreshLink, refreshLink && Boolean(state.audioObjectURL) && navigator.onLine);
      // Use the prepared link on the ended callback's call stack.
      const started = entry.link || entry.blob ? playAudioSource(track, entry, position) : entry.pending.then(() => {
        if (requestId === state.playRequest) return playAudioSource(track, entry, position);
      });
      const result = started.catch((error) => error);
      if (!entry.link && !entry.blob) renderProgress();
      updatePlayerArtwork(track);
      if (!state.artworkLinks.has(track.id) && supportsArtwork(track)) {
        const folder = state.libraryFolder;
        const key = artworkCacheKey(folder, dropboxTrackPath(track));
        FlurbArtworkCache.get(key).then((record) => {
          if (record?.cover && state.current?.id === track.id && artworkTrackIsCurrent(track, folder) &&
              !state.completedMetadata.has(track.id) && !state.artworkLinks.has(track.id)) publishArtwork(track, record.cover);
        }).catch(() => {});
      }
      queueTrackArtwork(track, true);
      setPlayerMetadata(track);
      els.nowAlbum.innerHTML = '<span class="player-loading" role="status" aria-label="Loading track"><i></i></span>';
      updateFavoriteButton();
      updateTransport();
      const error = await result;
      if (requestId !== state.playRequest) return;
      if (error) {
        if (error.name === "TimeoutError") els.audio.pause();
        const canRetry = entry.link || entry.blob || error.name === "TimeoutError" || error instanceof TypeError;
        if (!canRetry || refreshLink || error.name === "NotAllowedError" || !navigator.onLine) throw error;
        const replacement = playbackLink(track, true, Boolean(entry.blob) && navigator.onLine);
        await replacement.pending;
        if (requestId !== state.playRequest) return;
        await playAudioSource(track, replacement, position);
      }
      if (requestId === state.playRequest) {
        state.loadingTrack = false;
        rememberPlayback(true);
        hideNotice();
      }
    } catch (error) {
      if (requestId === state.playRequest) {
        if (error.name === "TimeoutError") els.audio.pause();
        const reason = /path\/not_found/.test(error.message) ? "This file is missing from this device’s Dropbox music folder." : playbackFailure(error);
        showNotice(`Could not play this track. ${reason}`, "error");
      }
    } finally {
      if (requestId === state.playRequest) {
        state.loadingTrack = false;
        if (els.audio.paused) {
          state.bufferingAudio = false;
          setAudioSessionType("auto");
        }
        pumpArtworkQueue();
        setPlayerMetadata(state.current);
        updatePlayingRows();
      }
    }
  }
  async function resumePlayback() {
    if (state.loadingTrack || cancelAudioStart) return;
    if (state.restoredTrack) return startPlayback({ selected: state.current?.id, restore: true });
    if (!state.playback || state.playback.finished) return startPlayback();
    const { audio } = els;
    if (state.audioTrackId !== state.current?.id) return playQueuedTrack();
    const position = state.interruptedPosition ?? (audio.error ? state.playbackPosition : audio.currentTime);
    const recovering = state.interruptedPosition !== null;
    state.interruptedPosition = null;
    if (audio.error || !audio.getAttribute("src")) return playQueuedTrack({ position, refreshLink: true });
    const requestId = ++state.playRequest;
    try {
      // Keep the buffered source if it still works after an interruption.
      if (recovering && audio.currentTime !== position) audio.currentTime = position;
      await startAudio();
      if (requestId === state.playRequest) {
        hideNotice();
        updatePlayingRows();
      }
    } catch (error) {
      if (requestId !== state.playRequest) return;
      if (error.name === "TimeoutError") audio.pause();
      if (error.name === "NotAllowedError" || !navigator.onLine) {
        showNotice(playbackFailure(error), "error");
        return;
      }
      return playQueuedTrack({ position, refreshLink: true });
    }
  }
  function pausePlayback({ releaseSession = false } = {}) {
    state.playRequest += 1;
    cancelAudioStart?.();
    state.loadingTrack = false;
    els.audio.pause();
    if (releaseSession) setAudioSessionType("auto");
    state.bufferingAudio = false;
    pumpArtworkQueue();
    if (state.current) setPlayerMetadata(state.current);
    updateTransport();
  }
  function setShuffle(enabled) {
    state.shuffle = enabled;
    if (state.playback) FlurbPlayback.setShuffle(state.playback, enabled);
    prepareNextTrack();
    els.shuffle.classList.toggle("active", enabled);
    els.shuffle.setAttribute("aria-label", `Shuffle ${enabled ? "on" : "off"}`);
    els.shuffle.setAttribute("aria-pressed", String(enabled));
    schedulePlaybackWarmup();
  }
  function playNext(direction = 1) {
    const queue = state.playback;
    if (!queue) return false;
    for (let remaining = queue.tracks.length; remaining > 0; remaining -= 1) {
      if (!FlurbPlayback.step(queue, direction, state.repeat === "all")) return false;
      const track = state.catalog.get(FlurbPlayback.current(queue));
      if (track && (navigator.onLine || isSavedOffline(track))) {
        playQueuedTrack();
        return true;
      }
    }
    return false;
  }
  function playPrevious() {
    if (els.audio.currentTime > 3) els.audio.currentTime = 0;
    else playNext(-1);
  }
  function playFromCurrentView() {
    if (state.restoredTrack || (state.playback?.context === playbackContext() && !state.playback.finished)) {
      return resumePlayback();
    }
    return startPlayback();
  }
  function registerMediaSessionActions() {
    const session = navigator.mediaSession;
    if (!session?.setActionHandler) return;
    const actions = {
      play: () => document.hidden || state.interruptedPosition !== null
        ? resumePlayback() : playFromCurrentView(),
      pause: pausePlayback,
      previoustrack: playPrevious,
      nexttrack: () => playNext(1),
      seekto: (details) => { if (Number.isFinite(details.seekTime)) els.audio.currentTime = details.seekTime; }
    };
    Object.entries(actions).forEach(([action, handler]) => { try { session.setActionHandler(action, handler); } catch (_) {} });
    // iOS Safari can retain its default 10-second controls unless these are explicitly removed.
    ["seekbackward", "seekforward"].forEach((action) => { try { session.setActionHandler(action, null); } catch (_) {} });
  }
  function updateTransport() {
    const hasTrack = Boolean(state.current);
    els.play.disabled = (!hasTrack && !state.catalog.size) || state.loadingTrack;
    els.nowPlayingLink.disabled = !hasTrack;
    els.playerArtworkButton.disabled = !state.current || (desktopLayout.matches && !state.artworkLinks.has(state.current.id));
    if (hasTrack) updateNowPlayingLabel();
    else els.nowPlayingLink.setAttribute("aria-label", "Nothing playing");
    els.previous.disabled = !hasTrack || state.restoredTrack;
    els.next.disabled = !hasTrack || state.restoredTrack;
    els.progress.disabled = !hasTrack || !Number.isFinite(els.audio.duration);
    els.play.classList.toggle("playing", !els.audio.paused);
    els.play.setAttribute("aria-label", els.audio.paused ? "Play" : "Pause");
    if (navigator.mediaSession) navigator.mediaSession.playbackState = !hasTrack || state.restoredTrack ? "none" : els.audio.paused ? "paused" : "playing";
  }
  function updateFavoriteButton() {
    updatePlayerSavedIcon();
    const active = Boolean(state.current && state.favorites.has(state.current.id));
    els.nowFavorite.disabled = !state.current || !state.catalog.has(state.current.id);
    els.nowFavorite.classList.toggle("active", active);
    els.nowFavorite.setAttribute("aria-label", active ? "Remove current track from favorites" : "Favorite current track");
  }
  let keyboardBaselineHeight = window.visualViewport?.height || window.innerHeight;
  let keyboardOpen = false;
  function syncSearchState() {
    document.body.classList.toggle("is-searching", Boolean(els.search.value.trim()));
    const viewport = window.visualViewport;
    if (!viewport || !usesMobileList()) {
      keyboardOpen = false;
      keyboardBaselineHeight = viewport?.height || window.innerHeight;
    } else {
      const heightLost = keyboardBaselineHeight - viewport.height;
      const bottomInset = window.innerHeight - viewport.offsetTop - viewport.height;
      if (keyboardOpen) {
        // Blur can fire before Safari has moved the visual viewport back down.
        keyboardOpen = heightLost > 70 || bottomInset > 40;
      } else if (document.activeElement === els.search || els.newPlaylist.open) {
        keyboardOpen = heightLost > 100 || bottomInset > 100;
        keyboardBaselineHeight = Math.max(keyboardBaselineHeight, viewport.height);
      } else {
        keyboardBaselineHeight = viewport.height;
      }
    }
    document.body.classList.toggle("is-keyboard-open", keyboardOpen);
  }
  function syncMobileViewport() {
    // iOS can briefly retain the old visual viewport offset after rotation.
    const viewport = keyboardOpen && usesMobileList() ? window.visualViewport : null;
    const viewportTop = Math.max(0, viewport?.offsetTop || 0);
    const viewportBottom = Math.max(0, window.innerHeight - viewportTop - (viewport?.height || window.innerHeight));
    document.documentElement.style.setProperty("--visual-viewport-top", `${viewportTop}px`);
    document.documentElement.style.setProperty("--visual-viewport-bottom", `${viewportBottom}px`);
    if (viewport) document.documentElement.style.setProperty("--keyboard-viewport-height", `${viewport.height}px`);
    else document.documentElement.style.removeProperty("--keyboard-viewport-height");
    if (!keyboardOpen && usesMobileList() && document.scrollingElement.scrollTop) {
      window.scrollTo({ top: 0, behavior: "instant" });
    }
    const stickyHeight = els.librarySticky.getBoundingClientRect().height;
    if (stickyHeight > 0) document.documentElement.style.setProperty("--library-sticky-height", `${stickyHeight}px`);
    const playerHeight = els.player.getBoundingClientRect().height;
    if (playerHeight > 0) document.documentElement.style.setProperty("--player-height", `${playerHeight}px`);
    if (!els.settingsOverlay.hidden) syncSettingsPlayerClearance();
  }
  let viewportSyncPending = false;
  function scheduleViewportSync() {
    if (viewportSyncPending) return;
    viewportSyncPending = true;
    requestAnimationFrame(() => {
      viewportSyncPending = false;
      syncSearchState();
      syncMobileViewport();
    });
  }
  function toggleFavorite(track) {
    return editCloud((cache) => {
      const current = cache.tracks.get(track.id);
      return current ? [{ kind: "track", key: track.id, patch: { favorite: current.favorite ? 0 : 1 } }] : [];
    });
  }
  function formatTime(seconds) {
    if (!Number.isFinite(seconds)) return "0:00";
    const minutes = Math.floor(seconds / 60);
    return `${minutes}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;
  }
  function renderProgress() {
    const duration = els.audio.duration;
    if (!state.restoredTrack && state.interruptedPosition === null && !state.bufferingAudio && !els.audio.error && navigator.audioSession?.state !== "interrupted") {
      state.playbackPosition = els.audio.currentTime;
    }
    const position = state.playbackPosition;
    if (Number.isFinite(duration) && duration > 0) {
      els.progress.value = String((position / duration) * 100);
      els.elapsed.textContent = formatTime(position);
      els.duration.textContent = formatTime(duration);
    } else {
      els.progress.value = "0";
      els.elapsed.textContent = formatTime(position);
      els.duration.textContent = "0:00";
    }
    els.progress.style.setProperty("--progress", `${Number(els.progress.value)}%`);
    if (Number.isFinite(duration) && duration > 0 && navigator.mediaSession?.setPositionState) {
      try { navigator.mediaSession.setPositionState({ duration, playbackRate: els.audio.playbackRate || 1, position: Math.min(position, duration) }); } catch (_) {}
    }
    updateTransport();
  }
  function updateSearchResults() {
    const searching = Boolean(els.search.value.trim());
    const scroller = catalogScroller();
    els.clearSearch.disabled = !els.search.value;
    syncSearchState();
    schedulePlaybackWarmup();
    if (searching) {
      state.searchScroll ??= { top: scroller.scrollTop, limit: state.displayLimit };
      state.displayLimit = 100;
      renderTracks();
    } else {
      const saved = state.searchScroll;
      state.searchScroll = null;
      if (saved) state.displayLimit = saved.limit;
      renderTracks();
      if (saved) scroller.scrollTo({ top: saved.top, behavior: "instant" });
    }
  }
  $("#mobile-search-toggle").addEventListener("click", () => {
    els.librarySticky.classList.add("is-search-focused");
    els.search.focus();
  });
  els.search.addEventListener("input", updateSearchResults);
  els.search.addEventListener("focus", () => {
    els.librarySticky.classList.add("is-search-focused");
    syncSearchState();
  });
  els.search.addEventListener("blur", () => {
    els.librarySticky.classList.remove("is-search-focused");
    scheduleViewportSync();
  });
  function handleSearchViewportResize() {
    scheduleViewportSync();
    if (els.search.value.trim()) scrollToSearchLetter();
  }
  window.visualViewport?.addEventListener("resize", handleSearchViewportResize);
  window.visualViewport?.addEventListener("scroll", scheduleViewportSync);
  window.addEventListener("resize", handleSearchViewportResize);
  window.addEventListener("scroll", scheduleViewportSync, { passive: true });
  function resetViewportAfterRotation() {
    if (document.activeElement === els.search) els.search.blur();
    keyboardOpen = false;
    keyboardBaselineHeight = window.visualViewport?.height || window.innerHeight;
    document.body.classList.remove("is-keyboard-open");
    syncMobileViewport();
    handleSearchViewportResize();
  }
  window.addEventListener("orientationchange", resetViewportAfterRotation);
  window.matchMedia("(orientation: portrait)").addEventListener("change", resetViewportAfterRotation);
  syncMobileViewport();
  if ("ResizeObserver" in window) {
    const viewportSizeObserver = new ResizeObserver(scheduleViewportSync);
    viewportSizeObserver.observe(els.librarySticky);
    viewportSizeObserver.observe(els.player);
  }
  els.clearSearch.addEventListener("pointerdown", (event) => event.preventDefault());
  els.clearSearch.addEventListener("click", () => {
    els.search.value = "";
    updateSearchResults();
  });
  function mobileSearchIsOpen() {
    return !desktopLayout.matches && els.librarySticky.classList.contains("is-search-focused");
  }
  function dismissMobileSearch() {
    els.search.blur();
    els.librarySticky.classList.remove("is-search-focused");
  }
  let tappedWithSearchOpen = false;
  document.addEventListener("pointerdown", () => {
    tappedWithSearchOpen = mobileSearchIsOpen();
  }, true);
  document.addEventListener("pointercancel", () => {
    tappedWithSearchOpen = false;
  }, true);
  document.addEventListener("click", event => {
    const wasOpen = mobileSearchIsOpen() || (event.detail > 0 && tappedWithSearchOpen);
    tappedWithSearchOpen = false;
    if (!wasOpen || event.target.closest(".search-box")) return;
    const navigation = event.target.closest("#view-button, .breadcrumb-root");
    dismissMobileSearch();
    if (navigation) return;
    event.preventDefault();
    event.stopImmediatePropagation();
  }, true);
  els.viewButton.addEventListener("pointerdown", event => {
    if (!desktopLayout.matches && document.activeElement === els.search) event.preventDefault();
  });
  els.viewButton.addEventListener("click", () => {
    if (!desktopLayout.matches) dismissMobileSearch();
    els.viewMenu.hidden = !els.viewMenu.hidden;
    els.viewButton.setAttribute("aria-expanded", String(!els.viewMenu.hidden));
  });
  els.recentOption.addEventListener("click", () => setViewMode("recent"));
  els.favoritesOption.addEventListener("click", () => setViewMode("favorites"));
  els.playlistsOption.addEventListener("click", () => setViewMode("playlists"));
  els.libraryOption.addEventListener("click", () => setViewMode("library"));
  document.addEventListener("click", (event) => {
    if (!els.viewMenu.hidden && !event.target.closest(".mode-picker")) {
      els.viewMenu.hidden = true;
      els.viewButton.setAttribute("aria-expanded", "false");
      event.preventDefault();
      event.stopImmediatePropagation();
      return;
    }
    const openTrackMenus = document.querySelectorAll(".track-overflow > .track-overflow-menu:not([hidden])");
    if (openTrackMenus.length && !event.target.closest(".track-overflow")) {
      const tappedTrack = event.target.closest(".track-row");
      openTrackMenus.forEach((menu) => { menu.hidden = true; });
      if (tappedTrack) { event.preventDefault(); event.stopImmediatePropagation(); }
    }
  }, true);
  function desktopRowForTrack(track) {
    desktopTracks();
    const selector = `.track-row[data-track-id="${CSS.escape(track.id)}"]`;
    let row = els.tableBody.querySelector(selector);
    if (!row && desktopWindow?.locations.has(track.id)) {
      els.tableScroll.scrollTop = desktopWindow.locations.get(track.id);
      renderDesktopWindow();
      row = els.tableBody.querySelector(selector);
    }
    return row;
  }

  function selectedTableTrack() {
    if (desktopSelectedTrack?.context === playbackContext()) return state.catalog.get(desktopSelectedTrack.id);
    return null;
  }

  function moveTableSelection(direction) {
    const tracks = desktopTracks();
    const selected = selectedTableTrack();
    const index = selected ? tracks.findIndex(track => track.id === selected.id) : -1;
    const next = index < 0 ? (direction > 0 ? 0 : tracks.length - 1) : index + direction;
    const track = tracks[next];
    if (!track) return;
    const row = desktopRowForTrack(track);
    if (!row) return;
    selectDesktopTrack(row, track);
    row.focus({ preventScroll: true });
    const scroller = els.tableScroll;
    const viewport = scroller.getBoundingClientRect();
    const bounds = row.getBoundingClientRect();
    if (bounds.top < viewport.top) scroller.scrollTop += bounds.top - viewport.top;
    else if (bounds.bottom > viewport.top + scroller.clientHeight) {
      scroller.scrollTop += bounds.bottom - viewport.top - scroller.clientHeight;
    }
  }

  function jumpToPlayingTrack() {
    const track = state.current && state.catalog.get(state.current.id);
    if (!desktopLayout.matches || !track) return false;
    if (!desktopTracks().some(candidate => candidate.id === track.id)) {
      history.replaceState({ ...history.state, flurbView: captureView() }, "", location.href);
      restoreView({ view: "library", path: CATALOG_ROOT, playlistId: null, recentGridReturn: null,
        query: "", searchScroll: null, limit: 100 });
      history.pushState({ flurbView: captureView() }, "", location.href);
    }
    const row = desktopRowForTrack(track);
    if (!row) return false;
    const scroller = catalogScroller();
    const top = scroller.scrollTop + row.getBoundingClientRect().top - scroller.getBoundingClientRect().top;
    const maxScroll = Math.max(0, scroller.scrollHeight - scroller.clientHeight);
    scroller.scrollTo({ top: Math.min(top, maxScroll), behavior: "instant" });
    selectDesktopTrack(row, track);
    return true;
  }
  document.addEventListener("keydown", (event) => {
    const desktopShortcut = desktopLayout.matches && !event.defaultPrevented && !event.isComposing &&
        !event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey &&
        els.settingsOverlay.hidden && desktopTrackMenu.hidden && desktopPlaylistMenu.hidden &&
        playlistSortMenu.hidden && playlistFilterMenu.hidden &&
        !document.querySelector("dialog[open]") &&
        !(event.target instanceof Element && event.target.closest("input, textarea, select, [contenteditable]"));
    if (desktopShortcut && event.code === "Space") {
      event.preventDefault();
      if (!event.repeat) els.play.click();
      return;
    }
    if (desktopShortcut && els.artworkViewer.hidden) {
      switch (event.key) {
        case "ArrowUp":
        case "ArrowDown":
          event.preventDefault();
          moveTableSelection(event.key === "ArrowUp" ? -1 : 1);
          return;
        case "ArrowLeft":
        case "ArrowRight":
          event.preventDefault();
          if (!event.repeat) playNext(event.key === "ArrowLeft" ? -1 : 1);
          return;
        case "Enter": {
          const track = selectedTableTrack();
          if (track && !(event.target instanceof Element && event.target.closest("button, a, [role=separator]"))) {
            event.preventDefault();
            if (!event.repeat) playTrack(track);
          }
          break;
        }
      }
    }
    if (desktopLayout.matches && event.code === "KeyI" && (event.metaKey || event.ctrlKey) &&
        !event.altKey && !event.shiftKey && els.settingsOverlay.hidden && els.artworkViewer.hidden &&
        !document.querySelector("dialog[open]") && desktopSelectedTrack?.context === playbackContext() &&
        openTrackInfo(state.catalog.get(desktopSelectedTrack.id))) {
      event.preventDefault();
      closeDesktopTrackMenu();
      return;
    }
    if (event.code === "KeyL" && (event.metaKey || event.altKey) && !event.ctrlKey && !event.shiftKey &&
        els.artworkViewer.hidden && els.settingsOverlay.hidden && jumpToPlayingTrack()) {
      event.preventDefault();
      return;
    }
    if (event.key === "Escape" && (!playlistSortMenu.hidden || !playlistFilterMenu.hidden)) { closePlaylistToolbarMenus(); return; }
    if (event.key === "Escape" && !desktopPlaylistMenu.hidden) { closeDesktopPlaylistMenu(); return; }
    if (event.key === "Escape" && !desktopTrackMenu.hidden) { closeDesktopTrackMenu(); return; }
    if (event.key === "Escape" && !els.artworkViewer.hidden) { closeArtworkViewer(); return; }
    if (event.key === "Escape" && !els.settingsOverlay.hidden) { closeSettings(); return; }
    if (event.key === "Escape" && !els.viewMenu.hidden) {
      els.viewMenu.hidden = true;
      els.viewButton.setAttribute("aria-expanded", "false");
      els.viewButton.focus();
    }
  });
  els.playlistPickerClose.addEventListener("click", () => els.playlistPicker.close());
  els.playlistPicker.addEventListener("click", (event) => {
    if (event.target === els.playlistPicker) els.playlistPicker.close();
  });
  els.playlistPicker.addEventListener("close", () => {
    const track = playlistPickerTrack;
    playlistPickerTrack = null;
    playlistPickerBusy = false;
    if (track) els.tableBody.querySelector(`[data-track-id="${CSS.escape(track.id)}"] .track-more`)?.focus({ preventScroll: true });
  });
  els.playlistPickerCreate.addEventListener("click", () => {
    if (!playlistPickerTrack || playlistPickerBusy) return;
    const track = playlistPickerTrack;
    els.playlistPicker.close();
    openNewPlaylist(track);
  });
  async function submitNewPlaylist() {
    if (newPlaylistBusy) return;
    const name = els.newPlaylistName.value.trim();
    if (!name) {
      els.newPlaylistMessage.textContent = "Enter a playlist name.";
      els.newPlaylistName.focus();
      return;
    }
    newPlaylistBusy = true;
    els.newPlaylistName.readOnly = true;
    els.newPlaylistSubmit.disabled = els.newPlaylistCancel.disabled = true;
    els.newPlaylistMessage.textContent = "";
    try {
      const saved = renamePlaylistTarget ? await renamePlaylist(renamePlaylistTarget, name) : await createPlaylist(name, newPlaylistTrack);
      if (saved) els.newPlaylist.close();
      else els.newPlaylistMessage.textContent = "Could not save the playlist. Try again.";
    } finally {
      newPlaylistBusy = false;
      els.newPlaylistName.readOnly = false;
      els.newPlaylistSubmit.disabled = els.newPlaylistCancel.disabled = false;
    }
  }
  els.newPlaylistSubmit.addEventListener("click", submitNewPlaylist);
  els.newPlaylistName.addEventListener("keydown", event => {
    if (event.key !== "Enter" || event.isComposing) return;
    event.preventDefault();
    if (!event.repeat) submitNewPlaylist();
  });
  els.newPlaylistCancel.addEventListener("click", () => els.newPlaylist.close());
  els.newPlaylist.addEventListener("close", scheduleViewportSync);
  els.newPlaylist.addEventListener("cancel", (event) => { if (newPlaylistBusy) event.preventDefault(); });
  els.settingsLink.addEventListener("click", (event) => { event.preventDefault(); openSettings(); });
  els.settingsButton.addEventListener("click", openSettings);
  $("#mobile-settings-option").addEventListener("click", () => {
    els.viewMenu.hidden = true;
    els.viewButton.setAttribute("aria-expanded", "false");
    openSettings();
  });
  els.settingsClose.addEventListener("click", closeSettings);
  els.settingsOverlay.querySelector("[data-close-settings]").addEventListener("click", closeSettings);
  els.settingsOverlay.addEventListener("click", (event) => { if (event.target === els.settingsOverlay) closeSettings(); });
  let titlePointerStart = null;
  els.nowTitleViewport.addEventListener("pointerdown", (event) => {
    if (!els.nowTitleViewport.classList.contains("is-overflowing")) return;
    titlePointerStart = { x: event.clientX, y: event.clientY };
    els.nowTitleViewport.classList.add("is-manual-scrolling");
    els.nowTitleViewport.scrollLeft = 0;
  });
  document.addEventListener("pointermove", (event) => {
    if (titlePointerStart && Math.abs(event.clientX - titlePointerStart.x) > 6 && Math.abs(event.clientX - titlePointerStart.x) > Math.abs(event.clientY - titlePointerStart.y)) state.titleScrollGesture = true;
  });
  const finishTitlePointer = () => {
    if (!titlePointerStart) return;
    titlePointerStart = null;
    setTimeout(() => { state.titleScrollGesture = false; }, 350);
  };
  document.addEventListener("dragstart", (event) => {
    if (event.target instanceof HTMLImageElement) event.preventDefault();
  });
  document.addEventListener("pointerup", finishTitlePointer);
  document.addEventListener("pointercancel", finishTitlePointer);
  els.nowPlayingLink.addEventListener("click", (event) => {
    if (state.titleScrollGesture) { event.preventDefault(); state.titleScrollGesture = false; return; }
    if (!desktopLayout.matches && els.artworkViewer.hidden) {
      openArtworkViewer(state.current);
      return;
    }
    if (state.current) {
      if (!els.artworkViewer.hidden) closeArtworkViewer();
      showAlbumInLibrary(state.current);
    }
  });
  $(".player-track").addEventListener("click", event => {
    if (!desktopLayout.matches && els.artworkViewer.hidden && !event.target.closest("button")) {
      openArtworkViewer(state.current);
    }
  });
  $("#artwork-viewer-close").addEventListener("click", closeArtworkViewer);
  els.playerArtworkButton.addEventListener("click", () => {
    if (!els.artworkViewer.hidden) closeArtworkViewer();
    else openArtworkViewer(state.current);
  });
  let artworkSwipeStart = null;
  els.artworkViewer.addEventListener("pointerdown", (event) => {
    if (event.pointerType === "mouse" || els.artworkViewer.hidden) return;
    artworkSwipeStart = { x: event.clientX, y: event.clientY };
  });
  els.artworkViewer.addEventListener("pointerup", (event) => {
    if (!artworkSwipeStart) return;
    const dx = event.clientX - artworkSwipeStart.x;
    const dy = event.clientY - artworkSwipeStart.y;
    artworkSwipeStart = null;
    if (dy > 80 && dy > Math.abs(dx) * 1.2) closeArtworkViewer();
  });
  els.artworkViewer.addEventListener("pointercancel", () => { artworkSwipeStart = null; });
  window.addEventListener("resize", () => {
    if (!els.artworkViewer.hidden && state.viewerTrack) {
      updateViewerArtwork(state.viewerTrack);
      const stickyBottom = els.librarySticky.getBoundingClientRect().bottom;
      const playerTop = els.player.getBoundingClientRect().top;
      els.artworkViewer.style.top = `${Math.max(0, stickyBottom)}px`;
      els.artworkViewer.style.bottom = `${Math.max(0, window.innerHeight - playerTop)}px`;
    }
  });
  window.addEventListener("resize", updateTitleMarquee);
  function refreshDropboxFolder() {
    const previousFolder = state.libraryFolder?.path_lower;
    try { state.libraryFolder = JSON.parse(localStorage.getItem("flurb.dropbox.libraryFolder") || "null"); } catch (_) { state.libraryFolder = null; }
    state.token = readDropboxToken();
    state.refreshToken = localStorage.getItem("flurb.dropbox.refreshToken") || "";
    state.tokenExpiresAt = Number(localStorage.getItem("flurb.dropbox.tokenExpiresAt") || 0);
    if (!state.token || previousFolder !== state.libraryFolder?.path_lower) state.playbackLinks = new Map();
    if (!state.token && state.current) {
      state.playRequest += 1;
      state.current = null;
      state.restoredTrack = false;
      state.playback = null;
      state.audioTrackId = null;
      state.loadingTrack = false;
      els.audio.pause();
      setAudioSessionType("auto");
      els.audio.removeAttribute("src");
      els.audio.load();
      if (state.audioObjectURL) URL.revokeObjectURL(state.audioObjectURL);
      state.audioObjectURL = null;
      closeArtworkViewer();
      els.nowTitle.textContent = "Nothing playing yet";
      els.nowAlbum.textContent = "";
      updateTitleMarquee();
      updateFavoriteButton();
      updateTransport();
      if (navigator.mediaSession) navigator.mediaSession.metadata = null;
    }
    state.completedMetadata.clear();
    state.artworkCheckedAt.clear();
    state.artworkRechecks.clear();
    state.recentArtworkPreload = null;
    for (const queued of state.artworkQueue.splice(0)) state.artworkLoading.delete(queued.id);
    for (const link of state.artworkLinks.values()) revokeArtworkLink(link);
    state.artworkLinks.clear();
    recentAlbumTiles.clear();
    updatePlayerArtwork(state.current);
    configureOfflineAudio();
    renderTracks();
  }
  window.addEventListener("message", (event) => {
    if (event.origin !== location.origin || event.source !== $("#settings-frame").contentWindow) return;
    if (event.data?.type === "flurb-library-selected") {
      refreshDropboxFolder();
      closeSettings();
    }
    if (event.data?.type === "flurb-dropbox-session-changed") refreshDropboxFolder();
    if (event.data?.type === "flurb-turso-changed") loadCloudConfig();
    if (event.data?.type === "flurb-turso-status-request") sendCloudStatus();
    if (event.data?.type === "flurb-offline-audio-request") sendOfflineStatus();
    if (event.data?.type === "flurb-offline-audio-changed") configureOfflineAudio();
  });
  window.addEventListener("storage", (event) => {
    if (event.key === "flurb.turso.connection") loadCloudConfig();
    const category = Object.keys(FlurbOfflineAudio.preferences).find(key => FlurbOfflineAudio.preferences[key] === event.key);
    if (category) {
      const categories = FlurbOfflineAudio.enabledCategories().filter(key => key !== category);
      if (event.newValue === "on") categories.push(category);
      configureOfflineAudio(categories);
    }
    if (event.key === FlurbOfflineAudio.exclusionsKey) configureOfflineAudio();
    if (event.key === "flurb.dropbox.libraryFolder" || event.key === DROPBOX_SIGNED_OUT) refreshDropboxFolder();
  });
  window.addEventListener("online", () => {
    configureOfflineAudio();
    syncCloud();
    state.recentArtworkPreload = null;
    pumpArtworkQueue();
    checkVisibleArtwork();
  });
  window.addEventListener("offline", () => {
    configureOfflineAudio();
    syncCloud();
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) { rememberPlayback(true); return; }
    announceOfflineCompletion();
    syncCloud();
    checkVisibleArtwork();
  });
  setInterval(() => {
    refreshRecentCutoff();
    if ((offlinePlan?.enabled && offlineCutoff !== recentCutoff()) || Date.now() >= offlineRetryAt) configureOfflineAudio();
    if (!document.hidden && navigator.onLine && !runningCloud && Date.now() >= nextCloudPoll) syncCloud();
  }, 5000);
  setInterval(checkVisibleArtwork, ARTWORK_REVISION_INTERVAL);
  els.play.addEventListener("click", () => {
    if (!els.audio.paused) pausePlayback();
    else playFromCurrentView();
  });
  els.previous.addEventListener("click", playPrevious);
  els.next.addEventListener("click", () => playNext(1));
  els.shuffle.addEventListener("click", () => {
    setShuffle(!state.shuffle);
  });
  els.repeat.addEventListener("click", () => {
    state.repeat = state.repeat === "off" ? "all" : state.repeat === "all" ? "one" : "off";
    els.repeat.classList.toggle("active", state.repeat !== "off");
    els.repeat.setAttribute("aria-label", `Repeat ${state.repeat}`);
    els.repeat.title = `Repeat ${state.repeat}`;
    els.repeat.innerHTML = `<i data-lucide="${state.repeat === "one" ? "repeat-1" : "repeat"}" aria-hidden="true"></i>`;
    renderLucideIcons(els.repeat);
    els.audio.loop = state.repeat === "one";
    prepareNextTrack();
  });
  els.nowFavorite.addEventListener("click", () => { if (state.current) toggleFavorite(state.current); });
  els.progress.addEventListener("input", () => {
    els.progress.style.setProperty("--progress", `${Number(els.progress.value)}%`);
    if (Number.isFinite(els.audio.duration)) els.audio.currentTime = (Number(els.progress.value) / 100) * els.audio.duration;
  });
  window.addEventListener("pagehide", () => rememberPlayback(true));
  els.audio.addEventListener("timeupdate", () => {
    renderProgress();
    if (!els.audio.paused && !els.audio.ended) rememberPlayback();
  });
  els.audio.addEventListener("loadedmetadata", renderProgress);
  els.audio.addEventListener("play", updateTransport);
  els.audio.addEventListener("playing", () => {
    state.bufferingAudio = false;
    prepareNextTrack();
    renderProgress();
    registerMediaSessionActions();
  });
  els.audio.addEventListener("waiting", () => { state.bufferingAudio = !els.audio.paused; });
  els.audio.addEventListener("seeked", () => {
    if (els.audio.paused && !state.loadingTrack) state.bufferingAudio = false;
    renderProgress();
  });
  els.audio.addEventListener("pause", () => {
    rememberPlayback(true);
    updatePlayingRows();
  });
  els.audio.addEventListener("ended", () => {
    if (!state.playback || state.repeat === "one" || state.audioTrackId !== state.current?.id) return;
    if (!playNext()) {
      state.playback.finished = true;
      setAudioSessionType("auto");
      updatePlayingRows();
    }
  });
  els.audio.addEventListener("error", () => {
    if (state.current && !state.loadingTrack && !els.audio.paused) {
      showNotice(playbackFailure(new Error("The audio stream was interrupted. Tap Play to retry.")), "error");
    }
  });



  navigator.audioSession?.addEventListener?.("statechange", () => {
    if (navigator.audioSession.state === "interrupted" && (state.loadingTrack || navigator.audioSession.type === "playback")) {
      if (state.audioTrackId === state.current?.id) state.interruptedPosition = state.playbackPosition;
      pausePlayback({ releaseSession: true });
      rememberPlayback(true);
    }
    renderProgress();
  });
  for (const button of document.querySelectorAll("[data-desktop-view]")) {
    button.addEventListener("click", () => setViewMode(button.dataset.desktopView));
  }
  const playlistSortButton = $("#desktop-sort-playlists");
  const playlistFilterButton = $("#desktop-filter-playlists");
  const playlistSortMenu = $("#desktop-playlist-sort-menu");
  const playlistFilterMenu = $("#desktop-playlist-filter-menu");

  function closePlaylistToolbarMenus() {
    playlistSortMenu.hidden = playlistFilterMenu.hidden = true;
    playlistSortButton.setAttribute("aria-expanded", "false");
    playlistFilterButton.setAttribute("aria-expanded", "false");
  }

  function togglePlaylistToolbarMenu(button, menu) {
    const open = menu.hidden;
    closePlaylistToolbarMenus();
    if (!open) return;
    const anchor = button.getBoundingClientRect();
    positionDesktopMenu(menu, { clientX: anchor.left, clientY: anchor.bottom + 4 });
    button.setAttribute("aria-expanded", "true");
  }

  function setDesktopPlaylistFilter(active) {
    desktopPlaylistOrderOnly = active;
    const label = active ? "Clear playlist filter" : "Filter playlists";
    playlistFilterButton.classList.toggle("is-filtered", active);
    playlistFilterButton.setAttribute("aria-label", label);
    playlistFilterButton.title = label;
    closePlaylistToolbarMenus();
    desktopPlaylistRows = null;
    updateDesktopNavigation();
  }

  playlistSortButton.addEventListener("click", () => togglePlaylistToolbarMenu(playlistSortButton, playlistSortMenu));
  playlistFilterButton.addEventListener("click", () => {
    if (desktopPlaylistOrderOnly) setDesktopPlaylistFilter(false);
    else togglePlaylistToolbarMenu(playlistFilterButton, playlistFilterMenu);
  });
  $("#desktop-filter-playlist-order").addEventListener("click", () => setDesktopPlaylistFilter(true));
  for (const option of playlistSortMenu.querySelectorAll("[data-playlist-sort]")) {
    option.addEventListener("click", () => {
      desktopPlaylistSortMode = option.dataset.playlistSort;
      for (const item of playlistSortMenu.querySelectorAll("button")) item.setAttribute("aria-pressed", String(item === option));
      playlistSortButton.title = `Sort playlists: ${option.textContent}`;
      closePlaylistToolbarMenus();
      desktopPlaylistRows = null;
      updateDesktopNavigation();
    });
  }
  document.addEventListener("pointerdown", event => {
    if (!event.target.closest(".desktop-playlist-toolbar, .desktop-playlist-options")) closePlaylistToolbarMenus();
  });

  $("#desktop-add-playlist").addEventListener("click", () => {
    if (state.viewMode !== "playlists") setViewMode("playlists");
    openNewPlaylist();
  });
  for (const button of document.querySelectorAll("[data-track-sort]")) {
    button.addEventListener("click", () => {
      const field = button.dataset.trackSort;
      const previous = desktopHeaderSort();
      const direction = previous?.field === field ? -previous.direction : field === "date" ? -1 : 1;
      desktopSort.set(activeScrollKey, { field, direction });
      state.displayLimit = 100;
      renderTracks(false);
      catalogScroller().scrollTo({ top: 0, behavior: "instant" });
    });
  }
  desktopLayout.addEventListener("change", () => {
    closePlaylistToolbarMenus();
    arrangeDesktopControls();
    updateSettingsPresentation();
    if (state.current && !state.loadingTrack) setPlayerMetadata(state.current);
    updateTitleMarquee();
    refreshCatalogView(false);
  });
  arrangeDesktopControls();
  installDesktopColumnResize();
  installHistoryNavigation();
  renderLucideIcons();
  updateConnection();
  updateTransport();
  refreshCatalogView();
  loadCloudConfig();
  handleOAuthReturn();
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("./sw.js", { scope: "./", updateViaCache: "none" }).catch(() => {});

})();
