import { initializeApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";
import {
  getAuth,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getFirestore,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

let map = L.map("map").setView([45.25, -63.4], 7);
let songMarkerLayer = L.markerClusterGroup({ showCoverageOnHover: false });
let deleteMode = false;
let locationWatchId = null;
let alertedSongs = new Set();
let database = null;
let auth = null;
let currentUser = null;
let activeUserId = null;
let unsubscribeSongs = null;
let unsubscribeSeedState = null;
let songsReady = false;
let starterSeeded = false;
let songs = [];
let selectedSongId = null;

const SONG_ALERT_RADIUS_METERS = 10000;
const SONG_ALERT_RESET_RADIUS_METERS = 12000;
const MAX_LOCATION_ACCURACY_METERS = 150;

L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
  maxZoom: 19,
  attribution:
    '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
}).addTo(map);
songMarkerLayer.addTo(map);

function youtubeLink(title) {
  return (
    "https://music.youtube.com/search?q=" +
    encodeURIComponent(title)
  );
}

let noteIcon = L.divIcon({
  className: "note-icon",
  html: '<div class="note-marker">♫</div>',
  iconSize: [42, 42],
  iconAnchor: [21, 21],
});

function setDatabaseStatus(message, isError) {
  let status = document.getElementById("database-status");
  status.textContent = message;
  status.classList.toggle("error", Boolean(isError));
}

function setAuthStatus(message, isError) {
  let status = document.getElementById("auth-status");
  status.textContent = message;
  status.classList.toggle("error", Boolean(isError));
}

function setSongActionsEnabled(enabled) {
  document.getElementById("add-song-button").disabled = !enabled;
  document.getElementById("delete-song-button").disabled = !enabled;
  document.getElementById("location-alert-button").disabled = !enabled;
}

function normalizeSongRecord(record, index) {
  if (!record || typeof record !== "object" || Array.isArray(record)) {
    throw new Error("Song " + (index + 1) + " is not a valid object.");
  }

  let title = typeof record.title === "string" ? record.title.trim() : "";
  let text = typeof record.text === "string" ? record.text.trim() : "";
  let artist = record.artist == null ? "" : record.artist;
  let lat = record.lat;
  let lng = record.lng;
  if (
    !title ||
    !text ||
    typeof artist !== "string" ||
    typeof lat !== "number" ||
    typeof lng !== "number" ||
    !Number.isFinite(lat) ||
    !Number.isFinite(lng) ||
    lat < -90 ||
    lat > 90 ||
    lng < -180 ||
    lng > 180
  ) {
    throw new Error("Song " + (index + 1) + " has missing or invalid fields.");
  }

  return {
    id:
      typeof record.id === "string" && record.id
        ? record.id
        : "song-" + (index + 1),
    title: title,
    artist: artist.trim(),
    text: text,
    lat: lat,
    lng: lng,
  };
}

function updateSeedButton() {
  let button = document.getElementById("seed-songs-button");
  let shouldShow = currentUser && songsReady && songs.length === 0 && !starterSeeded;
  button.hidden = !shouldShow;
  button.disabled = !shouldShow;
}

function stopFirestoreListeners() {
  if (unsubscribeSongs) {
    unsubscribeSongs();
    unsubscribeSongs = null;
  }
  if (unsubscribeSeedState) {
    unsubscribeSeedState();
    unsubscribeSeedState = null;
  }
}

