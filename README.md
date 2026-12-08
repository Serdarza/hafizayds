# ⚡ HafızaYDS — Görsel Hafıza ile YDS / YÖKDİL Kelime Uygulaması (PWA)

**HafızaYDS**, YDS, YÖKDİL ve YKS-DİL sınavlarına yönelik kelimeleri **aktif hatırlama (Active Recall)**, **Doping Hafıza tarzı görsel çağrışımlar**, **Türkçe okunuş + sesli telaffuz**, **60 güne kadar uzanan Leitner aralıklı tekrar** ve **5 farklı sınav modu** ile öğreten, **GitHub Pages** üzerinden doğrudan telefona kurulabilen bir **PWA (Progressive Web App)** uygulamasıdır.

---

## 📱 Telefona Uygulama Olarak Nasıl Kurulur?

GitHub Pages linkinizi telefonunuzda açtıktan sonra uygulama mağazasına ihtiyaç duymadan ana ekranınıza kurabilirsiniz:

### 🤖 Android (Google Chrome)
1. GitHub Pages linkini **Chrome** ile açın.
2. Üstte çıkan **"📲 Telefonuna Kur"** bildirimine dokunun **veya** sağ üstteki **⋮ (Menü)** simgesine tıklayın.
3. **"Uygulamayı yükle"** veya **"Ana ekrana ekle"** seçeneğine dokunun.
4. Uygulama ana ekranınıza simgesiyle eklenecek ve internetsiz (offline) olarak tam ekran çalışacaktır.

### 🍎 iPhone / iPad (Safari)
1. GitHub Pages linkini **Safari** tarayıcısında açın.
2. Alt ortadaki **Paylaş (⬆️)** simgesine dokunun.
3. Aşağı kaydırıp **"Ana Ekrana Ekle"** seçeneğine dokunun.
4. Sağ üstten **Ekle**'ye basın.

---

## 🚀 GitHub Pages Üzerinden Yayınlama

Bu proje tamamen statik (HTML / CSS / JS) olduğu için derleme (build) gerektirmez ve doğrudan GitHub Pages üzerinde çalışır:

1. GitHub'da yeni bir repository (ör. `hafizayds`) oluşturun.
2. Bu klasördeki tüm dosyaları (`index.html`, `manifest.json`, `sw.js`, `css/`, `js/`, `data/`, `assets/`) repository'ye yükleyin / `git push` yapın.
3. Repository sayfasında **Settings → Pages** bölümüne girin.
4. **Build and deployment → Source** kısmını **Deploy from a branch** seçin.
5. Branch olarak **`main`** ve klasör olarak **`/ (root)`** seçip **Save** butonuna tıklayın.
6. 1-2 dakika içinde `https://KULLANICI_ADIN.github.io/REPO_ADIN/` adresi aktif olacaktır.

---

## ✨ Özellikler & Sınav Modları
- **Paket Sistemi (Packs):** `1000.pdf` kelimeleri 10'arlı paketler halinde düzenlenmiştir (**Paket 1–5 / İlk 50 kelime** hazır; Paket 1 görselli, Paket 2–5 çağrışımlı + ek/örnek cümleli). Ana Sayfa'dan veya Sınav havuzundan doğrudan paket seçilebilir.
- **Aktif Hatırlama (Active Recall):** Kart açıldığında yalnızca kelime, okunuş, ses ve görsel görünür; anlam ve çağrışım gizlidir. 1. dokunuşta anlam, altın görsel çağrışım etiketi ve değerlendirme butonları açılır; 2. dokunuşta kartın arka yüzü (örnek cümle, eş/zıt anlamlılar, ek kuralı ve sınav tüyosu) açılır.
- **60 Günlük Leitner Tekrar Sistemi:** 7 kutu (`0, 1, 3, 7, 14, 30, 60` gün) ile kalıcı ezber takibi.
- **5 Sınav Modu:**
  1. **Çoktan Seçmeli (YDS Testi):** Aynı kelime türünden (`pos`) seçilen çeldiricilerle anlam testi.
  2. **Görsel & Çağrışım Sınavı:** Yalnızca görsel gösterilir; isteğe bağlı **"💡 İpucu göster"** butonu sadece çağrışımı açar ve sorunun XP'sini yarıya düşürür.
  3. **Dinleme Sınavı:** Telaffuzu dinleyip anlam bulma.
  4. **Eş Anlamlı (Synonym) Testi:** Aynı kelime türünden çeldiricilerle YDS eş anlamlı testi.
  5. **YDS Cümle Tamamlama (`cloze`):** `exampleEn` cümlesinde hedef kelime `-------` ile gizlenir; **A–E** 5 şıklı soru sonunda **Çözüm** panelinde doğru cevap, cümlenin Türkçesi ve sınav tüyosu gösterilir.
