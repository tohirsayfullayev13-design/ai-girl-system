# AI Girl Learning & Career Hub

Qizlarning ingliz tili, sun'iy intellekt (AI) savodxonligi va kelajak kasblarini rivojlantirishga mo'ljallangan veb-platforma.

## Imkoniyatlar

| Bo'lim | Nima qiladi |
|---|---|
| **AI Ingliz Tili** | Claude AI murabbiy inglizcha suhbatlashadi va har bir xabarga o'zbekcha grammatik izoh beradi. AI javobini bir tugma bilan o'zbekchaga tarjima qilish mumkin. |
| **Tarjimon** | O'zbek ⇄ ingliz ⇄ rus tillari o'rtasida tarjima. |
| **Kelajak Kasblari** | AI & Data, UI/UX va PM yo'nalishlari bo'yicha yo'l xaritasi. |
| **Kundalik Vazifalar** | Har kuni yangilanadi. Ko'p vazifalar harakat bajarilganda avtomatik belgilanadi. |
| **Darajani Aniqlash** | 12 savollik test (A1–C1). Til darajasi XP bilan emas, test natijasi bilan belgilanadi. |
| **Mentor Nazorati** | Barcha ishtirokchilarning real progressi. Faqat mentor kaliti bilan ochiladi. |

### XP qoidalari (hammasi serverda hisoblanadi)
- Inglizcha xabar (kamida 3 so'z): **+15 XP**, kuniga 10 tagacha
- Tarjima: **+5 XP**, kuniga 10 tagacha
- Yo'l xaritasi: **+10 XP**, har bir yo'nalish uchun kuniga bir marta
- Kundalik vazifalar: **+20…30 XP**
- Birinchi daraja testi: **+50 XP**
- Ketma-ketlik (streak) sanaga qarab hisoblanadi: bir kun o'tkazib yuborilsa, 0 dan boshlanadi.

## Ishga tushirish

```bash
git clone https://github.com/<foydalanuvchi>/ai-girl-system.git
cd ai-girl-system
python -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env               # Windows: copy .env.example .env
# .env faylida ANTHROPIC_API_KEY va MENTOR_KEY ni to'ldiring
python main.py
```

Brauzerda oching: http://127.0.0.1:8000

API hujjatlari avtomatik yaratiladi: http://127.0.0.1:8000/docs

### AI kalitsiz ishlash
`ANTHROPIC_API_KEY` bo'sh bo'lsa, ilova **oflayn rejimda** ishlaydi:
- murabbiy tayyor javoblar va oddiy grammatika qoidalari bilan javob beradi;
- tarjima bepul MyMemory xizmati orqali bajariladi (kunlik limiti bor).

## Testlar

```bash
pip install -r requirements-dev.txt
pytest -q
```

GitHub Actions har bir push'da testlarni avtomatik ishga tushiradi (`.github/workflows/tests.yml`).

## Loyiha tuzilmasi

```
main.py                 FastAPI backend: API, XP qoidalari, AI va tarjima
static/index.html       Interfeys
static/assets/app.js    Frontend mantiqi
static/assets/styles.css
tests/test_api.py       Avtomatik testlar
.env.example            Sozlamalar namunasi
```

## Serverga joylash (deploy)
- `HOST=0.0.0.0` qilib qo'ying, shunda tashqaridan ulanish mumkin bo'ladi.
- HTTPS orqasida ishlating (masalan, Nginx + Let's Encrypt, yoki Render / Railway).
- `data.db` faylini zaxiralab boring: barcha progress shu faylda saqlanadi.

## Cheklovlar (prototip)
- Kirish faqat ism orqali bo'ladi, parol yo'q. Token brauzerda saqlanadi, shuning uchun "Chiqish" bosilsa yoki boshqa qurilmadan kirilsa, yangi profil ochiladi. Haqiqiy foydalanish uchun parol yoki Telegram orqali kirish qo'shish tavsiya etiladi.
- `ANTHROPIC_API_KEY` faqat serverda saqlanadi va brauzerga hech qachon yuborilmaydi. Uni GitHub'ga yuklamang.
