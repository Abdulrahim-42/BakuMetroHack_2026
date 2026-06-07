export const lineColors = {
  red_green_shared: "#e44747",
  red: "#e44747",
  qirmizi: "#e44747",
  green: "#29c777",
  yasil: "#29c777",
  branch_bakmil: "#7bd66f",
  light_green: "#9ce66e",
  purple: "#9b6dff",
  benovseyi: "#9b6dff",
  transfer: "#ffffff",
};

export const lineAzerbaijaniNames = {
  red_green_shared: "Qırmızı/Yaşıl ümumi xətt",
  red: "Qırmızı xətt",
  green: "Yaşıl xətt",
  branch_bakmil: "Bakmil qolu",
  light_green: "Açıq yaşıl qol",
  purple: "Bənövşəyi xətt",
};

export const stationLabels = {
  icherisheher: "İçərişəhər",
  icari_sahar: "İçərişəhər",
  sahil: "Sahil",
  "28_may": "28 May",
  genclik: "Gənclik",
  ganjlik: "Gənclik",
  neriman_nerimanov: "Nəriman Nərimanov",
  nariman_narimanov: "Nəriman Nərimanov",
  bakmil: "Bakmil",
  ulduz: "Ulduz",
  koroglu: "Koroğlu",
  qara_qarayev: "Qara Qarayev",
  neftciler: "Neftçilər",
  xalqlar_dostlugu: "Xalqlar Dostluğu",
  ehmedli: "Əhmədli",
  hezi_aslanov: "Həzi Aslanov",
  dernegul: "Dərnəgül",
  azadliq_prospekti: "Azadlıq Prospekti",
  nesimi: "Nəsimi",
  memar_ecemi: "Memar Əcəmi",
  memar_ajami: "Memar Əcəmi",
  "20_yanvar": "20 Yanvar",
  insaatcilar: "İnşaatçılar",
  elmler_akademiyasi: "Elmlər Akademiyası",
  nizami: "Nizami",
  cefer_cabbarli: "Cəfər Cabbarlı",
  jafar_jabbarli: "Cəfər Cabbarlı",
  xetai: "Xətai",
  shah_ismail_xetai: "Şah İsmayıl Xətai",
  avtovagzal: "Avtovağzal",
  xocesen: "Xocəsən",
  khojasan: "Xocəsən",
  "8_noyabr": "8 Noyabr",
};

export const fallbackLines = {
  red: {
    title: "Qırmızı xətt",
    stations: [
      "icherisheher",
      "sahil",
      "28_may",
      "genclik",
      "neriman_nerimanov",
      "ulduz",
      "koroglu",
      "qara_qarayev",
      "neftciler",
      "xalqlar_dostlugu",
      "ehmedli",
      "hezi_aslanov",
    ],
  },
  green: {
    title: "Yaşıl xətt",
    stations: [
      "dernegul",
      "azadliq_prospekti",
      "nesimi",
      "memar_ecemi",
      "20_yanvar",
      "insaatcilar",
      "elmler_akademiyasi",
      "nizami",
      "cefer_cabbarli",
      "xetai",
    ],
  },
  branch_bakmil: {
    title: "Bakmil qolu",
    stations: ["neriman_nerimanov", "bakmil"],
  },
  purple: {
    title: "Bənövşəyi xətt",
    stations: ["xocesen", "avtovagzal", "memar_ecemi", "8_noyabr"],
  },
};