function subscribeToSongs() {
  stopFirestoreListeners();
  songsReady = false;
  starterSeeded = false;
  setSongActionsEnabled(false);
  setDatabaseStatus("Loading songs from Firestore...", false);

  unsubscribeSongs = onSnapshot(
    query(collection(database, "songs"), orderBy("title")),
    function (snapshot) {
      try {
        let shouldFitMap = !songsReady;
        songs = snapshot.docs.map(function (songDocument, index) {
          return normalizeSongRecord(
            Object.assign({ id: songDocument.id }, songDocument.data()),
            index,
          );
        });
        songsReady = true;
        showSongs();
        if (shouldFitMap && songs.length > 0) {
          map.fitBounds(
            L.latLngBounds(
              songs.map(function (song) {
                return [song.lat, song.lng];
              }),
            ).pad(0.1),
          );
        }
        setSongActionsEnabled(true);
        setDatabaseStatus(
          songs.length
            ? "Connected. " + songs.length + " songs loaded."
            : "Connected. No songs are saved yet.",
          false,
        );
        updateSeedButton();
      } catch (error) {
        setSongActionsEnabled(false);
        setDatabaseStatus("Invalid song data in Firestore: " + error.message, true);
      }
    },
    function (error) {
      songsReady = false;
      setSongActionsEnabled(false);
      setDatabaseStatus("Could not read songs: " + error.message, true);
      updateSeedButton();
    },
  );

  unsubscribeSeedState = onSnapshot(
    doc(database, "metadata", "starter-seed"),
    function (snapshot) {
      starterSeeded = snapshot.exists();
      updateSeedButton();
    },
    function (error) {
      setDatabaseStatus("Could not check starter-song status: " + error.message, true);
    },
  );
}

function handleAuthState(user) {
  if (!user) {
    stopFirestoreListeners();
    currentUser = null;
    activeUserId = null;
    songsReady = false;
    starterSeeded = false;
    songs = [];
    selectedSongId = null;
    deleteMode = false;
    stopLocationAlerts("Sign in to use location alerts.");
    setSongActionsEnabled(false);
    document.getElementById("app-panel").hidden = true;
    document.getElementById("login-panel").hidden = false;
    updateSeedButton();
    showSongs();
    return;
  }

  if (activeUserId === user.uid) {
    return;
  }

  currentUser = user;
  activeUserId = user.uid;
  document.getElementById("login-panel").hidden = true;
  document.getElementById("app-panel").hidden = false;
  setTimeout(function () {
    map.invalidateSize();
    subscribeToSongs();
  }, 0);
}

function initializeFirebase() {
  setSongActionsEnabled(false);
  let config = window.FIREBASE_CONFIG;
  if (
    !config ||
    !config.apiKey ||
    !config.authDomain ||
    !config.projectId ||
    !config.appId
  ) {
    document.getElementById("login-button").disabled = true;
    document.getElementById("forgot-password-button").disabled = true;
    setAuthStatus(
      "Firebase is not configured. Add your web app settings to firebase-config.js and publish Firestore rules.",
      true,
    );
    return;
  }

  try {
    let app = initializeApp(config);
    auth = getAuth(app);
    database = getFirestore(app);
    document.getElementById("login-button").disabled = false;
    document.getElementById("forgot-password-button").disabled = false;
    setAuthStatus("Sign in with an account created by the project administrator.", false);
    onAuthStateChanged(
      auth,
      handleAuthState,
      function (error) {
        setAuthStatus("Could not check sign-in status: " + error.message, true);
      },
    );
  } catch (error) {
    setAuthStatus("Could not initialize Firebase: " + error.message, true);
  }
}

async function seedStarterSongs() {
  let button = document.getElementById("seed-songs-button");
  button.disabled = true;
  setDatabaseStatus("Importing starter songs...", false);
  try {
    let response = await fetch("songs.json", { cache: "no-store" });
    if (!response.ok) {
      throw new Error("The starter file request failed with status " + response.status + ".");
    }
    let records = await response.json();
    if (!Array.isArray(records)) {
      throw new Error("songs.json must contain a JSON array.");
    }
    let starterSongs = records.map(normalizeSongRecord);
    let imported = await runTransaction(database, async function (transaction) {
      let marker = doc(database, "metadata", "starter-seed");
      let markerSnapshot = await transaction.get(marker);
      if (markerSnapshot.exists()) {
        return false;
      }

      for (let song of starterSongs) {
        transaction.set(doc(database, "songs", song.id), {
          title: song.title,
          artist: song.artist,
          text: song.text,
          lat: song.lat,
          lng: song.lng,
        });
      }
      transaction.set(marker, { seeded: true });
      return true;
    });
    setDatabaseStatus(
      imported ? "Starter songs imported." : "Starter songs were already imported.",
      false,
    );
  } catch (error) {
    setDatabaseStatus("Could not import starter songs: " + error.message, true);
  } finally {
    updateSeedButton();
  }
}

