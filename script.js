const STORAGE_KEY = "rio-dos-4-votos";
let lang = localStorage.getItem("rio-lang") || "pt";
let currentVotes = loadVotes();

function t(key) {
  return textos[lang][key];
}

function loadVotes() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
  } catch {
    return {};
  }
}

function saveVotes() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(currentVotes));
}

function renderPhoto(element, src, alt) {
  element.setAttribute("role", "img");
  element.setAttribute("aria-label", alt);
  const img = new Image();
  img.onload = () => {
    element.style.setProperty("--photo", `url("${src}")`);
    element.classList.add("loaded");
  };
  img.onerror = () => element.classList.remove("loaded");
  img.alt = alt;
  img.src = src;
}

function renderTeam() {
  const grid = document.getElementById("team-grid");
  grid.innerHTML = t("team").map((person, index) => `
    <article class="team-card">
      <div class="team-card-photo" data-photo="${person.image}" data-alt="${person.name}">
        <span class="fallback-avatar" aria-hidden="true">${person.name.charAt(0)}</span>
      </div>
      <div class="team-card-copy">
        <h3>${person.name}</h3>
        <p class="nickname">${person.nickname}</p>
        <p>${person.power}</p>
      </div>
    </article>
  `).join("");

  grid.querySelectorAll(".team-card-photo").forEach((element) => {
    renderPhoto(element, element.dataset.photo, element.dataset.alt);
  });
}

function renderTrips() {
  const grid = document.getElementById("trip-grid");
  grid.innerHTML = t("trips").map((trip) => `
    <article class="trip-card">
      <div class="trip-photo" data-photo="${trip.image}" data-alt="${t("tripAltPrefix")} ${trip.name}">
        <svg width="145" height="145" viewBox="0 0 145 145" aria-hidden="true">
          <circle cx="72" cy="72" r="68" fill="#ffd447" stroke="#18222f" stroke-width="5"/>
          <path d="M25 112L61 48l18 30 11-18 31 52z" fill="#56c596" stroke="#18222f" stroke-width="5" stroke-linejoin="round"/>
          <circle cx="108" cy="35" r="15" fill="#ff8a38" stroke="#18222f" stroke-width="4"/>
        </svg>
      </div>
      <div class="trip-copy">
        <h3>${trip.name}</h3>
        <p>${trip.description}</p>
        <span class="price">${trip.price}</span>
        <span class="euro">${trip.euro}</span>
      </div>
    </article>
  `).join("");

  grid.querySelectorAll(".trip-photo").forEach((element) => {
    renderPhoto(element, element.dataset.photo, element.dataset.alt);
  });
}

function renderVotes() {
  const voter = document.getElementById("voter");
  voter.innerHTML = t("team").map((person) => `<option value="${person.name}">${person.name}</option>`).join("");
  const savedVoter = localStorage.getItem("rio-voter");
  if (savedVoter && t("team").some((person) => person.name === savedVoter)) voter.value = savedVoter;

  const options = document.getElementById("vote-options");
  options.innerHTML = t("trips").map((trip) => `
    <label class="vote-option">
      <input type="checkbox" value="${trip.id}" data-trip-name="${trip.name}" />
      <span>${trip.name}</span>
    </label>
  `).join("");

  voter.addEventListener("change", () => {
    localStorage.setItem("rio-voter", voter.value);
    updateCheckboxes();
  });
  options.addEventListener("change", saveCurrentVoter);
  updateCheckboxes();
  renderRanking();
}

function updateCheckboxes() {
  const voter = document.getElementById("voter").value;
  document.querySelectorAll("#vote-options input").forEach((checkbox) => {
    checkbox.checked = !!(currentVotes[voter] || []).includes(checkbox.value);
  });
}

function saveCurrentVoter() {
  const voter = document.getElementById("voter").value;
  currentVotes[voter] = [...document.querySelectorAll("#vote-options input:checked")].map((input) => input.value);
  saveVotes();
  renderRanking();
}

function renderRanking() {
  const counts = {};
  Object.values(currentVotes).forEach((ids) => ids.forEach((id) => counts[id] = (counts[id] || 0) + 1));
  const ranked = t("trips").map((trip) => ({ trip, count: counts[trip.id] || 0 }))
    .sort((a, b) => b.count - a.count);
  document.getElementById("ranking-list").innerHTML = ranked.map(({ trip, count }) =>
    `<li>${trip.name} <span>— ${count}</span></li>`
  ).join("");
}