export const stationPositions = {
  icherisheher: [-8.4, 0, 3.6],
  sahil: [-6.95, 0, 3.0],
  "28_may": [-5.05, 0, 2.45],
  genclik: [-3.35, 0, 2.75],
  ganjlik: [-3.35, 0, 2.75],
  neriman_nerimanov: [-1.65, 0, 2.55],
  nariman_narimanov: [-1.65, 0, 2.55],
  bakmil: [-1.6, 0, 4.72],
  ulduz: [0.05, 0, 2.25],
  koroglu: [1.9, 0, 1.9],
  qara_qarayev: [3.75, 0, 1.55],
  neftciler: [5.25, 0, 1.1],
  xalqlar_dostlugu: [6.65, 0, 0.65],
  ehmedli: [7.85, 0, 0.08],
  hezi_aslanov: [9.05, 0, -0.58],

  dernegul: [-7.35, 0, -4.18],
  azadliq_prospekti: [-6.25, 0, -3.22],
  nesimi: [-5.25, 0, -2.18],
  memar_ecemi: [-4.22, 0, -1.12],
  memar_ajami: [-4.22, 0, -1.12],
  "20_yanvar": [-5.82, 0, -0.2],
  insaatcilar: [-6.95, 0, 0.62],
  elmler_akademiyasi: [-7.58, 0, 1.55],
  nizami: [-6.28, 0, 2.18],
  cefer_cabbarli: [-4.73, 0, 2.1],
  jafar_jabbarli: [-4.73, 0, 2.1],
  xetai: [-2.78, 0, 1.08],
  shah_ismail_xetai: [-2.78, 0, 1.08],

  xocesen: [-8.55, 0, -5.48],
  khojasan: [-8.55, 0, -5.48],
  avtovagzal: [-6.65, 0, -4.85],
  "8_noyabr": [-2.55, 0, -1.92],
};

export const transferStations = new Set(["28_may", "cefer_cabbarli", "memar_ecemi", "neriman_nerimanov"]);

export const stationLandmarks = {
  icherisheher: ["Qız Qalası", "İçərişəhər divarları", "Bulvar istiqaməti"],
  sahil: ["Dənizkənarı bulvar", "Sahil bağı"],
  "28_may": ["Bakı Dəmiryol Vağzalı", "28 Mall", "Cəfər Cabbarlı keçidi"],
  genclik: ["Tofiq Bəhramov Stadionu", "Gənclik Mall"],
  neriman_nerimanov: ["Bakmil qolu", "Nərimanov nəqliyyat zonası"],
  ulduz: ["Şəfa Stadionu", "Sənaye zonası"],
  koroglu: ["Bakı Olimpiya Stadionu", "Milli Gimnastika Arenası", "Hava limanı istiqaməti"],
  qara_qarayev: ["Qara Qarayev prospekti"],
  neftciler: ["Neftçilər prospekti"],
  xalqlar_dostlugu: ["Xalqlar Dostluğu massivi"],
  ehmedli: ["Əhmədli yaşayış zonası"],
  hezi_aslanov: ["Həzi Aslanov qovşağı"],
  dernegul: ["Dərnəgül depo istiqaməti"],
  azadliq_prospekti: ["Azadlıq prospekti"],
  nesimi: ["Nəsimi rayonu"],
  memar_ecemi: ["Bənövşəyi xətt keçidi", "Memar Əcəmi qovşağı"],
  "20_yanvar": ["20 Yanvar dairəsi"],
  insaatcilar: ["Yasamal yaşayış zonası"],
  elmler_akademiyasi: ["BDU", "Elmlər Akademiyası"],
  nizami: ["Nizami küçəsi istiqaməti"],
  cefer_cabbarli: ["28 May keçidi", "Xətai shuttle"],
  xetai: ["Şah İsmayıl Xətai", "Ağ şəhər istiqaməti"],
  xocesen: ["Xocəsən deposu"],
  avtovagzal: ["Bakı Beynəlxalq Avtovağzalı"],
  "8_noyabr": ["8 Noyabr prospekti"],
};

