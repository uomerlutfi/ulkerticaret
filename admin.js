import * as DB from "./db.js";
import { ADMIN_EMAILS } from "./config.js";
import { getAuth, GoogleAuthProvider, signInWithPopup, onAuthStateChanged, signOut }
  from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

const $ = id => document.getElementById(id);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const STATIC_IMAGES = ["sibirya-komur.jpg", "briket-komur.jpg", "sobalik-komur.jpg", "sobalik-komur-mavi.jpg", "yakacak-odun.jpg", "soba-borusu.jpg", "eve-teslimat.jpg"];

let SITE, PRODUCTS, savedProductIds = new Set(), dirty = false, page = "products", editing = null;

/* ---------- helpers ---------- */
const get = (o, path) => path.split(".").reduce((a, k) => a?.[k], o);
const set = (o, path, v) => { const ks = path.split("."); const last = ks.pop(); ks.reduce((a, k) => a[k] ??= {}, o)[last] = v; };
function toast(msg, err) { const t = $("toast"); t.textContent = msg; t.className = "toast" + (err ? " err" : ""); t.hidden = false; clearTimeout(t._h); t._h = setTimeout(() => t.hidden = true, 3200); }
function markDirty() { dirty = true; $("status").textContent = "Yayınlanmamış değişiklikler var"; $("status").className = "status dirty"; $("publishBtn").disabled = false; }
function markClean() { dirty = false; $("status").textContent = "Tüm değişiklikler yayında"; $("status").className = "status"; $("publishBtn").disabled = true; }
window.addEventListener("beforeunload", e => { if (dirty) { e.preventDefault(); e.returnValue = ""; } });
const newId = p => p + Math.random().toString(36).slice(2, 8);
async function thumb(img, ref) { img.src = (await DB.imageUrl(ref)) || ""; }

