# UI API qo‘llanmasi

Ushbu hujjat UI dasturchilari uchun savdolar va mahsulotlar bilan ishlashdagi amaldagi API imkoniyatlarini tushuntiradi.

## Savdolar

| Method | Route | Vazifa |
|---|---|---|
| `GET` | `/api/sales` | Savdolar ro‘yxati, `items` va `returns` bilan |
| `GET` | `/api/sales/:id` | Bitta savdo va uning qolgan mahsulotlari |
| `GET` | `/api/sales/clients` | Doimiy mijoz selecti uchun |
| `GET` | `/api/sales/products` | Savdo yaratish uchun mahsulotlar |
| `POST` | `/api/sales` | Savdo yaratish |
| `PUT` | `/api/sales/:id` | Savdoni to‘liq tahrirlash |
| `POST` | `/api/sales/:id/returns` | Savdodan tovar qaytarish |
| `DELETE` | `/api/sales/:id` | Savdoni o‘chirish |

### Bir savdoda bir nechta mahsulot

Savdo yaratish va tahrirlashda `items` massivini yuboring. Har bir elementda
`productId` va `quantity` bo'ladi. Bitta mahsulotni massivga faqat bir marta
kiriting.

`quantity` 0.001 dan kam bo‘lmasligi va uchta kasr xonasidan oshmasligi kerak.
`REGULAR` mijoz uchun `clientId`, `ONE_TIME` mijoz uchun `clientName` va
`clientPhone` majburiy. To‘lov holatlari: `FULLY_PAID`, `PARTIALLY_PAID`,
`ON_CREDIT`. `PARTIALLY_PAID` holatida `paidAmount` 0 dan katta va jami
summadan kichik bo‘lishi kerak.

Savdo namunasi:

```json
{
  "clientType": "REGULAR",
  "clientId": 1,
  "items": [
    { "productId": 1, "quantity": 2 },
    { "productId": 4, "quantity": 0.5 }
  ],
  "paymentStatus": "PARTIALLY_PAID",
  "paidAmount": 100000
}
```

### Tovarni qaytarish

`POST /api/sales/:id/returns`

`:id` — qaytarilayotgan savdo identifikatori. UI avval tanlangan savdoni
`GET /api/sales/:id` orqali olib, qaytarish formasida faqat shu savdoning
qolgan `items` larini ko'rsatsin. Ombordagi barcha mahsulotlar ro'yxatini
ko'rsatmasin.

```json
{
  "items": [
    { "productId": 12, "quantity": 2 },
    { "productId": 19, "quantity": 0.5 }
  ]
}
```

Qaytariladigan miqdor savdoda qolgan miqdordan katta bo'la olmaydi. Muvaffaqiyatli
qaytarish omborga mahsulotni qaytaradi, asl savdodagi mahsulot miqdorini va
`totalAmount`, `paidAmount`, `dueAmount` qiymatlarini kamaytiradi. Javobda
yangilangan `sale` va yaratilgan `return` qaytadi.

Qaytarish qoidalari:

- Kamida bitta mahsulot yuboriladi va bir mahsulot faqat bir marta ko‘rsatiladi.
- Qaytarish miqdori savdoda qolgan miqdordan katta bo‘la olmaydi.
- Savdoga kirmagan mahsulotni qaytarish mumkin emas.
- Muvaffaqiyatdan so‘ng `sale.items` qolgan sotilgan miqdorni, `sale.returns`
  esa barcha qaytarishlar tarixini beradi.

Qaytarish javobi namunasi:

```json
{
  "sale": {
    "id": 25,
    "totalAmount": 120000,
    "paidAmount": 70000,
    "dueAmount": 50000,
    "paymentStatus": "PARTIALLY_PAID",
    "items": [],
    "returns": []
  },
  "return": {
    "id": 7,
    "saleId": 25,
    "totalAmount": 30000,
    "items": [{ "productId": 12, "quantity": 2, "unitPrice": 15000 }]
  }
}
```

### Savdoni tahrirlash

`PUT /api/sales/:id`

