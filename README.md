# ⚡ HafızaYDS — Görsel Hafıza ile YDS / YÖKDİL Kelime Uygulaması (PWA)

**HafızaYDS**, YDS, YÖKDİL ve YKS-DİL sınavlarına yönelik kelimeleri **Doping Hafıza tarzı görsel çağrışımlar**, **Türkçe okunuş + sesli telaffuz**, **aralıklı tekrar (Spaced Repetition)** ve **sınav modları** ile kalıcı şekilde öğreten, **GitHub Pages** üzerinden doğrudan telefona kurulabilen bir **PWA (Progressive Web App)** uygulamasıdır.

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

## 🧠 1000 Kelimelik Veri ve Görsel Yapısı

Tüm kelimeler `data/words.json` dosyasında tutulur ve görseller `assets/images/` klasöründen **lazy-loading** ile yüklenir. Service Worker (`sw.js`), görüntülenen görselleri cihaz önbelleğine alarak internet olmadığında da kartların açılmasını sağlar.

Örnek kelime kaydı (`data/words.json`):

```json
{
  "id": "absence",
  "pack": 1,
  "word": "ABSENCE",
  "pos": "İsim (Noun)",
  "level": "YDS / YÖKDİL",
  "phonetic": "/ˈæb.səns/",
  "trPronunciation": "EB-sıns",
  "meaning": "Yokluk / Bulunmama",
  "mnemonicHook": "ABİ SENS",
  "mnemonicSentence": "ABİ SENS çorabın yokluğunda sepet bomboş kaldı.",
  "exampleEn": "In the absence of clear evidence, the committee postponed its decision.",
  "exampleTr": "Açık bir kanıtın yokluğunda komite kararını erteledi.",
  "synonyms": ["lack", "deficiency", "nonattendance"],
  "antonyms": ["presence", "attendance"],
  "examTip": "YDS'de 'in the absence of ...' (...nın yokluğunda) kalıbı çok sık çıkar.",
  "image": "assets/images/absence.jpg",
  "emoji": "🧦",
  "accentColor": "#3b82f6"
}
```

## ✨ Özellikler
- **Doping Hafıza Tarzı Kartlar:** Büyük kelime başlığı, IPA + Türkçe okunuş, 16:9 görsel sahne, altın vurgulu hafıza çağrışımı.
- **Çift Yüzlü Etkileşimli Kart:** Ön yüzde kelime ve çağrışım; arka yüzde akademik YDS cümlesi, eş/zıt anlamlılar ve sınav tüyosu.
- **Sağa/Sola Kaydırma (Swipe) & Akıllı Tekrar:** Sağa kaydır (`Biliyorum`), sola kaydır (`Tekrar Et`) ve Leitner aralıklı tekrar kutuları.
- **4 Farklı Sınav Modu:** Çoktan Seçmeli, Görsel & Çağrışım Sınavı, Dinleme Sınavı ve Eş Anlamlı (Synonym) Testi.
- **Yedekleme:** İlerlemenizi `JSON` olarak dışa/içe aktarabilme.
