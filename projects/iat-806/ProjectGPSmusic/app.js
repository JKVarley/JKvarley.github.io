let map = L.map("map").setView([45.25, -63.4], 7);
let markers = [];
let currentRegion = null;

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
      { title: "Barrett's Privateers - Stan Rogers", text: "A maritime work song.", lat: 43.837, lng: -66.117 },
      { title: "The Parting Glass - The Wailin' Jennys", text: "A quiet coastal song.", lat: 43.865, lng: -66.02 },
      { title: "Farewell to Nova Scotia", text: "A traditional farewell.", lat: 43.79, lng: -66.18 },
    ],
  },
  {
    name: "South Shore",
    lat: 44.376,
    lng: -64.307,
    text: "The coast around Lunenburg.",
    songs: [
      { title: "Rise Again - The Rankin Family", text: "A Nova Scotia folk song.", lat: 44.376, lng: -64.307 },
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
      { title: "Working Man - Rita MacNeil", text: "A song remembered across the region.", lat: 44.648, lng: -63.575 },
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
      { title: "Song for the Mira - Allister MacGillivray", text: "A song from Nova Scotia's east.", lat: 45.092, lng: -64.364 },
      { title: "Scare the Birds - David Myles", text: "A roots song.", lat: 45.15, lng: -64.29 },
      { title: "Home - Joel Plaskett", text: "An Atlantic songwriter's song.", lat: 45.02, lng: -64.45 },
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
      { title: "Cape Breton Fiddler - Natalie MacMaster", text: "Traditional Cape Breton fiddle music.", lat: 45.68, lng: -62.08 },
      { title: "Mull River Shuffle - Ashley MacIsaac", text: "Fast Cape Breton fiddle music.", lat: 45.55, lng: -61.88 },
    ],
  },
  {
    name: "Cape Breton",
    lat: 46.140,
    lng: -60.195,
    text: "Cape Breton Island.",
    songs: [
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
  clearMarkers();
  document.getElementById("back-button").hidden = true;
  document.getElementById("page-title").textContent =
    "Nova Scotia Sound Map";
  document.getElementById("info-box").innerHTML =
    "<h2>Explore the map</h2><p>Choose a musical note to open a region.</p>";
  map.setView([45.25, -63.4], 7);

  for (let region of regions) {
    let marker = L.marker([region.lat, region.lng], {
      icon: noteIcon,
    });
    marker.bindTooltip(region.name);
    marker.on("click", function () {
      showRegion(region);
    });
    marker.addTo(map);
    markers.push(marker);
  }
}

function showRegion(region) {
  currentRegion = region;
  clearMarkers();
  document.getElementById("back-button").hidden = false;
  document.getElementById("page-title").textContent =
    region.name + " Sound Map";
  document.getElementById("info-box").innerHTML =
    "<h2>" + region.name + "</h2><p>" + region.text + "</p>" +
    "<p>Choose a note on the map.</p>";
  map.setView([region.lat, region.lng], 10);

  for (let song of region.songs) {
    let marker = L.marker([song.lat, song.lng], {
      icon: noteIcon,
    });
    marker.bindTooltip(song.title);
    marker.on("click", function () {
      showSong(song);
    });
    marker.addTo(map);
    markers.push(marker);
  }
}

function showSong(song) {
  document.getElementById("info-box").innerHTML =
    "<h2>" + song.title + "</h2>" +
    "<p>" + song.text + "</p>" +
    '<a href="' + youtubeLink(song.title) +
    '" target="_blank" rel="noopener">Open in YouTube Music</a>';
}

document.getElementById("back-button").addEventListener("click", function () {
  showOverview();
});

document.addEventListener("keydown", function (event) {
  if (event.key === "Escape" && currentRegion) {
    showOverview();
  }
});

showOverview();
