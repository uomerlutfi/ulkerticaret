// Ülker Ticaret — varsayılan site içeriği.
// Panelden kaydedilen içerik Firebase'den gelir; o gelene kadar (ve Firebase'e
// ulaşılamazsa) site bu içerikle açılır.
window.DEFAULT_SITE = {
  seo: {
    title: "Ülker Ticaret | Finike Kömür, Odun ve Soba – Kömürcü, Oduncu",
    description: "Finike'de kömür, yakacak odun, soba ve soba malzemeleri. İthal Sibirya kömürü, briket kömür, sobalık kömür, emaye soba borusu. 24 saat açık, eve teslimat. 0532 315 11 36"
  },
  theme: { primary: "#2F5D50", dark: "#24211D", accent: "#E39B2D", ember: "#C2462A" },
  brand: { name: "Ülker Ticaret", tagline: "Odun, kömür, soba — Finike" },
  banner: { on: false, text: "Kış kampanyası: Sibirya kömüründe toplu alımda indirim. Bilgi için arayın.", link: "" },
  hero: {
    title: "Odun, kömür, soba.\nFinike Yeşilyurt.",
    text: "Kışlık yakacağınızı tek yerden alın. Telefonla ya da WhatsApp'tan sipariş verin, kapınıza getirelim.",
    img: "yakacak-odun.jpg",
    img2: "sibirya-komur.jpg",
    boardTitle: "Bugünkü fiyatlar",
    boardNote: "Fiyatlar günlük güncellenir. Toplu alımda fiyat için arayın.",
    facts: ["24 saat açık", "Finike ve çevresine eve teslimat", "Yeşilyurt, Hallaç Camii karşısı"],
    callText: "Hemen ara",
    waText: "WhatsApp'tan yaz"
  },
  contact: {
    phone: "0532 315 11 36",
    phone2: "0542 605 98 84",
    whatsapp: "905323151136",
    waMessage: "Merhaba, kömür/odun fiyat bilgisi alabilir miyim?",
    address: "Yeşilyurt Mah., Atatürk Cad., Hallaç Camii karşısı, 07740 Finike / Antalya",
    hours: "Her gün 24 saat açık",
    mapQuery: "Ülker Ticaret Finike",
    instagram: "https://www.instagram.com/ulkerticaret07/",
    facebook: "https://www.facebook.com/profile.php?id=100054463449764",
    reviewUrl: "https://g.page/r/CVmXV0teldJlEBM/review"
  },
  categories: [
    { id: "komur", name: "Kömür", title: "Finike kömür çeşitleri", text: "Finike'de kömürcü arıyorsanız doğru yerdesiniz. İthal Sibirya, briket ve sobalık kömür çeşitlerimiz torbalı olarak stokta." },
    { id: "odun", name: "Odun", title: "Yakacak odun", text: "Sobalık ve şöminelik kuru yakacak odun. İhtiyacınız kadar alın, eve teslim edelim." },
    { id: "soba", name: "Soba malzemeleri", title: "Soba ve soba malzemeleri", text: "Odun ve kömür sobaları, emaye soba borusu, dirsek ve kurulum için gereken her şey." },
    { id: "diger", name: "Kereste ve diğer", title: "Kereste, merdiven ve diğer ürünler", text: "Kereste mamulleri, 3 ayak ahşap merdiven ve köpek kulübesi." }
  ],
  about: {
    on: true,
    title: "Dükkanımızdan",
    text: "Yeşilyurt'taki dükkanımızda kömür ve odunun yanında soba, soba borusu, ahşap merdiven, kova ve sepet de bulursunuz. Fotoğraflar bizim dükkandan.",
  },
  gallery: [
    { img: "merdiven-dukkan.jpg", cap: "3 ayak ahşap merdivenler" },
    { img: "yakacak-odun.jpg", cap: "Yakacak odun" },
    { img: "sibirya-komur.jpg", cap: "İthal Sibirya kömürü" },
    { img: "kovalar.jpg", cap: "Kova ve sepetler" },
    { img: "dukkan-soba.jpg", cap: "Soba ve soba malzemeleri" },
    { img: "merdiven-kamyon.jpg", cap: "Teslimata hazır" }
  ],
  delivery: {
    on: true,
    title: "Kapınıza getiriyoruz",
    text: "Kömür ve odun siparişlerinizi Finike ve çevresine teslim ediyoruz. Ne kadar istediğinizi söyleyin, gün ve saati birlikte ayarlayalım.",
    img: "teslimat-kamyon.jpg"
  },
  faq: [
    { q: "Finike'de kömür nereden alınır?", a: "Ülker Ticaret, Finike Yeşilyurt Mahallesi'nde, Hallaç Camii karşısında kömür satıyor. İthal Sibirya, briket ve sobalık kömür çeşitleri stokta." },
    { q: "Eve teslimat yapıyor musunuz?", a: "Evet. Kömür ve odun siparişlerini Finike ve çevresine teslim ediyoruz." },
    { q: "Kaçta açıksınız?", a: "Her gün 24 saat açığız." },
    { q: "Soba borusu ve soba malzemesi var mı?", a: "Evet. Emaye soba borusu, dirsek ve diğer soba malzemeleri ile odun ve kömür sobaları satıyoruz." }
  ],
  footer: "Ülker Ticaret · Finike kömür, odun, soba ve soba malzemeleri"
};

window.DEFAULT_PRODUCTS = [
  { id: "p1", name: "İthal Sibirya Kömürü", cat: "komur", desc: "8000 Kcal/kg. Yüksek kalorili, uzun süre yanar, az kül bırakır.", price: "", unit: "torba", stock: true, board: true, img: "sibirya-komur.jpg", order: 1 },
  { id: "p2", name: "İthal Briket Kömür", cat: "komur", desc: "Düzenli yanan, sobaya uygun briket kömür.", price: "", unit: "torba", stock: true, board: true, img: "briket-komur.jpg", order: 2 },
  { id: "p3", name: "Sobalık Kömür 5500 Kcal", cat: "komur", desc: "Ekonomik sobalık kömür. Ev ve iş yeri ısınması için.", price: "", unit: "torba", stock: true, board: true, img: "sobalik-komur.jpg", order: 3 },
  { id: "p4", name: "Sobalık Kömür (mavi torba)", cat: "komur", desc: "Torbalı sobalık kömür.", price: "", unit: "torba", stock: true, board: false, img: "sobalik-komur-mavi.jpg", order: 4 },
  { id: "p5", name: "Yakacak Odun", cat: "odun", desc: "Sobalık ve şöminelik kuru odun.", price: "", unit: "", stock: true, board: true, img: "yakacak-odun.jpg", order: 5 },
  { id: "p6", name: "Emaye Soba Borusu", cat: "soba", desc: "Birinci kalite emaye soba borusu ve dirsek çeşitleri.", price: "", unit: "adet", stock: true, board: true, img: "soba-borusu.jpg", order: 6 }
];
