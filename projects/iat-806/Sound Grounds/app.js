let map = L.map("map").setView([45.25, -63.4], 7);
let markers = [];
let currentRegion = null;
let deleteMode = false;

L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
  maxZoom: 19,
  attribution:
    '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
}).addTo(map);

function youtubeLink(title) {
  return (
    "https://music.youtube.com/search?q=" +
    encodeURIComponent(title)
  );
}

let regions = [
  {
    name: "Yarmouth",
    lat: 43.837,
    lng: -66.117,
    text: "The southwest coast.",
    songs: [
      { title: "The Parting Glass - The Wailin' Jennys", text: "A quiet coastal song.", lat: 43.865, lng: -66.02 },
      { title: "Farewell to Nova Scotia", text: "A traditional farewell song that references the common practice of younger generations leaving the province.", lat: 43.79, lng: -66.18 },
    ],
  },
  {
    name: "South Shore",
    lat: 44.376,
    lng: -64.307,
    text: "The coast around Lunenburg.",
    songs: [
      { title: "The Mermaid - Great Big Sea", text: "A sea song.", lat: 44.29, lng: -64.36 },
      { title: "Sonny's Dream - Ron Hynes", text: "A traditional-style ballad.", lat: 44.43, lng: -64.2 },
    ],
  },
  {
    name: "Halifax",
    lat: 44.648,
    lng: -63.575,
    text: "The Halifax harbour region.",
    songs: [
      { title: "Barrett's Privateers - Stan Rogers", text: "A  privateer sails from Nova Scotia to the Caribbean on a disastrous voyage. The surviving sailor returns years later to Halifax; the city's harbour is named directly in the song.", lat: 44.6488, lng: -63.5752 },
      { title: "Working Man - Rita MacNeil", text: "A song describing the life of a working-class individuals in the Glace Bay coal pitts.", lat: 44.648, lng: -63.575 },
      { title: "Ordinary Day - Great Big Sea", text: "An upbeat Atlantic song.", lat: 44.67, lng: -63.54 },
      { title: "Coastline - Old Man Luedecke", text: "A modern folk song.", lat: 44.62, lng: -63.63 },
    ],
  },
  {
    name: "Annapolis Valley",
    lat: 45.092,
    lng: -64.364,
    text: "Fields and towns in the Annapolis Valley.",
    songs: [
      { title: "Scare the Birds - David Myles", text: "A roots song about chasing birds on the beaches of the maritimes.", lat: 45.15, lng: -64.29 },
      { title: "Home - Joel Plaskett", text: "An Atlantic songwriter's song about growing up in a small town.", lat: 45.02, lng: -64.45 },
    ],
  },
  {
    name: "Antigonish",
    lat: 45.622,
    lng: -61.992,
    text: "The Pictou and Antigonish area.",
    songs:
    [
      { title: "Four Strong Winds - Ian Tyson", text: "A Canadian folk classic.", lat: 45.622, lng: -61.992 },
    ],
  },
  {
    name: "Cape Breton",
    lat: 46.05,
    lng: -60.8,
    text: "Cape Breton Island.",
    songs: [
      { title: "Rise Again - The Rankin Family", text: "Written by Leon Dubinsky for a Cape Breton stage musical, this song speaks to the island's economic hardship, migration, and the strength of home, family, and music.", lat: 46.1382, lng: -60.1942 },
      { title: "Song for the Mira - Allister MacGillivray", text: "This song celebrates the Mira River landscape on Cape Breton Island. The river has been a common vacation and recreation area for generations", lat: 45.9746, lng: -60.2272 },
      { title: "Mull River Shuffle - The Rankin Family", text: "A Cape Breton fiddle tune named for Mull River, near Mabou in Inverness County. The marker is placed at the river.", lat: 45.9994, lng: -61.3718 },
      { title: "Cape Breton Fiddler - Natalie MacMaster", text: "The tune celebrates Cape Breton's fiddle tradition. Natalie MacMaster is a Cape Breton fiddler", lat: 46.140, lng: -60.195 },
      { title: "Sleeping Maggie - Ashley MacIsaac", text: "A Cape Breton fiddle tune.", lat: 46.140, lng: -60.195 },
      { title: "Brave Wolfe - Mary Jane Lamond", text: "A Gaelic song.", lat: 46.25, lng: -60.3 },
      { title: "The Gael - Dougie MacLean", text: "An instrumental Scottish song.", lat: 46.02, lng: -60.1 },
    ],
  },
];

