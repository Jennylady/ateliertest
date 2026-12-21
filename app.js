import { createWorld } from "./scene.js";
import { projects } from "./data.js";
const $ = (q) => document.querySelector(q);
const repo = (slug) => "https://github.com/" + slug;
const rooms = {
  projets: {
    title: "Projets",
    entries: projects.map(([title, stack, desc, source, demo]) => ({
      title,
      desc,
      stack,
      links: [
        ...(demo ? [["Démo", demo]] : []),
        ...(source ? [["Code source", repo(source)]] : []),
      ],
    })),
  },
  competitions: {
    title: "Compétitions",
    entries: [
      { title: "Meta Hacker Cup", desc: "Round 2 · Individuel · 2025" },
      { title: "Cyberfest", desc: "3ᵉ place · Individuel · 2026" },
      { title: "Cybercup", desc: "2ᵉ place · En équipe · 2026" },
      {
        title: "Hackathon interne de l’ENI",
        desc: "2ᵉ place · Équipe IKOM · 2026",
      },
    ],
  },
  recherche: {
    title: "Recherche",
    entries: [
      {
        title: "Calcul matriciel",
        desc: "Un module Python pour explorer les opérations sur les matrices.",
        links: [["Parcourir le module", repo("Rafita261/matrix-operations")]],
      },
      {
        title: "Algorithmique",
        desc: "Mes implémentations et explorations en algorithmique.",
        links: [["Voir les algorithmes", repo("chr1sk3ly/Algorithmique")]],
      },
    ],
  },
  contact: {
    title: "Contact",
    entries: [
      {
        title: "Écrire à Fitahiana",
        desc: "Pour un projet, un stage ou une collaboration.",
        links: [
          ["contact@chriskely.me", "mailto:contact@chriskely.me"],
          ["GitHub", repo("Rafita261")],
        ],
      },
    ],
  },
};
let mode = "",
  index = 0,
  world;
function navigate(key, i = 0, replace = false) {
  const path = key ? "#" + key + (i ? "/" + i : "") : "#";
  if (replace) history.replaceState(null, "", path);
  else if (location.hash !== path) history.pushState(null, "", path);
  route();
}
function select(i) {
  if (mode)
    navigate(
      mode,
      (i + rooms[mode].entries.length) % rooms[mode].entries.length,
      true,
    );
}
function route() {
  let [key, offset] = location.hash.slice(1).split("/");
  const prev = mode;
  mode = Object.hasOwn(rooms, key) ? key : "";
  const selected = rooms[mode];
  index =
    selected && /^\d+$/.test(offset) && Number(offset) < selected.entries.length
      ? Number(offset)
      : 0;
  world?.room(mode, index);
  $("#room").hidden = !mode;
  $("#markers").hidden = $("#home").hidden = !!mode;
  document.body.classList.toggle("in-room", !!mode);
  if (!mode) {
    if (prev)
      document
        .querySelector('[data-floor="' + prev + '"]')
        ?.focus({ preventScroll: true });
    return;
  }
  const item = selected.entries[index];
  $("#title").textContent = item.title;
  $("#description").textContent = item.desc;
  $("#kicker").textContent =
    selected.title + (item.stack ? "  /  " + item.stack : "");
  $("#steps").hidden = selected.entries.length === 1;
  $("#count").textContent = index + 1 + " / " + selected.entries.length;
  $("#links").replaceChildren(
    ...(item.links || []).map(([label, url]) => {
      const a = document.createElement("a");
      a.textContent = label;
      a.href = url;
      if (url.startsWith("https:")) {
        a.target = "_blank";
        a.rel = "noopener noreferrer";
      }
      return a;
    }),
  );
  if (mode !== prev) $("#back").focus({ preventScroll: true });
}
document
  .querySelectorAll("[data-floor]")
  .forEach((b) => (b.onclick = () => navigate(b.dataset.floor)));
$("#contact").onclick = () => navigate("contact");
$("#back").onclick = () => navigate("");
$("#prev").onclick = () => select(index - 1);
$("#next").onclick = () => select(index + 1);
$("#cut").oninput = (e) => world?.spread(Number(e.target.value) / 100);
addEventListener("keydown", (e) => {
  if (e.target.tagName === "INPUT") return;
  if (e.key === "Escape" && mode) navigate("");
  if (["ArrowRight", "ArrowLeft"].includes(e.key)) {
    e.preventDefault();
    let d = e.key === "ArrowRight" ? 1 : -1;
    if (mode) select(index + d);
    else world?.orbit(d * 0.18);
  }
});
addEventListener("popstate", route);
addEventListener("hashchange", route);
try {
  world = createWorld($("#world"), { room: navigate, select });
} catch (error) {
  console.error(error);
  const box = $("#error");
  box.hidden = false;
  box.textContent =
    "WebGL est indisponible. Explorer directement les espaces : ";
  for (const key of Object.keys(rooms)) {
    const b = document.createElement("button");
    b.textContent = rooms[key].title;
    b.onclick = () => navigate(key);
    box.append(b);
  }
}
route();
