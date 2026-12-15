# UI API qo‘llanmasi

Ushbu hujjat UI dasturchilari uchun amaldagi barcha API imkoniyatlarini
tushuntiradi. Barcha so‘rovlar API gateway orqali `/api` prefiksi bilan
yuboriladi.

## Savdolar

| Method   | Route                                  | Vazifa                                        |
| -------- | -------------------------------------- | --------------------------------------------- |
| `GET`    | `/api/sales`                           | Savdolar ro‘yxati, `items` va `returns` bilan |
| `GET`    | `/api/sales/:id`                       | Bitta savdo va uning qolgan mahsulotlari      |
| `GET`    | `/api/sales/clients`                   | Doimiy mijoz selecti uchun                    |
| `GET`    | `/api/sales/products`                  | Savdo yaratish uchun mahsulotlar              |
| `GET`    | `/api/sales/products/barcode/:barcode` | Skanerlangan shtrix-kod bo‘yicha mahsulot     |
| `POST`   | `/api/sales`                           | Savdo yaratish                                |
| `PUT`    | `/api/sales/:id`                       | Savdoni to‘liq tahrirlash                     |
| `POST`   | `/api/sales/:id/returns`               | Savdodan tovar qaytarish                      |
| `DELETE` | `/api/sales/:id`                       | Savdoni o‘chirish                             |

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

### Shtrix-kod skaneri orqali mahsulot qo‘shish

Mahsulot yaratish yoki tahrirlashda `barcode` maydonini yuboring. U 64 belgigacha
bo‘lishi va har bir mahsulot uchun yagona bo‘lishi kerak. Avval yaratilgan
mahsulotlarda bu maydon bo‘sh qolishi mumkin.

Savdo formasidagi skaner odatda klaviatura sifatida ishlaydi: input fokusda
turganida kod keladi va `Enter` yuboriladi. Shunda UI quyidagi so‘rovni yuboradi:

`GET /api/sales/products/barcode/:barcode`

Javobdagi mahsulotni savdo `items` massiviga qo‘shing. Agar u yerda shu mahsulot
allaqachon bo‘lsa, yangi qator qo‘shmang, uning `quantity` qiymatini oshiring.
Javobdagi `price` — joriy sotuv narxi; yakuniy savdoda avvalgidek faqat
`productId` va `quantity` yuboriladi.

Mahsulot namunasi (`multipart/form-data` yoki rasmsiz bo‘lsa JSON):

```text
name: Tort
price: 85000
barcode: 4780012345678
description: 1 kg
```

Kod topilmasa API `404` qaytaradi. Bunday holatda UI “Shtrix-kodli mahsulot
topilmadi” xabarini ko‘rsatsin va foydalanuvchi mahsulotni qo‘lda tanlashi yoki
yangisini yaratishi mumkin.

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

## Mijozlar

| Method   | Route              | Vazifa                    |
| -------- | ------------------ | ------------------------- |
| `GET`    | `/api/clients`     | Mijozlar ro‘yxati         |
| `GET`    | `/api/clients/:id` | Bitta mijoz               |
| `POST`   | `/api/clients`     | Mijoz yaratish            |
| `PATCH`  | `/api/clients/:id` | Mijozni qisman tahrirlash |
| `PUT`    | `/api/clients/:id` | Mijozni to‘liq yangilash  |
| `DELETE` | `/api/clients/:id` | Mijozni o‘chirish         |

`fullName` majburiy. `phone` (20 belgigacha) va `address` ixtiyoriy.

```json
{
  "fullName": "Ali Valiyev",
  "phone": "+998901234567",
  "address": "Toshkent shahri"
}
```

## Mahsulotlar

| Method   | Route                             | Vazifa                             |
| -------- | --------------------------------- | ---------------------------------- |
| `GET`    | `/api/products`                   | Mahsulotlar ro‘yxati               |
| `GET`    | `/api/products/:id`               | Bitta mahsulot                     |
| `GET`    | `/api/products/barcode/:barcode`  | Shtrix-kod bilan mahsulot qidirish |
| `GET`    | `/api/products/:id/price-history` | Narx o‘zgarishlari tarixi          |
| `POST`   | `/api/products`                   | Mahsulot yaratish                  |
| `PATCH`  | `/api/products/:id`               | Mahsulotni qisman tahrirlash       |
| `PUT`    | `/api/products/:id`               | Mahsulotni to‘liq yangilash        |
| `DELETE` | `/api/products/:id`               | Mahsulotni o‘chirish               |

`name` va `price` majburiy. `description`, `barcode` va `image` ixtiyoriy.
`barcode` yagona bo‘lishi kerak. `quantity` ombor qiymati bo‘lib, savdo va
ishlab chiqarish modullari tomonidan avtomatik yangilanadi; UI uni odatiy
mahsulotni tahrirlash formasida yubormasin.