- **Çevrimdışı Görsel Önbelleği:** Service Worker (`hafizayds-v4`) görselleri ayrı bir `hafizayds-img-v1` önbelleğinde en fazla **300 görsel** olacak şekilde tutar.

---

## 🖼️ Görsel Optimizasyon Scripti ve Yeni Kelime Kuralları

### 1. Görsel Optimizasyonu (`scripts/optimize-images.py`)
Ham `.jpg` / `.png` görselleri yüksek boyutlu olduğundan (700KB–1MB), yeni görselleri `assets/images/` kök dizinine `NNN-kelime.jpg` formatında koyduktan sonra Python scriptini çalıştırın:

```powershell
# Windows'ta py launcher ile:
py -3 scripts/optimize-images.py
# veya Python PATH'te ise:
python scripts/optimize-images.py
```

*Gereksinim:* `Pillow` (`pip install pillow`).

Script şunları yapar:
- `assets/images/webp/<ad>.webp`: **800px** genişlik, WebP kalite 75 (otomatik `<100KB`).
- `assets/images/thumb/<ad>.webp`: **160px** genişlik, WebP kalite 70 (liste önizlemeleri için).
- Ham kaynak görselleri silmez, **`assets/images/original/`** klasörüne taşır (`.gitignore` içinde değildir; repo boyutunu küçültmek isterseniz bu klasörü yerel olarak tutabilirsiniz).
- *Not:* İlk prototipteki numarasız `absence.jpg` dosyası, `1000.pdf` #1–#10 listesinde yer almadığı için `assets/images/original/absence.jpg` altına arşivlenmiştir.

### 2. Yeni Kelime & Görsel Ekleme Kuralı
- Her yeni görselde **çağrışım nesnesi + kelimenin anlamı aynı sahnede** yer almalıdır (örneğin `ABUNDANCE` için taşan bereket boynuzu + onu işaret eden karakter; `ABANDON` için kulübeden ayrılan valizli karakter + `"E, BENDEN BU KADAR!"` konuşma balonu).
- Stil: Sıcak ışıklı, 3D animasyon filmi tarzı, sevimli karakterler, 16:9 kadraj, konuşma balonu/tabela hariç yazısız.
- Dosya adlandırma standardı: `NNN-kelime` (`001-abandon`, `002-abbreviate` ...).

Örnek `data/words.json` kaydı:

```json
{
  "id": "abundance",
  "pack": 1,
  "word": "ABUNDANCE",
  "pos": "İsim (Noun)",
  "level": "YDS / YÖKDİL",
  "phonetic": "/əˈbʌn.dəns/",
  "trPronunciation": "ı-BAN-dıns",
  "meaning": "Bolluk / Bereket",
  "mnemonicHook": "A BUNDAN",
  "mnemonicSentence": "A BUNDAN evin her köşesinde bolluk ve bereket taşıyor!",
  "exampleEn": "Thanks to seasonal rains, the valley enjoyed an abundance of fresh water and crops.",
  "exampleTr": "Mevsim yağmurları sayesinde vadi temiz su ve mahsul bolluğu yaşadı.",
  "synonyms": ["plenty", "profusion", "wealth"],
  "antonyms": ["scarcity", "shortage", "lack"],
  "suffixRule": "-ance → isim (bolluk)",
  "examTip": "-ance → isim (bolluk), -ant → sıfat (bol)...",
  "image": "assets/images/webp/006-abundance.webp",
  "thumb": "assets/images/thumb/006-abundance.webp",
  "emoji": "🍯",
  "accentColor": "#f59e0b"
}
```
