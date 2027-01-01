// Firebase'e ulaşılamasa bile site varsayılan içerikle açılsın diye db.js sonradan yüklenir.
let DB = null;
const imageUrl = async ref => !ref ? "" : !ref.startsWith("fs:") ? ref : DB ? DB.imageUrl(ref) : "";

const $ = id => document.getElementById(id);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const tel = p => "tel:+90" + String(p || "").replace(/\D/g, "").replace(/^0/, "").replace(/^90/, "");
const wa = (n, m) => "https://wa.me/" + String(n || "").replace(/\D/g, "") + (m ? "?text=" + encodeURIComponent(m) : "");
const money = p => {
  const n = Number(String(p).replace(",", "."));
  return isNaN(n) || p === "" ? esc(p) : n.toLocaleString("tr-TR", { maximumFractionDigits: 2 }) + " ₺";
};

let SITE = window.DEFAULT_SITE, PRODUCTS = window.DEFAULT_PRODUCTS, CAT = null;

async function setImg(el, ref, alt) {
  if (!el) return;
  if (alt) el.alt = alt;
  const url = await imageUrl(ref);
  if (url) el.src = url;
}

const note = p => String(p.note || p.desc || "").split(/\.\s/)[0].replace(/\.$/, "");
function renderBoard() {
  const rows = PRODUCTS.filter(p => p.board);
  $("boardRows").innerHTML = rows.map((p, i) => `
    <li class="${p.stock ? "" : "out"}">
      <img class="th" data-b="${i}" alt="" width="60" height="60">
      <span class="nm">${esc(p.name)}<span class="nt">${p.stock ? esc(note(p)) : `<small class="tag">Şu an tükendi</small>`}</span></span>
      ${p.price !== "" && p.price != null
        ? `<span class="pr">${money(p.price)}${p.unit ? `<small>/ ${esc(p.unit)}</small>` : ""}</span>`
        : `<a class="ask" href="${tel(SITE.contact.phone)}">Fiyat için arayın</a>`}
    </li>`).join("") || `<li><span></span><span class="nm">Ürün listesi panelden eklenir.</span></li>`;
  $("boardRows").querySelectorAll("img[data-b]").forEach(img => {
    const ref = rows[+img.dataset.b].img;
    if (ref) setImg(img, ref); else img.remove();
  });
}

function renderGallery() {
  const g = (SITE.gallery || []).filter(x => x.img);
  $("dukkan").hidden = !SITE.about?.on || !g.length;
  $("aboutTitle").textContent = SITE.about?.title || "";
  $("aboutText").textContent = SITE.about?.text || "";
  $("gallery").innerHTML = g.map((x, i) => `<figure><img data-g="${i}" alt="${esc(x.cap || "Ülker Ticaret Finike")}" loading="lazy">${x.cap ? `<figcaption>${esc(x.cap)}</figcaption>` : ""}</figure>`).join("");
  $("gallery").querySelectorAll("img[data-g]").forEach(img => setImg(img, g[+img.dataset.g].img));
}

function renderProducts() {
  const cats = SITE.categories.filter(c => PRODUCTS.some(p => p.cat === c.id));
  if (!cats.find(c => c.id === CAT)) CAT = cats[0]?.id;
  $("tabs").innerHTML = cats.map(c =>
    `<button class="tab" role="tab" data-c="${esc(c.id)}" aria-selected="${c.id === CAT}">${esc(c.name)}</button>`).join("");
  const c = cats.find(x => x.id === CAT) || { title: "Ürünler", text: "" };
  $("catTitle").textContent = c.title || c.name;
  $("catText").textContent = c.text || "";
  const list = PRODUCTS.filter(p => p.cat === CAT);
  $("plist").innerHTML = list.map((p, i) => `
    <article class="prod">
      <img data-i="${i}" alt="${esc(p.name)} – Finike Ülker Ticaret" loading="lazy" width="675" height="900">
      <h3>${esc(p.name)}</h3>
      <p>${esc(p.desc)}</p>
      <div class="meta">
        <span class="price">${p.price !== "" && p.price != null ? money(p.price) + (p.unit ? ` <small>/ ${esc(p.unit)}</small>` : "") : `<span class="ask">Fiyat için arayın</span>`}</span>
        <span class="stock ${p.stock ? "" : "no"}">${p.stock ? "Stokta" : "Tükendi"}</span>
      </div>
    </article>`).join("") || `<p class="empty">Bu kategoride ürün yok.</p>`;
  $("plist").querySelectorAll("img[data-i]").forEach(img => setImg(img, list[+img.dataset.i].img));
}