Savdo yaratishda yuboriladigan ma’lumotlar formati bilan savdoni to‘liq yangilaydi. UI tahrirlash oynasini joriy savdo ma’lumotlari bilan to‘ldirsin va foydalanuvchi saqlagandan so‘ng so‘rov yuborsin.

Muhim: backend eski savdodagi mahsulot miqdorini omborga qaytaradi, keyin yangilangan savdo miqdorini qaytadan ayiradi. Shuning uchun UI miqdorlar, mahsulotlar va to‘lov turidagi o‘zgarishlarni bitta `PUT` so‘rovida yuborishi kerak.

Tavsiya etilgan UI oqimi:

1. Savdolar ro‘yxati va savdo kartasida **Tahrirlash** tugmasini ko‘rsating.
2. Tahrirlash formasida mavjud qiymatlarni oldindan to‘ldiring.
3. Saqlash vaqtida tugmani bloklang va yuklanish holatini ko‘rsating.
4. Muvaffaqiyatdan so‘ng ro‘yxat, savdo kartasi va qoldiq bilan bog‘liq ko‘rsatkichlarni yangilang.
5. API xatosini foydalanuvchiga tushunarli qilib chiqaring.

### Savdoni o‘chirish

`DELETE /api/sales/:id`

Savdoni o‘chiradi. Backend o‘chirilgan savdodagi barcha mahsulot miqdorini omborga qaytaradi.

Tavsiya etilgan UI oqimi:

1. Savdolar ro‘yxati va savdo kartasida **O‘chirish** tugmasini ko‘rsating.
2. O‘chirishdan oldin tasdiqlash oynasini chiqaring: `Savdoni o‘chirishni tasdiqlaysizmi?`
3. So‘rov davomida tugmalarni bloklang.
4. Muvaffaqiyatdan so‘ng savdoni ro‘yxatdan olib tashlang va bog‘liq ko‘rsatkichlarni yangilang.
5. Xato bo‘lsa, savdoni ro‘yxatdan olib tashlamang va xabarni ko‘rsating.

## Mahsulot rasmlari

Mahsulot yaratish va tahrirlashda rasm yuborish mumkin. Fayl oddiy JSON emas, `multipart/form-data` orqali yuboriladi.

### Mahsulot yaratish

`POST /api/products`

### Mahsulotni qisman tahrirlash

`PATCH /api/products/:id`

### Mahsulotni to‘liq yangilash

`PUT /api/products/:id`

Rasm yuborish uchun forma maydoni `image` deb nomlanadi.

```text
name: Tort
price: 85000
description: 1 kg
image: <fayl>
```

Qo‘llab-quvvatlanadigan formatlar: JPEG, PNG va WebP. Fayl hajmi 5 MB dan oshmasligi kerak.

API javobida rasm manzili `imageUrl` maydonida qaytadi. UI mahsulot kartasi va jadvalida shu manzilni ishlatsin. `imageUrl` bo‘lmasa, placeholder ko‘rsating.

Rasmni brauzerda olish uchun:

`GET /api/products/images/:filename`

### Rasm bilan ishlash bo‘yicha UI talablari

1. Mahsulot yaratish va tahrirlash formasiga `image` fayl maydonini qo‘shing.
2. Foydalanuvchi tanlagan rasmning previewini saqlashdan oldin ko‘rsating.
3. Tahrirlash formasida mavjud `imageUrl` ni ko‘rsating.
4. Yangi rasm tanlansa, u previewda avvalgisining o‘rnini egallasin.
5. Yuklanish jarayonida indikator va xatolik bo‘lsa aniq xabar chiqaring.
6. Rasm almashtirilganda backend eski rasmni avtomatik o‘chiradi; UI alohida o‘chirish so‘rovi yubormaydi.

## Umumiy talablar

- Muvaffaqiyatli amal yakunlangach ma’lumotlarni sahifani to‘liq yangilamasdan yangilang.
- Yuklanish, bo‘sh holat va xatolik holatlarini barcha tegishli ekranlarda ko‘rsating.
- Savdoni o‘chirish kabi qaytarib bo‘lmaydigan amallar uchun tasdiqlash oynasidan foydalaning.
- API javobidagi validatsiya xabarlarini foydalanuvchiga tushunarli shaklda chiqaring.