function distanceInMeters(lat1, lng1, lat2, lng2) {
  let radians = Math.PI / 180;
  let latitudeDifference = (lat2 - lat1) * radians;
  let longitudeDifference = (lng2 - lng1) * radians;
  let haversine =
    Math.sin(latitudeDifference / 2) ** 2 +
    Math.cos(lat1 * radians) *
      Math.cos(lat2 * radians) *
      Math.sin(longitudeDifference / 2) ** 2;
  return 6371000 * 2 * Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine));
}

function setLocationAlertStatus(message) {
  document.getElementById("location-status").textContent = message;
}

function stopLocationAlerts(message) {
  if (locationWatchId !== null) {
    navigator.geolocation.clearWatch(locationWatchId);
  }
  locationWatchId = null;
  alertedSongs.clear();
  document.getElementById("location-alert-button").textContent =
    "Enable location alerts";
  if (message) {
    setLocationAlertStatus(message);
  }
}

function checkNearbySongs(position) {
  let { latitude, longitude, accuracy } = position.coords;
  if (accuracy > MAX_LOCATION_ACCURACY_METERS) {
    setLocationAlertStatus(
      "Location alerts are on. Waiting for a more accurate GPS signal.",
    );
    return;
  }

  let nearbySongs = [];
  for (let song of songs) {
    let distance = distanceInMeters(latitude, longitude, song.lat, song.lng);
    if (distance > SONG_ALERT_RESET_RADIUS_METERS) {
      alertedSongs.delete(song.id);
    }
    if (
      distance <= SONG_ALERT_RADIUS_METERS &&
      !alertedSongs.has(song.id)
    ) {
      nearbySongs.push({ song: song, distance: distance });
    }
  }

  if (nearbySongs.length === 0) {
    return;
  }

  nearbySongs.sort(function (a, b) {
    return a.distance - b.distance;
  });
  let song = nearbySongs[0].song;
  for (let nearbySong of nearbySongs) {
    alertedSongs.add(nearbySong.song.id);
  }

  try {
    let notification = new Notification("Nearby song: " + song.title, {
      body: song.text || "You're near a place connected to this song.",
    });
    notification.onclick = function () {
      window.focus();
      showSong(song);
      notification.close();
    };
    setLocationAlertStatus(
      "Location alerts are on. Nearby song: " + song.title,
    );
  } catch (error) {
    setLocationAlertStatus(
      "Could not display a nearby song notification: " + error.message,
    );
  }
}

function handleLocationError(error) {
  if (error.code === error.PERMISSION_DENIED) {
    stopLocationAlerts(
      "Location permission was denied. Allow location access in your browser settings to use alerts.",
    );
  } else if (error.code === error.POSITION_UNAVAILABLE) {
    setLocationAlertStatus("Your current location is unavailable.");
  } else {
    setLocationAlertStatus("Timed out while checking your location. Still trying.");
  }
}

async function toggleLocationAlerts() {
  if (locationWatchId !== null) {
    stopLocationAlerts("Location alerts are off.");
    return;
  }

  if (!window.isSecureContext) {
    setLocationAlertStatus("Location alerts require a secure HTTPS connection.");
    return;
  }
  if (!("Notification" in window)) {
    setLocationAlertStatus("This browser does not support notifications.");
    return;
  }
  if (!navigator.geolocation) {
    setLocationAlertStatus("This browser does not support location access.");
    return;
  }

  let button = document.getElementById("location-alert-button");
  button.disabled = true;
  let permission;
  try {
    permission =
      Notification.permission === "default"
        ? await Notification.requestPermission()
        : Notification.permission;
  } catch (error) {
    setLocationAlertStatus(
      "Could not request notification permission: " + error.message,
    );
    button.disabled = false;
    return;
  }

  if (permission !== "granted") {
    setLocationAlertStatus(
      "Notification permission is required for nearby song alerts.",
    );
    button.disabled = false;
    return;
  }

  setLocationAlertStatus(
    "Location alerts are on. You'll be notified near a song location.",
  );
  try {
    locationWatchId = navigator.geolocation.watchPosition(
      checkNearbySongs,
      handleLocationError,
      { enableHighAccuracy: true, maximumAge: 10000, timeout: 20000 },
    );
    button.textContent = "Stop location alerts";
  } catch (error) {
    setLocationAlertStatus("Could not start location tracking: " + error.message);
  } finally {
    button.disabled = false;
  }
}

