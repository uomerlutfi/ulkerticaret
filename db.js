// Firebase bağlantısı ve veri okuma/yazma yardımcıları (site ve panel ortak kullanır).
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  getFirestore, doc, getDoc, setDoc, getDocs, collection, deleteDoc, addDoc, serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { FIREBASE_CONFIG } from "./config.js";

export const ready = !!(FIREBASE_CONFIG && FIREBASE_CONFIG.apiKey);
export const app = ready ? initializeApp(FIREBASE_CONFIG) : null;
export const db = ready ? getFirestore(app) : null;

const clone = o => JSON.parse(JSON.stringify(o));

// Varsayılanların üstüne kayıtlı içeriği derinlemesine yerleştirir; yeni eklenen
// alanlar eski kayıtlarda eksik kalmaz.
export function merge(base, over) {
  if (Array.isArray(base) || Array.isArray(over)) return over === undefined ? base : over;
  if (base && typeof base === "object") {
    const out = { ...base };
    for (const k of Object.keys(over || {})) out[k] = merge(base[k], over[k]);
    return out;
  }
  return over === undefined ? base : over;
}

export async function loadSite() {
  const def = clone(window.DEFAULT_SITE);
  if (!ready) return { site: def, saved: false };
  const s = await getDoc(doc(db, "site", "main"));
  return { site: s.exists() ? merge(def, s.data()) : def, saved: s.exists() };
}

export async function loadProducts() {
  const def = clone(window.DEFAULT_PRODUCTS);
  if (!ready) return { products: def, saved: false };
  const q = await getDocs(collection(db, "products"));
  if (q.empty) return { products: def, saved: false };
  const list = q.docs.map(d => ({ ...d.data(), id: d.id }));
  list.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  return { products: list, saved: true };
}

export const saveSite = site => setDoc(doc(db, "site", "main"), { ...site, updatedAt: serverTimestamp() });
export const saveProduct = p => { const { id, ...rest } = p; return setDoc(doc(db, "products", id), rest); };
export const removeProduct = id => deleteDoc(doc(db, "products", id));

// Görseller Firestore'da "images" koleksiyonunda tutulur; alanlarda "fs:<id>" yazar.
const imgCache = new Map();
export async function imageUrl(ref) {
  if (!ref) return "";
  if (!ref.startsWith("fs:")) return ref;
  const id = ref.slice(3);
  if (imgCache.has(id)) return imgCache.get(id);
  const p = (async () => {
    if (!ready) return "";
    const s = await getDoc(doc(db, "images", id));
    return s.exists() ? s.data().data : "";
  })();
  imgCache.set(id, p);
  return p;
}
export async function uploadImage(dataUrl, name) {
  const r = await addDoc(collection(db, "images"), { data: dataUrl, name: name || "", createdAt: serverTimestamp() });
  imgCache.set(r.id, Promise.resolve(dataUrl));
  return "fs:" + r.id;
}
export async function listImages() {
  if (!ready) return [];
  const q = await getDocs(collection(db, "images"));
  return q.docs.map(d => ({ ref: "fs:" + d.id, name: d.data().name, data: d.data().data }));
}
export const removeImage = ref => deleteDoc(doc(db, "images", ref.slice(3)));