const aliasMap = {
  içərişəhər: "icherisheher",
  icərisəhər: "icherisheher",
  icheri_sheher: "icherisheher",
  icherisheher: "icherisheher",
  sahil: "sahil",
  "28 may": "28_may",
  "28_may": "28_may",
  gənclik: "genclik",
  ganjlik: "genclik",
  genclik: "genclik",
  "nəriman nərimanov": "neriman_nerimanov",
  "nariman narimanov": "neriman_nerimanov",
  neriman_nerimanov: "neriman_nerimanov",
  nariman_narimanov: "neriman_nerimanov",
  bakmil: "bakmil",
  ulduz: "ulduz",
  koroğlu: "koroglu",
  koroglu: "koroglu",
  "qara qarayev": "qara_qarayev",
  qara_qarayev: "qara_qarayev",
  neftçilər: "neftciler",
  neftciler: "neftciler",
  "xalqlar dostluğu": "xalqlar_dostlugu",
  xalqlar_dostlugu: "xalqlar_dostlugu",
  əhmədli: "ehmedli",
  ehmedli: "ehmedli",
  "həzi aslanov": "hezi_aslanov",
  hezi_aslanov: "hezi_aslanov",
  dərnəgül: "dernegul",
  dernegul: "dernegul",
  "azadlıq prospekti": "azadliq_prospekti",
  azadliq_prospekti: "azadliq_prospekti",
  nəsimi: "nesimi",
  nesimi: "nesimi",
  "memar əcəmi": "memar_ecemi",
  "memar ajami": "memar_ecemi",
  memar_ecemi: "memar_ecemi",
  "20 yanvar": "20_yanvar",
  "20_yanvar": "20_yanvar",
  inşaatçılar: "insaatcilar",
  insaatcilar: "insaatcilar",
  "elmlər akademiyası": "elmler_akademiyasi",
  elmler_akademiyasi: "elmler_akademiyasi",
  nizami: "nizami",
  "cəfər cabbarlı": "cefer_cabbarli",
  "jafar jabbarli": "cefer_cabbarli",
  cefer_cabbarli: "cefer_cabbarli",
  xətai: "xetai",
  xetai: "xetai",
  "şah ismayıl xətai": "xetai",
  avtovağzal: "avtovagzal",
  avtovagzal: "avtovagzal",
  xocəsən: "xocesen",
  xocesen: "xocesen",
  khojasan: "xocesen",
  "8 noyabr": "8_noyabr",
  "8_noyabr": "8_noyabr",
};

export function normalizeStationId(value = "") {
  const key = String(value)
    .trim()
    .toLowerCase()
    .replace(/[–—-]/g, " ")
    .replace(/\s+/g, " ")
    .replace(/ı/g, "i");

  if (aliasMap[key]) return aliasMap[key];
  const snake = key.replace(/\s+/g, "_");
  return aliasMap[snake] || snake;
}

export function labelForStation(stationId = "") {
  const normalized = normalizeStationId(stationId);
  return stationLabels[normalized] || stationLabels[stationId] || String(stationId).replaceAll("_", " ");
}

export function normalizeLinesPayload(payload) {
  if (!payload?.lines) return { lines: fallbackLines };

  const normalizedLines = {};
  Object.entries(payload.lines).forEach(([lineId, line]) => {
    const stations = (line.stations || []).map(normalizeStationId);
    if (!stations.length) return;
    normalizedLines[lineId] = {
      ...line,
      title: line.title || line.name || lineAzerbaijaniNames[lineId] || lineId,
      stations,
    };
  });

  return { ...payload, lines: Object.keys(normalizedLines).length ? normalizedLines : fallbackLines };
}

export function layoutFromLines(linesPayload) {
  const positions = { ...stationPositions };
  const lines = linesPayload?.lines || fallbackLines;
  const unknown = [];

  Object.values(lines).forEach((line, lineIndex) => {
    (line.stations || []).forEach((stationId, index) => {
      const id = normalizeStationId(stationId);
      if (positions[id]) return;
      unknown.push({ id, index, lineIndex, count: line.stations.length });
    });
  });

  unknown.forEach(({ id, index, lineIndex, count }) => {
    const angle = -0.45 + lineIndex * 0.72;
    const step = 1.45;
    const centerOffset = (index - (count - 1) / 2) * step;
    positions[id] = [centerOffset * Math.cos(angle) - 1.2, 0, centerOffset * Math.sin(angle) + lineIndex * 1.7];
  });

  return positions;
}