/* ---------- field builders (bind to an object by path) ---------- */
function field(obj, f) {
  const v = get(obj, f.k);
  const wrap = document.createElement("label");
  wrap.className = "f" + (f.wide ? " wide" : "");
  if (f.t === "bool") {
    wrap.className = "switch" + (f.wide ? " f wide" : "");
    wrap.innerHTML = `<input type="checkbox" ${v ? "checked" : ""}> ${esc(f.l)}`;
    wrap.querySelector("input").onchange = e => { set(obj, f.k, e.target.checked); markDirty(); f.on?.(); };
    return wrap;
  }
  if (f.t === "img") { wrap.remove(); return imgField(obj, f); }
  wrap.innerHTML = `<span>${esc(f.l)}</span>`;
  let input;
  if (f.t === "area") { input = document.createElement("textarea"); input.rows = f.rows || 3; }
  else if (f.t === "select") { input = document.createElement("select"); input.innerHTML = f.opts().map(([a, b]) => `<option value="${esc(a)}">${esc(b)}</option>`).join(""); }
  else if (f.t === "color") {
    const box = document.createElement("div"); box.className = "color";
    box.innerHTML = `<input type="color"><input type="text">`;
    const [c, t] = box.querySelectorAll("input"); c.value = t.value = v || "#000000";
    c.oninput = () => { t.value = c.value; set(obj, f.k, c.value); markDirty(); };
    t.oninput = () => { if (/^#[0-9a-f]{6}$/i.test(t.value)) { c.value = t.value; set(obj, f.k, t.value); markDirty(); } };
    wrap.append(box); return wrap;
  } else { input = document.createElement("input"); input.type = f.t || "text"; if (f.t === "number") input.step = "any"; }
  input.value = Array.isArray(v) ? v.join("\n") : (v ?? "");
  input.oninput = () => { set(obj, f.k, f.list ? input.value.split("\n") : input.value); markDirty(); f.on?.(); };
  if (f.ph) input.placeholder = f.ph;
  wrap.append(input);
  if (f.h) wrap.insertAdjacentHTML("beforeend", `<small>${esc(f.h)}</small>`);
  return wrap;
}
function imgField(obj, f) {
  const box = document.createElement("div");
  box.className = "f wide";
  box.innerHTML = `<span>${esc(f.l)}</span><div class="imgf"><img class="thumb" alt=""><div class="acts"><button type="button" class="btn btn-ghost btn-sm" data-a="pick">Görsel seç veya yükle</button><button type="button" class="btn btn-ghost btn-sm" data-a="clear">Kaldır</button></div></div>`;
  const img = box.querySelector("img");
  thumb(img, get(obj, f.k));
  box.querySelector('[data-a=pick]').onclick = () => openPicker(ref => { set(obj, f.k, ref); thumb(img, ref); markDirty(); f.on?.(); });
  box.querySelector('[data-a=clear]').onclick = () => { set(obj, f.k, ""); img.removeAttribute("src"); markDirty(); f.on?.(); };
  return box;
}
function card(title, hint, fields, obj) {
  const c = document.createElement("section");
  c.className = "card";
  c.innerHTML = `<h2>${esc(title)}</h2>${hint ? `<p class="hint">${esc(hint)}</p>` : ""}<div class="fields"></div>`;
  const g = c.querySelector(".fields");
  fields.forEach(f => g.append(field(obj || SITE, f)));
  return c;
}

/* Editable list of objects (SSS, kategoriler). */
function listCard(title, hint, arr, fields, make, label) {
  const c = document.createElement("section");
  c.className = "card";
  c.innerHTML = `<h2>${esc(title)}</h2>${hint ? `<p class="hint">${esc(hint)}</p>` : ""}<div class="rows"></div><p><button class="btn btn-ghost" type="button">Yeni ekle</button></p>`;
  const rows = c.querySelector(".rows");
  const draw = () => {
    rows.innerHTML = "";
    arr.forEach((item, i) => {
      const r = document.createElement("div"); r.className = "row";
      r.innerHTML = `<div class="row-head"><b>${esc(label(item) || "Yeni kayıt")}</b>
        <button class="icon" type="button" title="Yukarı taşı" ${i ? "" : "disabled"}>↑</button>
        <button class="icon" type="button" title="Aşağı taşı" ${i < arr.length - 1 ? "" : "disabled"}>↓</button>
        <button class="btn btn-danger btn-sm" type="button">Sil</button></div><div class="fields"></div>`;
      const [up, down, del] = r.querySelectorAll(".row-head button");
      up.onclick = () => { [arr[i - 1], arr[i]] = [arr[i], arr[i - 1]]; markDirty(); draw(); };
      down.onclick = () => { [arr[i + 1], arr[i]] = [arr[i], arr[i + 1]]; markDirty(); draw(); };
      del.onclick = () => { if (confirm(`"${label(item) || "Bu kayıt"}" silinsin mi?`)) { arr.splice(i, 1); markDirty(); draw(); } };
      const g = r.querySelector(".fields");
      fields.forEach(f => g.append(field(item, { ...f, on: () => r.querySelector("b").textContent = label(item) || "Yeni kayıt" })));
      rows.append(r);
    });
  };
  c.querySelector("p > button").onclick = () => { arr.push(make()); markDirty(); draw(); };
  draw();
  return c;
}

/* ---------- pages ---------- */
const catOpts = () => SITE.categories.map(c => [c.id, c.name]);

const PAGES = {
  products: { title: "Ürünler ve fiyatlar", draw: drawProducts },
  hero: { title: "Ana sayfa üst kısım", draw: p => {
    p.append(card("Başlık ve metin", "Sitenin en üstünde görünen kısım.", [
      { k: "hero.title", l: "Büyük başlık", t: "area", rows: 2, wide: true, h: "Yeni satıra geçmek için Enter'a basın." },
      { k: "hero.text", l: "Başlık altı yazı", t: "area", wide: true },
      { k: "hero.callText", l: "Arama butonu yazısı" },
      { k: "hero.waText", l: "WhatsApp butonu yazısı" },
      { k: "hero.facts", l: "Kısa bilgiler (her satıra bir tane)", t: "area", list: true, wide: true }
    ]));
    p.append(card("Fiyat panosu", "Panoda hangi ürünlerin görüneceğini Ürünler sayfasından \"Fiyat panosunda göster\" ile seçersiniz.", [
      { k: "hero.boardTitle", l: "Pano başlığı" },
      { k: "hero.boardNote", l: "Pano alt notu", t: "area", wide: true }
    ]));
  } },
  banner: { title: "Kampanya bandı", draw: p => p.append(card("Kampanya / duyuru bandı", "Sitenin en üstünde sarı bir şerit olarak görünür.", [
    { k: "banner.on", l: "Bandı göster", t: "bool", wide: true },
    { k: "banner.text", l: "Band yazısı", t: "area", wide: true },
    { k: "banner.link", l: "Tıklanınca gideceği adres (isteğe bağlı)", t: "url", wide: true, ph: "https://" }
  ])) },
  categories: { title: "Kategoriler", draw: p => p.append(listCard("Ürün kategorileri", "Ürünler sitede bu kategorilere göre sekmelerde listelenir. Ürünü olmayan kategori sitede görünmez.",
    SITE.categories, [
      { k: "name", l: "Sekme adı" }, { k: "title", l: "Bölüm başlığı" },
      { k: "text", l: "Bölüm açıklaması", t: "area", wide: true }
    ], () => ({ id: newId("c"), name: "", title: "", text: "" }), x => x.name)) },
  gallery: { title: "Dükkan fotoğrafları", draw: p => {
    p.append(card("Dükkan bölümü", "Ürünlerin altında, dükkandan fotoğrafların göründüğü bölüm. İlk fotoğraf en büyük gösterilir.", [
      { k: "about.on", l: "Bölümü göster", t: "bool", wide: true },
      { k: "about.title", l: "Başlık", wide: true },
      { k: "about.text", l: "Metin", t: "area", wide: true }
    ]));
    p.append(listCard("Fotoğraflar", "En iyi görünüm için 6 fotoğraf önerilir.",
      SITE.gallery, [{ k: "img", l: "Fotoğraf", t: "img" }, { k: "cap", l: "Fotoğraf yazısı", h: "Boş bırakılırsa yazı görünmez." }],
      () => ({ img: "", cap: "" }), x => x.cap || "Fotoğraf"));
  } },
  delivery: { title: "Teslimat bölümü", draw: p => p.append(card("Teslimat", "Yeşil kutulu teslimat bölümü.", [
    { k: "delivery.on", l: "Bölümü göster", t: "bool", wide: true },
    { k: "delivery.title", l: "Başlık", wide: true },
    { k: "delivery.text", l: "Metin", t: "area", wide: true },
    { k: "delivery.img", l: "Fotoğraf", t: "img" }
  ])) },
  faq: { title: "Sık sorulanlar", draw: p => p.append(listCard("Sorular ve cevaplar", "Google bu soruları arama sonuçlarında da gösterebilir.",
    SITE.faq, [{ k: "q", l: "Soru", wide: true }, { k: "a", l: "Cevap", t: "area", wide: true }],
    () => ({ q: "", a: "" }), x => x.q)) },
  contact: { title: "İletişim bilgileri", draw: p => p.append(card("İletişim", "Butonlar, harita ve alt kısım bu bilgileri kullanır.", [
    { k: "contact.phone", l: "Telefon", t: "tel" },
    { k: "contact.phone2", l: "İkinci telefon", t: "tel", h: "İletişim bölümünde görünür. Boş bırakılırsa gizlenir." },
    { k: "contact.whatsapp", l: "WhatsApp numarası", t: "tel", h: "Ülke koduyla, boşluksuz: 905323151136. Boş bırakılırsa WhatsApp butonları gizlenir." },
    { k: "contact.waMessage", l: "WhatsApp hazır mesajı", wide: true },
    { k: "contact.address", l: "Adres", t: "area", rows: 2, wide: true },
    { k: "contact.hours", l: "Çalışma saatleri", wide: true },
    { k: "contact.mapQuery", l: "Haritada aranacak ad", h: "Google Haritalar'daki işletme adı." },
    { k: "contact.reviewUrl", l: "Google yorum linki", t: "url" },
    { k: "contact.instagram", l: "Instagram adresi", t: "url" },
    { k: "contact.facebook", l: "Facebook adresi", t: "url" }
  ])) },
  general: { title: "Genel ve görünüm", draw: p => {
    p.append(card("İşletme", "", [
      { k: "brand.name", l: "İşletme adı" },
      { k: "brand.tagline", l: "Kısa tanım" },
      { k: "footer", l: "En alttaki yazı", wide: true }
    ]));
    p.append(card("Renkler", "Sitenin dört ana rengi.", [
      { k: "theme.dark", l: "Koyu zemin (fiyat panosu, alt kısım)", t: "color" },
      { k: "theme.primary", l: "Teslimat bölümü rengi", t: "color" },
      { k: "theme.accent", l: "Vurgu (butonlar, fiyatlar)", t: "color" },
      { k: "theme.ember", l: "Uyarı (tükendi)", t: "color" }
    ]));
  } },
  seo: { title: "Google görünümü", draw: p => p.append(card("Arama sonuçlarındaki görünüm", "Google'da sitenizin başlığı ve altındaki açıklama. \"Finike kömür\", \"odun\" gibi aranan kelimeler geçsin.", [
    { k: "seo.title", l: "Sayfa başlığı", wide: true, h: "En fazla 60 karakter önerilir." },
    { k: "seo.description", l: "Açıklama", t: "area", wide: true, h: "En fazla 160 karakter önerilir." }
  ])) },
  images: { title: "Görseller", draw: drawImages }
};

function drawProducts(p) {
  const tools = document.createElement("div");
  tools.className = "toolbar";
  tools.innerHTML = `<button class="btn btn-primary" type="button" id="addP">Ürün ekle</button>
    <select id="fCat" aria-label="Kategoriye göre süz"><option value="">Tüm kategoriler</option>${catOpts().map(([a, b]) => `<option value="${esc(a)}">${esc(b)}</option>`).join("")}</select>
    <span class="hint">Fiyat ve stok değişikliklerinden sonra sağ üstten Yayınla'ya basın.</span>`;
  p.append(tools);
  const list = document.createElement("div"); list.className = "plist"; p.append(list);
  const fCat = tools.querySelector("#fCat");
  fCat.value = drawProducts.cat || "";
  fCat.onchange = () => { drawProducts.cat = fCat.value; drawList(); };
  tools.querySelector("#addP").onclick = () => {
    const np = { id: newId("p"), name: "", cat: fCat.value || SITE.categories[0]?.id || "", desc: "", price: "", unit: "", stock: true, board: false, hidden: false, img: "", order: PRODUCTS.length + 1 };
    PRODUCTS.push(np); editing = np.id; markDirty(); drawList();
  };
  function drawList() {
    list.innerHTML = "";
    const items = PRODUCTS.filter(x => !fCat.value || x.cat === fCat.value);
    if (!items.length) list.innerHTML = `<p class="hint">Bu kategoride ürün yok. "Ürün ekle" ile ekleyin.</p>`;
    items.forEach(prod => {
      const i = PRODUCTS.indexOf(prod);
      if (editing === prod.id) {
        const c = card("Ürünü düzenle", "", [
          { k: "name", l: "Ürün adı", wide: true },
          { k: "cat", l: "Kategori", t: "select", opts: catOpts },
          { k: "unit", l: "Birim", ph: "torba, ton, adet…" },
          { k: "price", l: "Fiyat (₺)", t: "number", h: "Boş bırakılırsa \"Fiyat için arayın\" yazar." },
          { k: "desc", l: "Açıklama", t: "area", wide: true },
          { k: "stock", l: "Stokta var", t: "bool" },
          { k: "board", l: "Fiyat panosunda göster", t: "bool" },
          { k: "hidden", l: "Sitede gizle", t: "bool" },
          { k: "img", l: "Ürün fotoğrafı", t: "img" }
        ], prod);
        c.classList.add("edit");
        c.insertAdjacentHTML("beforeend", `<p><button class="btn btn-primary" type="button">Tamam</button></p>`);
        c.querySelector("p:last-child button").onclick = () => { editing = null; drawList(); };
        list.append(c);
        return;
      }
      const row = document.createElement("div"); row.className = "pitem";
      const cat = SITE.categories.find(c => c.id === prod.cat)?.name || "Kategorisiz";
      row.innerHTML = `<img alt="">
        <div><h3>${esc(prod.name || "Adsız ürün")}</h3>
          <div class="sub"><span>${esc(cat)}</span><span>${prod.price !== "" && prod.price != null ? esc(prod.price) + " ₺" + (prod.unit ? " / " + esc(prod.unit) : "") : "Fiyat yok"}</span>
          <span class="pill ${prod.stock ? "" : "no"}">${prod.stock ? "Stokta" : "Tükendi"}</span>
          ${prod.board ? `<span class="pill off">Panoda</span>` : ""}${prod.hidden ? `<span class="pill off">Gizli</span>` : ""}</div></div>
        <div class="acts">
          <button class="icon" type="button" title="Yukarı taşı" ${i ? "" : "disabled"}>↑</button>
          <button class="icon" type="button" title="Aşağı taşı" ${i < PRODUCTS.length - 1 ? "" : "disabled"}>↓</button>
          <button class="btn btn-ghost btn-sm" type="button">${prod.stock ? "Tükendi yap" : "Stokta yap"}</button>
          <button class="btn btn-ghost btn-sm" type="button">Düzenle</button>
          <button class="btn btn-danger btn-sm" type="button">Sil</button></div>`;
      thumb(row.querySelector("img"), prod.img);
      const [up, down, st, ed, del] = row.querySelectorAll(".acts button");
      up.onclick = () => { [PRODUCTS[i - 1], PRODUCTS[i]] = [PRODUCTS[i], PRODUCTS[i - 1]]; markDirty(); drawList(); };
      down.onclick = () => { [PRODUCTS[i + 1], PRODUCTS[i]] = [PRODUCTS[i], PRODUCTS[i + 1]]; markDirty(); drawList(); };
      st.onclick = () => { prod.stock = !prod.stock; markDirty(); drawList(); };
      ed.onclick = () => { editing = prod.id; drawList(); };
      del.onclick = () => { if (confirm(`"${prod.name || "Bu ürün"}" silinsin mi?`)) { PRODUCTS.splice(i, 1); markDirty(); drawList(); } };
      list.append(row);
    });
  }
  drawList();
}

async function drawImages(p) {
  const c = document.createElement("section"); c.className = "card";
  c.innerHTML = `<h2>Görsel kütüphanesi</h2><p class="hint">Yüklenen fotoğraflar otomatik küçültülür. Ürünlerde ve bölümlerde "Görsel seç" ile kullanılır.</p>
    <p><label class="btn btn-primary">Fotoğraf yükle<input type="file" accept="image/*" multiple hidden></label> <span class="hint" id="upMsg"></span></p>
    <div class="pick-grid" style="padding:0"></div>`;
  p.append(c);
  const grid = c.querySelector(".pick-grid");
  c.querySelector("input").onchange = async e => {
    for (const f of e.target.files) { $("upMsg").textContent = f.name + " yükleniyor…"; try { await DB.uploadImage(await shrink(f), f.name); } catch (err) { toast("Yüklenemedi: " + err.message, true); } }
    $("upMsg").textContent = ""; fill();
  };
  async function fill() {
    grid.innerHTML = `<p class="hint">Yükleniyor…</p>`;
    const imgs = await DB.listImages();
    grid.innerHTML = STATIC_IMAGES.map(s => `<div class="pick"><img src="${s}" alt="${s}"></div>`).join("") +
      imgs.map(x => `<div class="pick"><img src="${x.data}" alt="${esc(x.name)}"><button class="del" type="button" data-r="${x.ref}">Sil</button></div>`).join("");
    grid.querySelectorAll(".del").forEach(b => b.onclick = async () => {
      if (!confirm("Bu görsel silinsin mi? Kullanıldığı yerlerde görünmez olur.")) return;
      await DB.removeImage(b.dataset.r); fill();
    });
  }
  fill();
}

/* ---------- image picker ---------- */
let pickCb = null;
async function openPicker(cb) {
  pickCb = cb; $("pickMsg").textContent = "";
  const grid = $("pickGrid");
  grid.innerHTML = STATIC_IMAGES.map(s => `<button type="button" class="pick" data-r="${s}"><img src="${s}" alt="${s}"></button>`).join("");
  $("picker").showModal();
  const imgs = await DB.listImages();
  grid.insertAdjacentHTML("afterbegin", imgs.map(x => `<button type="button" class="pick" data-r="${x.ref}"><img src="${x.data}" alt="${esc(x.name)}"></button>`).join(""));
}
$("pickGrid").onclick = e => { const b = e.target.closest(".pick"); if (!b) return; pickCb?.(b.dataset.r); $("picker").close(); };
$("pickFile").onchange = async e => {
  const f = e.target.files[0]; if (!f) return;
  $("pickMsg").textContent = "Yükleniyor…";
  try { const ref = await DB.uploadImage(await shrink(f), f.name); pickCb?.(ref); $("picker").close(); }
  catch (err) { $("pickMsg").textContent = "Yüklenemedi: " + err.message; }
  e.target.value = "";
};

// Fotoğrafı en fazla 1400 piksele küçültür ve ~600 KB altına indirir (Firestore sınırı 1 MB).
async function shrink(file) {
  const bmp = await createImageBitmap(file);
  let max = 1400, q = 0.82, out;
  for (let tries = 0; tries < 6; tries++) {
    const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
    const cv = document.createElement("canvas"); cv.width = Math.round(bmp.width * k); cv.height = Math.round(bmp.height * k);
    cv.getContext("2d").drawImage(bmp, 0, 0, cv.width, cv.height);
    out = cv.toDataURL("image/jpeg", q);
    if (out.length < 800000) return out;
    max *= 0.8; q -= 0.06;
  }
  return out;
}

/* ---------- navigation ---------- */
function go(key) {
  page = key; editing = null;
  $("menu").querySelectorAll("button").forEach(b => b.setAttribute("aria-current", b.dataset.p === key));
  $("pageTitle").textContent = PAGES[key].title;
  const p = $("page"); p.innerHTML = "";
  PAGES[key].draw(p);
  document.querySelector(".side").classList.remove("open");
  window.scrollTo(0, 0);
}
$("menu").innerHTML = Object.entries(PAGES).map(([k, v]) => `<button type="button" data-p="${k}">${esc(v.title)}</button>`).join("");
$("menu").onclick = e => { const b = e.target.closest("button"); if (b) go(b.dataset.p); };
$("menuBtn").onclick = () => document.querySelector(".side").classList.toggle("open");

/* ---------- publish ---------- */
$("publishBtn").onclick = async () => {
  const btn = $("publishBtn"); btn.disabled = true; btn.textContent = "Yayınlanıyor…";
  try {
    PRODUCTS.forEach((p, i) => p.order = i + 1);
    await DB.saveSite(SITE);
    await Promise.all(PRODUCTS.map(DB.saveProduct));
    const now = new Set(PRODUCTS.map(p => p.id));
    await Promise.all([...savedProductIds].filter(id => !now.has(id)).map(DB.removeProduct));
    savedProductIds = now;
    $("notice").hidden = true;
    markClean(); toast("Yayınlandı. Site birkaç saniye içinde güncellenir.");
  } catch (err) { console.error(err); btn.disabled = false; toast("Yayınlanamadı: " + (err.code === "permission-denied" ? "bu hesabın yetkisi yok." : err.message), true); }
  btn.textContent = "Yayınla";
};

/* ---------- auth & start ---------- */
if (!DB.ready) {
  $("gateMsg").textContent = "Firebase ayarları henüz yapılmamış (config.js).";
  $("loginBtn").hidden = true;
} else {
  const auth = getAuth(DB.app);
  $("loginBtn").onclick = () => signInWithPopup(auth, new GoogleAuthProvider()).catch(e => {
    if (/cancelled-popup-request|popup-closed-by-user/.test(e.code)) return;
    $("gateMsg").textContent = e.code === "auth/popup-blocked"
      ? "Tarayıcı giriş penceresini engelledi. Adres çubuğundaki uyarıdan açılır pencerelere izin verip tekrar deneyin."
      : "Giriş yapılamadı: " + e.message;
  });
  $("logoutBtn").onclick = () => { if (!dirty || confirm("Yayınlanmamış değişiklikler kaybolacak. Çıkılsın mı?")) signOut(auth); };
  onAuthStateChanged(auth, async user => {
    if (!user) { $("app").hidden = true; $("gate").hidden = false; return; }
    if (!ADMIN_EMAILS.includes(user.email)) {
      $("gateMsg").textContent = `${user.email} hesabının bu panele erişimi yok. Yetkili hesapla giriş yapın.`;
      $("loginBtn").textContent = "Başka hesapla giriş yap";
      await signOut(auth); return;
    }
    $("who").textContent = user.email;
    const [s, pr] = await Promise.all([DB.loadSite(), DB.loadProducts()]);
    SITE = s.site; PRODUCTS = pr.products;
    savedProductIds = new Set(pr.saved ? PRODUCTS.map(p => p.id) : []);
    $("gate").hidden = true; $("app").hidden = false;
    if (!s.saved || !pr.saved) {
      $("notice").hidden = false;
      $("notice").textContent = "Site şu an hazır içerikle açılıyor. Bir kez Yayınla'ya basınca bu içerik kaydedilir ve bundan sonra her şey buradan yönetilir.";
      markDirty();
    } else markClean();
    go(page);
  });
}