let noteIcon = L.divIcon({
  className: "note-icon",
  html: '<div class="note-marker">♫</div>',
  iconSize: [42, 42],
  iconAnchor: [21, 21],
});

function clearMarkers() {
  for (let marker of markers) {
    map.removeLayer(marker);
  }
  markers = [];
}

function showOverview() {
  currentRegion = null;
  deleteMode = false;
  clearMarkers();
  document.getElementById("add-song-button").hidden = true;
  document.getElementById("delete-song-button").hidden = true;
  document.getElementById("back-button").hidden = true;
  document.getElementById("page-title").textContent =
    "Sound Grounds";
  document.getElementById("info-box").innerHTML =
    "<h2>Click a region to see songs referencing local places or events</h2><p>Click on a region to explore its music.</p>";
  map.setView([45.25, -63.4], 7);

  for (let region of regions) {
    let regionIcon = L.divIcon({
      className: "region-label-icon",
      html: '<div class="region-label">' + region.name + "</div>",
      iconSize: [140, 24],
      iconAnchor: [70, 12],
    });
    let marker = L.marker([region.lat, region.lng], {
      icon: regionIcon,
    });
    marker.on("click", function () {
      showRegion(region);
    });
    marker.addTo(map);
    markers.push(marker);
  }
}

function showRegion(region) {
  currentRegion = region;
  deleteMode = false;
  clearMarkers();
  document.getElementById("add-song-button").hidden = false;
  document.getElementById("delete-song-button").hidden = false;
  document.getElementById("back-button").hidden = false;
  document.getElementById("page-title").textContent =
    region.name + " Sound Map";
  document.getElementById("info-box").innerHTML =
    "<h2>" + region.name + "</h2><p>" + region.text + "</p>" +
    "<p>Choose a note on the map to learn more about the song and its connection to the location.</p>";
  let zoom = region.name === "Cape Breton" ? 9 : 10;
  map.setView([region.lat, region.lng], zoom);

  for (let song of region.songs) {
    let marker = L.marker([song.lat, song.lng], {
      icon: noteIcon,
    });
    let tooltip = document.createElement("span");
    tooltip.textContent = song.artist
      ? song.title + " - " + song.artist
      : song.title;
    marker.bindTooltip(tooltip);
    marker.on("click", function () {
      if (deleteMode) {
        if (confirm("Remove " + song.title + "?")) {
          region.songs.splice(region.songs.indexOf(song), 1);
        }
        showRegion(region);
      } else {
        showSong(song);
      }
    });
    marker.addTo(map);
    markers.push(marker);
  }
}

function showSong(song) {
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
  if (!currentRegion) {
    return;
  }

  deleteMode = false;
  document.getElementById("song-form-error").hidden = true;
  document.getElementById("song-form-panel").hidden = false;
  document.getElementById("song-artist").focus();
}

function closeSongForm() {
  document.getElementById("song-form").reset();
  document.getElementById("song-form-error").hidden = true;
  document.getElementById("song-form-panel").hidden = true;
  document.getElementById("add-song-button").focus();
}

function saveSong(event) {
  event.preventDefault();
  if (!currentRegion) {
    return;
  }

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
  currentRegion.songs.push({
    artist: artist,
    title: title,
    text: information,
    lat: center.lat,
    lng: center.lng,
  });
  closeSongForm();
  showRegion(currentRegion);
  map.setView(center, zoom);
}

function deleteSong() {
  songToAdd = null;
  deleteMode = true;
  document.getElementById("info-box").textContent =
    "Click the song marker you want to remove.";
}

document.getElementById("add-song-button").addEventListener("click", addSong);
document.getElementById("delete-song-button").addEventListener("click", deleteSong);
document
  .getElementById("song-form")
  .addEventListener("submit", saveSong);
document
  .getElementById("cancel-song-button")
  .addEventListener("click", closeSongForm);

document.getElementById("back-button").addEventListener("click", function () {
  if (!document.getElementById("song-form-panel").hidden) {
    closeSongForm();
  }
  showOverview();
});

document.addEventListener("keydown", function (event) {
  if (event.key === "Escape" && currentRegion) {
    if (!document.getElementById("song-form-panel").hidden) {
      closeSongForm();
      return;
    }
    showOverview();
  }
});

showOverview();