function renderDictionary() {
  document.getElementById("dictionary-list").innerHTML = t("dictionary").map((item) => `
    <article class="dictionary-card">
      <strong>${item.pt}</strong><span class="arrow">↔</span><strong>${item.es}</strong>
      <p>${item.note}</p>
    </article>
  `).join("");
}

function applyLanguage() {
  document.documentElement.lang = lang === "pt" ? "pt-BR" : "es-CO";
  document.querySelectorAll("[data-i18n]").forEach((element) => {
    element.textContent = t(element.dataset.i18n);
  });
  const langButton = document.getElementById("lang-button");
  langButton.textContent = t("langButton");
  langButton.setAttribute("aria-label", t("langAria"));
  renderTeam();
  renderTrips();
  renderDictionary();
  renderVotes();
  const hero = document.querySelector(".hero-image");
  renderPhoto(hero, "imagens/capa.jpg", t("heroAlt"));
}

function updateCountdown() {
  const target = new Date("2027-02-19T00:00:00-03:00").getTime();
  const diff = Math.max(0, target - Date.now());
  document.getElementById("days").textContent = Math.floor(diff / 86400000);
  document.getElementById("hours").textContent = Math.floor(diff / 3600000) % 24;
  document.getElementById("minutes").textContent = Math.floor(diff / 60000) % 60;
  document.getElementById("seconds").textContent = Math.floor(diff / 1000) % 60;
}

function copyVote() {
  const voter = document.getElementById("voter").value;
  const ids = currentVotes[voter] || [];
  const names = t("trips").filter((trip) => ids.includes(trip.id)).map((trip) => trip.name);
  const message = `${voter}: ${names.join(", ") || t("noVotes")}`;
  const button = document.getElementById("copy-vote");
  if (navigator.clipboard && window.isSecureContext) {
    navigator.clipboard.writeText(message).then(() => {
      button.textContent = t("copyReady");
    }).catch(() => fallbackCopy(message, button));
  } else {
    fallbackCopy(message, button);
  }
}

function fallbackCopy(message, button) {
  const textarea = document.createElement("textarea");
  textarea.value = message;
  textarea.style.position = "fixed";
  textarea.style.opacity = "0";
  document.body.appendChild(textarea);
  textarea.select();
  const copied = document.execCommand("copy");
  textarea.remove();
  if (copied) button.textContent = t("copyReady");
  else alert(t("copyFallback"));
}

function launchConfetti() {
  const canvas = document.getElementById("confetti");
  const ctx = canvas.getContext("2d");
  canvas.width = innerWidth;
  canvas.height = innerHeight;
  const colors = ["#ff5a7e", "#ffd447", "#40b8d5", "#56c596", "#ff8a38"];
  const pieces = Array.from({ length: 110 }, () => ({
    x: innerWidth / 2,
    y: innerHeight / 2,
    vx: (Math.random() - .5) * 12,
    vy: (Math.random() - .8) * 14,
    color: colors[Math.floor(Math.random() * colors.length)],
    size: 6 + Math.random() * 8,
    angle: Math.random() * 6
  }));
  let frame = 0;
  function animate() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    pieces.forEach((piece) => {
      piece.vy += .18;
      piece.x += piece.vx;
      piece.y += piece.vy;
      piece.angle += .12;
      ctx.save();
      ctx.translate(piece.x, piece.y);
      ctx.rotate(piece.angle);
      ctx.fillStyle = piece.color;
      ctx.fillRect(-piece.size / 2, -piece.size / 2, piece.size, piece.size * .55);
      ctx.restore();
    });
    if (++frame < 150) requestAnimationFrame(animate);
    else ctx.clearRect(0, 0, canvas.width, canvas.height);
  }
  animate();
}

document.getElementById("lang-button").addEventListener("click", () => {
  lang = lang === "pt" ? "es" : "pt";
  localStorage.setItem("rio-lang", lang);
  applyLanguage();
});
document.getElementById("copy-vote").addEventListener("click", copyVote);
document.getElementById("danger-button").addEventListener("click", launchConfetti);

applyLanguage();
updateCountdown();
setInterval(updateCountdown, 1000);