function clearMarkers() {
  songMarkerLayer.clearLayers();
}

function showSongs() {
  clearMarkers();
  document.getElementById("page-title").textContent = "Sound Grounds";
  if (deleteMode) {
    document.getElementById("info-box").innerHTML =
      "<h2>Delete a song</h2><p>Click the song marker you want to remove, or press Escape to cancel.</p>";
  } else {
    let selectedSong = songs.find(function (song) {
      return song.id === selectedSongId;
    });
    if (selectedSong) {
      showSong(selectedSong);
    } else {
      selectedSongId = null;
      document.getElementById("info-box").innerHTML =
        "<h2>Explore the map</h2><p>Zoom and pan to explore songs. Click a marker to learn more.</p>";
    }
  }

  for (let song of songs) {
    let marker = L.marker([song.lat, song.lng], {
      icon: noteIcon,
    });
    let tooltip = document.createElement("span");
    tooltip.textContent = song.artist
      ? song.title + " - " + song.artist
      : song.title;
    marker.bindTooltip(tooltip);
    marker.on("click", async function () {
      if (deleteMode) {
        deleteMode = false;
        if (confirm("Remove " + song.title + "?")) {
          await removeSong(song);
        } else {
          showSongs();
        }
      } else {
        showSong(song);
      }
    });
    songMarkerLayer.addLayer(marker);
  }
}

async function removeSong(song) {
  try {
    await deleteDoc(doc(database, "songs", song.id));
    alertedSongs.delete(song.id);
    setDatabaseStatus("Deleted " + song.title + ".", false);
  } catch (error) {
    showSongs();
    setDatabaseStatus("Could not delete song: " + error.message, true);
  }
}

function setMapMovementEnabled(enabled) {
  if (!enabled) {
    map.stop();
  }

  let movementHandlers = [
    map.dragging,
    map.touchZoom,
    map.doubleClickZoom,
    map.scrollWheelZoom,
    map.boxZoom,
    map.keyboard,
  ];
  for (let handler of movementHandlers) {
    if (handler) {
      if (enabled) {
        handler.enable();
      } else {
        handler.disable();
      }
    }
  }

  map.getContainer().classList.toggle("map-movement-disabled", !enabled);
}

function showSong(song) {
  selectedSongId = song.id;
  let infoBox = document.getElementById("info-box");
  let title = document.createElement("h2");
  let text = document.createElement("p");
  let link = document.createElement("a");

  title.textContent = song.title;
  text.textContent = song.text;
  link.href = youtubeLink(song.title + " " + (song.artist || ""));
  link.target = "_blank";
  link.rel = "noopener";
  link.textContent = "Open in YouTube Music";

  infoBox.innerHTML = "";
  infoBox.appendChild(title);
  if (song.artist) {
    let artist = document.createElement("p");
    artist.textContent = "Artist: " + song.artist;
    infoBox.appendChild(artist);
  }
  infoBox.appendChild(text);
  infoBox.appendChild(link);
}

function addSong() {
  deleteMode = false;
  selectedSongId = null;
  setMapMovementEnabled(false);
  showSongs();
  document.getElementById("song-form-error").hidden = true;
  document.getElementById("song-form-panel").hidden = false;
  document.getElementById("song-artist").focus();
}