## Ishlab chiqarish

| Method   | Route                       | Vazifa                             |
| -------- | --------------------------- | ---------------------------------- |
| `GET`    | `/api/productions`          | Ishlab chiqarish yozuvlari         |
| `GET`    | `/api/productions/:id`      | Bitta yozuv                        |
| `GET`    | `/api/productions/products` | Mahsulot tanlash ro‘yxati          |
| `POST`   | `/api/productions`          | Ishlab chiqarish yozuvini yaratish |
| `PUT`    | `/api/productions/:id`      | Yozuvni tahrirlash                 |
| `DELETE` | `/api/productions/:id`      | Yozuvni o‘chirish                  |

Yaratish va tahrirlashda `productId` hamda `quantity` yuboriladi. Miqdor
kamida `0.001`, kasr qismi uch xonagacha bo‘lishi kerak. Yozuv yaratilganda
ombordagi mahsulot miqdori oshadi; o‘chirilganda shu miqdor qaytarib ayiriladi.

```json
{ "productId": 4, "quantity": 10.5 }
```

## Moliya

| Method   | Route                                    | Vazifa                     |
| -------- | ---------------------------------------- | -------------------------- |
| `GET`    | `/api/finance`                           | Moliya yozuvlari           |
| `GET`    | `/api/finance/:id`                       | Bitta yozuv                |
| `GET`    | `/api/finance/clients`                   | Mijoz tanlash ro‘yxati     |
| `GET`    | `/api/finance/clients/:clientId/balance` | Mijoz balansi              |
| `POST`   | `/api/finance`                           | Moliya yozuvi yaratish     |
| `PUT`    | `/api/finance/:id`                       | Moliya yozuvini tahrirlash |
| `DELETE` | `/api/finance/:id`                       | Moliya yozuvini o‘chirish  |

`clientId`, `direction` va `amount` majburiy. `direction` qiymati
`CLIENT_OWES_US` (mijoz bizga qarzdor) yoki `WE_OWE_CLIENT` (biz mijozga
qarzdormiz) bo‘ladi. `amount` 0 dan katta bo‘lishi kerak; `note` ixtiyoriy.

```json
{
  "clientId": 1,
  "direction": "CLIENT_OWES_US",
  "amount": 150000,
  "note": "Qarz yozuvi"
}
```

## Xodimlar

| Method   | Route                | Vazifa                    |
| -------- | -------------------- | ------------------------- |
| `GET`    | `/api/employees`     | Xodimlar ro‘yxati         |
| `GET`    | `/api/employees/:id` | Bitta xodim               |
| `POST`   | `/api/employees`     | Xodim yaratish            |
| `PATCH`  | `/api/employees/:id` | Xodimni qisman tahrirlash |
| `PUT`    | `/api/employees/:id` | Xodimni to‘liq yangilash  |
| `DELETE` | `/api/employees/:id` | Xodimni o‘chirish         |

Xodim yaratishda `fullName` va `role` majburiy. `phone` va `image` ixtiyoriy.
Telefon faqat raqamlar, bo‘sh joy, `+`, `(`, `)` va `-` belgilaridan iborat
bo‘lishi, uzunligi 7–20 belgi bo‘lishi kerak. Noma’lum qo‘shimcha maydonlar
backend tomonidan qabul qilinmaydi.

Rasm bo‘lmasa oddiy JSON yuborish mumkin:

```json
{
  "fullName": "Ali Valiyev",
  "role": "Sotuvchi",
  "phone": "+998 90 123 45 67"
}
```

Rasm bilan yuborishda `multipart/form-data` ishlating. Fayl maydoni `image`,
qolganlari `fullName`, `role`, `phone`. JPEG, PNG va WebP ruxsat etilgan,
fayl hajmi 5 MB dan oshmasligi kerak. Javobdagi `imageUrl` ni ko‘rsatish uchun
ishlating; rasm manzili `GET /api/employees/images/:filename` orqali olinadi.

### Mahsulot rasmlari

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

- Noma’lum maydon yoki noto‘g‘ri tur/format yuborilsa API `400` qaytaradi.
- Muvaffaqiyatli amal yakunlangach ma’lumotlarni sahifani to‘liq yangilamasdan yangilang.
- Yuklanish, bo‘sh holat va xatolik holatlarini barcha tegishli ekranlarda ko‘rsating.
- Savdoni o‘chirish kabi qaytarib bo‘lmaydigan amallar uchun tasdiqlash oynasidan foydalaning.
- API javobidagi validatsiya xabarlarini foydalanuvchiga tushunarli shaklda chiqaring.