function render() {
  const s = SITE, c = s.contact;
  const r = document.documentElement.style;
  r.setProperty("--blue", s.theme.primary); r.setProperty("--navy", s.theme.dark);
  r.setProperty("--gold", s.theme.accent); r.setProperty("--ember", s.theme.ember);
  document.title = s.seo.title;
  document.querySelector('meta[name=description]').content = s.seo.description;

  const b = $("banner");
  b.hidden = !s.banner.on || !s.banner.text;
  b.innerHTML = s.banner.link ? `<a href="${esc(s.banner.link)}">${esc(s.banner.text)}</a>` : esc(s.banner.text);

  $("brand").querySelector("img").alt = s.brand.name;

  const T = tel(c.phone), W = wa(c.whatsapp, c.waMessage);
  ["topCall", "heroCall", "delCall", "barCall", "cPhone"].forEach(id => $(id).href = T);
  ["heroWa", "delWa", "barWa"].forEach(id => { $(id).href = W; $(id).hidden = !c.whatsapp; });
  $("topCall").textContent = c.phone; $("cPhone").textContent = c.phone;
  $("cPhone2").hidden = !c.phone2;
  if (c.phone2) { $("cPhone2").href = tel(c.phone2); $("cPhone2").textContent = c.phone2; }

  $("heroTitle").textContent = s.hero.title;
  $("heroText").textContent = s.hero.text;
  $("heroCall").textContent = s.hero.callText;
  $("heroWa").textContent = s.hero.waText;
  $("boardTitle").textContent = s.hero.boardTitle;
  $("boardNote").textContent = s.hero.boardNote;
  $("boardDate").textContent = new Date().toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric" });
  const ICONS = [
    '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    '<path d="M3 7h11v9H3zM14 10h4l3 3v3h-7"/><circle cx="7" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/>',
    '<path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>'
  ];
  $("facts").innerHTML = (s.hero.facts || []).filter(Boolean).map((f, i) =>
    `<li><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[i % 3]}</svg>${esc(f)}</li>`).join("");

  renderBoard();
  renderProducts();
  renderGallery();

  $("teslimat").hidden = !s.delivery.on;
  $("delTitle").textContent = s.delivery.title;
  $("delText").textContent = s.delivery.text;
  setImg($("delImg"), s.delivery.img);

  $("faqList").innerHTML = s.faq.map(f => `<details><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join("");

  $("cAddr").textContent = c.address;
  $("cHours").textContent = c.hours;
  $("cMap").src = "https://www.google.com/maps?q=" + encodeURIComponent(c.mapQuery || c.address) + "&output=embed";
  $("cLinks").innerHTML = [
    ["https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(c.mapQuery || c.address), "Yol tarifi al"],
    [c.reviewUrl, "Google'da yorum yazın"],
    [c.instagram, "Instagram"],
    [c.facebook, "Facebook"]
  ].filter(x => x[0]).map(([h, t]) => `<a href="${esc(h)}">${t}</a>`).join("");
  $("foot").textContent = s.footer;
  $("fAddr").textContent = c.address;

  // FAQ'yu arama motorlarına da bildir
  let ld = document.getElementById("ldfaq");
  if (!ld) { ld = document.createElement("script"); ld.type = "application/ld+json"; ld.id = "ldfaq"; document.head.appendChild(ld); }
  ld.textContent = JSON.stringify({ "@context": "https://schema.org", "@type": "FAQPage",
    mainEntity: s.faq.map(f => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) });
}

$("tabs").addEventListener("click", e => {
  const t = e.target.closest(".tab"); if (!t) return;
  CAT = t.dataset.c; renderProducts();
});

render();
import("./db.js").then(m => { DB = m; if (!m.ready) throw new Error("Firebase ayarı yok"); return Promise.all([m.loadSite(), m.loadProducts()]); }).then(([a, b]) => {
  SITE = a.site; PRODUCTS = b.products.filter(p => !p.hidden); render();
}).catch(err => console.warn("İçerik yüklenemedi, varsayılan gösteriliyor:", err));