function closeSongForm() {
  document.getElementById("song-form").reset();
  document.getElementById("song-form-error").hidden = true;
  document.getElementById("song-form-panel").hidden = true;
  setMapMovementEnabled(true);
  document.getElementById("add-song-button").focus();
}

async function saveSong(event) {
  event.preventDefault();

  let artist = document.getElementById("song-artist").value.trim();
  let title = document.getElementById("song-title").value.trim();
  let information = document
    .getElementById("song-information")
    .value.trim();
  if (!artist || !title || !information) {
    document.getElementById("song-form-error").hidden = false;
    if (!artist) {
      document.getElementById("song-artist").focus();
    } else if (!title) {
      document.getElementById("song-title").focus();
    } else {
      document.getElementById("song-information").focus();
    }
    return;
  }

  let center = map.getCenter();
  let zoom = map.getZoom();
  let submitButton = document.querySelector("#song-form button[type='submit']");
  let formError = document.getElementById("song-form-error");
  submitButton.disabled = true;
  formError.hidden = true;
  try {
    await addDoc(collection(database, "songs"), {
      artist: artist,
      title: title,
      text: information,
      lat: center.lat,
      lng: center.lng,
    });
    closeSongForm();
    showSongs();
    map.setView(center, zoom);
    setDatabaseStatus("Song saved to Firestore.", false);
  } catch (error) {
    formError.textContent = "Could not save song: " + error.message;
    formError.hidden = false;
  } finally {
    submitButton.disabled = false;
  }
}

function deleteSong() {
  if (!document.getElementById("song-form-panel").hidden) {
    closeSongForm();
  }
  deleteMode = true;
  showSongs();
}

async function signIn(event) {
  event.preventDefault();
  let button = document.getElementById("login-button");
  button.disabled = true;
  setAuthStatus("Signing in...", false);
  try {
    await signInWithEmailAndPassword(
      auth,
      document.getElementById("login-email").value.trim(),
      document.getElementById("login-password").value,
    );
    document.getElementById("login-password").value = "";
  } catch (error) {
    setAuthStatus("Sign-in failed: " + error.message, true);
  } finally {
    button.disabled = false;
  }
}

async function requestPasswordReset() {
  let emailInput = document.getElementById("login-email");
  let email = emailInput.value.trim();
  if (!email) {
    setAuthStatus("Enter your email address first.", true);
    emailInput.focus();
    return;
  }

  let button = document.getElementById("forgot-password-button");
  button.disabled = true;
  try {
    await sendPasswordResetEmail(auth, email);
    setAuthStatus("Password-reset email sent, if the account exists.", false);
  } catch (error) {
    setAuthStatus("Could not request a password reset: " + error.message, true);
  } finally {
    button.disabled = false;
  }
}

async function signOutUser() {
  let button = document.getElementById("logout-button");
  button.disabled = true;
  try {
    await signOut(auth);
  } catch (error) {
    setDatabaseStatus("Could not sign out: " + error.message, true);
  } finally {
    button.disabled = false;
  }
}

document.getElementById("login-form").addEventListener("submit", signIn);
document
  .getElementById("forgot-password-button")
  .addEventListener("click", requestPasswordReset);
document
  .getElementById("logout-button")
  .addEventListener("click", signOutUser);
document.getElementById("add-song-button").addEventListener("click", addSong);
document.getElementById("delete-song-button").addEventListener("click", deleteSong);
document
  .getElementById("seed-songs-button")
  .addEventListener("click", seedStarterSongs);
document
  .getElementById("location-alert-button")
  .addEventListener("click", toggleLocationAlerts);
document
  .getElementById("song-form")
  .addEventListener("submit", saveSong);
document
  .getElementById("cancel-song-button")
  .addEventListener("click", closeSongForm);

document.addEventListener("keydown", function (event) {
  if (event.key === "Escape") {
    if (!document.getElementById("song-form-panel").hidden) {
      closeSongForm();
      return;
    }
    deleteMode = false;
    showSongs();
  }
});

showSongs();
initializeFirebase();
