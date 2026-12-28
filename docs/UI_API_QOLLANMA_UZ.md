# UI API qo‘llanmasi

Ushbu hujjat UI dasturchilari uchun amaldagi barcha API imkoniyatlarini
tushuntiradi. Barcha so‘rovlar API gateway orqali `/api` prefiksi bilan
yuboriladi. Deyarli barcha so‘rovlar token talab qiladi — avval
[Kirish va ruxsatlar](#kirish-va-ruxsatlar) bo‘limini o‘qing.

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
| `PUT`    | `/api/sales/:id/returns/:returnId`     | Qaytarishni tahrirlash                        |
| `DELETE` | `/api/sales/:id/returns/:returnId`     | Qaytarishni bekor qilish                      |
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
qaytarish mahsulotni **alohida qaytaruvlar omboriga** qo‘shadi; asosiy ombor
qoldig‘i (`quantity`) oshmaydi. Asl savdodagi mahsulot miqdori va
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
    "refundedAmount": 30000,
    "items": [
      { "productId": 12, "quantity": 2, "unitPrice": 15000, "lineTotal": 30000 }
    ]
  }
}
```

`return.totalAmount` — qaytarilgan tovar summasi, `return.refundedAmount` — shundan
`paidAmount` dan ayirilgan (mijozga qaytariladigan) qismi. Nasiya savdoda
`refundedAmount` 0 bo‘ladi, faqat qarz kamayadi.

### Qaytarishni tahrirlash

`PUT /api/sales/:id/returns/:returnId`

`:returnId` — `sale.returns[].id`. `items` da qaytarishning **yangi to‘liq
tarkibini** yuboring: yuborilmagan mahsulot qaytarishdan olib tashlanadi va savdoga
qaytadi. Masalan, 2 dona o‘rniga 1 dona qaytarilgan bo‘lsa:

```json
{ "items": [{ "productId": 12, "quantity": 1 }] }
```

Mahsulot uchun eng katta miqdor — savdoda qolgan miqdor va shu qaytarishdagi
miqdor yig‘indisi. Javob (`200`) yaratishdagi kabi `sale` va `return` dan iborat.
Hamma mahsulotni olib tashlash uchun qaytarishni o‘chiring.

### Qaytarishni o‘chirish

`DELETE /api/sales/:id/returns/:returnId`

Qaytarishni bekor qiladi: mahsulot qaytaruvlar omboridan ayiriladi va savdoga
qo‘shiladi, savdo summasi, to‘lovi va qarzi qaytarishdan oldingi holatga keladi.
Javob (`200`) — yangilangan savdo.

Tavsiya etilgan UI oqimi:

1. Savdo kartasida `returns` ro‘yxatini ko‘rsating, har birida **Tahrirlash** va
   **O‘chirish** tugmalari bo‘lsin.
2. O‘chirishdan oldin tasdiqlash oynasini chiqaring.
3. So‘rov davomida tugmalarni bloklang, so‘ng savdoni javobdagi qiymatlar bilan
   yangilang.

Qaytarish xatolari:

| Status | `message`                                         | Sababi                                     |
| ------ | ------------------------------------------------- | ------------------------------------------ |
| `400`  | `Product ... does not belong to sale ...`         | Mahsulot bu savdoda yo‘q                   |
| `400`  | `Return quantity ... exceeds the remaining ...`   | Miqdor savdoda qolganidan ko‘p             |
| `400`  | `Each product can be included only once ...`      | Bitta mahsulot ikki marta yuborilgan       |
| `400`  | `Product stock quantity cannot be below zero`     | Qaytaruvlar omborida tovar yetarli emas    |
| `404`  | `Sale not found` yoki `Sale return not found`     | Savdo yoki qaytarish topilmadi             |
| `502`  | `Products service unavailable`                    | products-service ishlamayapti              |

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
  "phone": "+996555123456",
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
`barcode` yagona bo‘lishi kerak. `quantity` asosiy ombor qiymati, `returnQuantity`
esa qaytaruvlar ombori qiymati bo‘lib, backend tomonidan avtomatik yangilanadi;
UI ularni odatiy mahsulotni tahrirlash formasida yubormasin.

## Qaytaruvlar ombori

Savdodan qaytarilgan tovar asosiy omborga emas, qaytaruvlar omboriga
(`returnQuantity`) tushadi. U yerdan yaroqli tovarni asosiy omborga o‘tkazish,
yaroqsizini esa hisobdan chiqarish mumkin.

| Method | Route                                      | Vazifa                                  |
| ------ | ------------------------------------------ | --------------------------------------- |
| `GET`  | `/api/products/return-stock`               | Qaytaruvlar omborida bor mahsulotlar    |
| `GET`  | `/api/products/return-stock/movements`     | Barcha o‘tkazish va chiqarishlar tarixi |
| `GET`  | `/api/products/:id/return-stock/movements` | Bitta mahsulot tarixi                   |
| `POST` | `/api/products/:id/return-stock/transfer`  | Asosiy omborga o‘tkazish                |
| `POST` | `/api/products/:id/return-stock/write-off` | Hisobdan chiqarish                      |

`transfer` va `write-off` uchun so‘rov bir xil: `quantity` majburiy (kamida
`0.001`, uchta kasr xonasigacha), `note` ixtiyoriy (255 belgigacha).

```json
{ "quantity": 2, "note": "Muddati o‘tgan" }
```

- `transfer`: `returnQuantity` kamayadi, `quantity` shuncha oshadi.
- `write-off`: faqat `returnQuantity` kamayadi.

Javob (`201`):

```json
{
  "product": { "id": 12, "name": "Tort", "quantity": 95, "returnQuantity": 1 },
  "movement": {
    "id": 4,
    "productId": 12,
    "productName": "Tort",
    "type": "WRITE_OFF",
    "quantity": 2,
    "note": "Muddati o‘tgan",
    "createdAt": "2026-12-28T09:30:00.000Z"
  }
}
```

Tarixdagi `type`: `TRANSFER` — asosiy omborga o‘tkazilgan, `WRITE_OFF` — hisobdan
chiqarilgan. Tarix eng yangisidan boshlab qaytadi.

Muhim:

- Miqdor omborda boridan ko‘p bo‘lsa, `400 Quantity exceeds the returns stock
  (... available)` qaytadi.
- Bu amallarni bekor qilib bo‘lmaydi, shuning uchun UI tasdiqlash oynasini
  chiqarsin.
- Tovar o‘tkazilgan yoki chiqarilgandan so‘ng tegishli savdo qaytarishini
  o‘chirish yoki kamaytirish uchun omborda tovar yetmasligi mumkin. Bunda API
  `400 Product stock quantity cannot be below zero` qaytaradi.

## Ishlab chiqarish

| Method   | Route                                        | Vazifa                             |
| -------- | -------------------------------------------- | ---------------------------------- |
| `GET`    | `/api/productions`                           | Ishlab chiqarish yozuvlari         |
| `GET`    | `/api/productions/:id`                       | Bitta yozuv                        |
| `GET`    | `/api/productions/products`                  | Mahsulot tanlash ro‘yxati          |
| `GET`    | `/api/productions/products/barcode/:barcode` | Shtrix-kod bilan mahsulot qidirish |
| `POST`   | `/api/productions`                           | Ishlab chiqarish yozuvini yaratish |
| `PUT`    | `/api/productions/:id`                       | Yozuvni tahrirlash                 |
| `DELETE` | `/api/productions/:id`                       | Yozuvni o‘chirish                  |

Yaratish va tahrirlashda `productId` hamda `quantity` yuboriladi. Miqdor
kamida `0.001`, kasr qismi uch xonagacha bo‘lishi kerak. Yozuv yaratilganda
ombordagi mahsulot miqdori oshadi; o‘chirilganda shu miqdor qaytarib ayiriladi.

```json
{ "productId": 4, "quantity": 10.5 }
```

### Ishlab chiqarishda skaner ishlatish

Skaner kiritgan koddan so‘ng UI `GET /api/productions/products/barcode/:barcode`
so‘rovini yuboradi. Javobdagi `id` ni `productId` sifatida saqlang, foydalanuvchi
miqdorni kiritgach `POST /api/productions` yuboring. Kod topilmasa `404` ko‘rsating.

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

Xodim yaratishda `fullName`, `role`, `username` va `password` majburiy. `phone`
va `image` ixtiyoriy.
Telefon Qirg‘iziston raqami bo‘lishi (`+996` va 9 ta raqam) va har bir xodim uchun
yagona bo‘lishi kerak; band bo‘lsa, `400 Phone is already in use` qaytadi. Telefoni
bor xodim telefon raqami bilan ham kira oladi. Noma’lum qo‘shimcha maydonlar
backend tomonidan qabul qilinmaydi.

Rasm bo‘lmasa oddiy JSON yuborish mumkin:

```json
{
  "fullName": "Ali Valiyev",
  "role": "Sotuvchi",
  "username": "ali",
  "password": "strong-password",
  "phone": "+996555123456"
}
```

Rasm bilan yuborishda `multipart/form-data` ishlating. Fayl maydoni `image`,
qolganlari `fullName`, `role`, `username`, `password`, `phone`. JPEG, PNG va
WebP ruxsat etilgan, fayl hajmi 5 MB dan oshmasligi kerak. Javobdagi `imageUrl`
ni ko‘rsatish uchun ishlating; rasm manzili `GET /api/employees/images/:filename`
orqali olinadi.

## Kirish va ruxsatlar

| Method | Route                       | Token kerakmi? | Vazifa                            |
| ------ | --------------------------- | -------------- | --------------------------------- |
| `POST` | `/api/auth/bootstrap-admin` | Yo‘q           | Birinchi administratorni yaratish |
| `POST` | `/api/auth/login`           | Yo‘q           | Login va JWT token olish          |

`/api/auth/...` va `/api/updates/...` dan boshqa barcha so‘rovlar, jumladan
mahsulot va xodim rasmlari ham, token talab qiladi. Quyidagi misollarda server
manzili `http://localhost:3010`.

### 1. Serverni sozlash

`apps/employees-service/.env` va `apps/api-gateway/.env` fayllarida **bir xil**
`JWT_SECRET` bo‘lishi shart: birinchisi tokenni imzolaydi, ikkinchisi tekshiradi.

```text
JWT_SECRET=<uzun-tasodifiy-qiymat>
```

Tasodifiy qiymat yaratish:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

`JWT_SECRET` employees-service’da bo‘lmasa, login `500` qaytaradi. Gateway’da
bo‘lmasa yoki qiymatlar farq qilsa, tokenli so‘rovlar `401 Invalid token`
qaytaradi. O‘zgartirgandan so‘ng ikkala servisni qayta ishga tushiring.

### 2. Birinchi administratorni yaratish

#### Seed orqali (tavsiya etiladi)

Seed yashirin **tizim administratorini** yaratadi. U tizimga telefon raqami va
parol bilan kiradi, `ADMIN` huquqlariga ega, lekin “Xodimlar” sahifasida ko‘rinmaydi.

1. `apps/employees-service/.env` fayliga telefon raqami (`+996...`) va parolni
   yozing (parol 8–128 belgi):

   ```text
   ADMIN_PHONE=+996555123456
   ADMIN_PASSWORD=<kuchli-parol>
   ```

2. Loyiha ildizidan migratsiya va seedni ishga tushiring:

   ```bash
   npm --prefix apps/employees-service run migration:run -- -d src/data-source.ts
   npm --prefix apps/employees-service run seed:admin
   ```

3. employees-service’ni qayta build qiling va ishga tushiring, so‘ng shu
   telefon va parol bilan [tizimga kiring](#3-tizimga-kirish-login).

Seed muvaffaqiyatli bo‘lsa, `System administrator +996... created` (yoki
`updated`) yozuvi chiqadi. Bu yozuv chiqmasa, foydalanuvchi yaratilmagan bo‘ladi.

Seed xatolari:

| Xabar                                             | Yechimi                                                            |
| ------------------------------------------------- | ------------------------------------------------------------------ |
| `ADMIN_PHONE is required`                         | Raqam `+996` va **aniq 9 ta** raqamdan iborat bo‘lsin              |
| `ADMIN_PASSWORD is required`                      | Parol 8–128 belgi bo‘lsin; `#` bo‘lsa, parolni qo‘shtirnoqqa oling |
| `Phone ... is already used by a regular employee` | Raqam oddiy xodimda band, boshqa raqam yozing                      |
| `Property "isSystem" was not found`               | `src` ichida eski `.js` fayllar qolgan, quyidagi buyruqni bajaring |

`src` ichidagi eski kompilyatsiya qilingan fayllarni o‘chirish (Git Bash yoki
Linux), so‘ng seedni qayta ishga tushiring:

```bash
find apps/employees-service/src \( -name '*.js' -o -name '*.js.map' -o -name '*.d.ts' \) -delete
```

Muhim: `.env` git’ga tushmaydi, uni har bir serverda alohida to‘ldiring. `.env`
dagi telefon yoki parolni o‘zgartirishning o‘zi yetarli emas — ular bazaga faqat
seed ishga tushirilganda yoziladi.

Tizim administratori haqida:

- `GET /api/employees` ro‘yxatida qaytmaydi. Uning `id` si bo‘yicha ko‘rish,
  tahrirlash va o‘chirish so‘rovlari `404 Employee not found` qaytaradi.
- UI joriy foydalanuvchi ma’lumotini login javobidagi `employee` dan olsin,
  `GET /api/employees/:id` dan emas.
- Telefon yoki parolni almashtirish uchun `.env` ni o‘zgartirib, seedni qayta ishga
  tushiring: yangi foydalanuvchi yaratilmaydi, mavjudi yangilanadi.
- `ADMIN_PHONE` oddiy xodimda band bo‘lsa, seed xato beradi va hech narsani
  o‘zgartirmaydi.

#### API orqali (muqobil usul)

Bu usulda yaratilgan administrator oddiy xodim hisoblanadi va “Xodimlar”
sahifasida **ko‘rinadi**. Seed bajarilgan bo‘lsa, bu so‘rov ishlamaydi.

Bu so‘rov tizimda `ADMIN` rolli xodim yo‘q bo‘lgandagina ishlaydi. `fullName`,
`role`, `username` va `password` majburiy. `role` maydoni yuborilishi kerak, lekin
backend uni baribir `ADMIN` qilib saqlaydi.

```bash
curl -X POST http://localhost:3010/api/auth/bootstrap-admin \
  -H "Content-Type: application/json" \
  -d '{"fullName":"Bosh Administrator","role":"ADMIN","username":"admin","password":"strong-password"}'
```

Muvaffaqiyatli javob — `201` va yaratilgan xodim (parolsiz). Administrator
allaqachon mavjud bo‘lsa, `400` qaytadi:
`Administrator has already been initialized`.

### 3. Tizimga kirish (login)

Telefon raqami va parolni yuboring:

```bash
curl -X POST http://localhost:3010/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"phone":"+996555123456","password":"strong-password"}'
```

Telefon formati — `+996` va 9 ta raqam. Backend `0555 123 456`, `555123456` va
`996555123456` ko‘rinishlarini ham qabul qilib, `+996555123456` ga keltiradi.
Boshqa davlat raqamlari `400` qaytaradi. UI maydonda `+996` ni oldindan
ko‘rsatib, foydalanuvchidan qolgan 9 ta raqamni so‘rasin.

Telefoni kiritilmagan xodimlar `phone` o‘rniga `username` yuborib kirishi mumkin:
`{"username":"ali","password":"strong-password"}`.

Javob (`201`):

```json
{
  "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "employee": {
    "id": 1,
    "fullName": "System Administrator",
    "role": "ADMIN",
    "username": null,
    "phone": "+996555123456"
  }
}
```

Tizim administratorida `username` `null` bo‘ladi, oddiy xodimda `phone` `null`
bo‘lishi mumkin.

### 4. Token bilan so‘rov yuborish

`accessToken` ni saqlang va har bir himoyalangan so‘rovga header sifatida qo‘shing:

```text
Authorization: Bearer <accessToken>
```

```bash
curl http://localhost:3010/api/products \
  -H "Authorization: Bearer <accessToken>"
```

Postman’da: **Authorization** → **Type: Bearer Token** → **Token** maydoniga
`accessToken` ni joylashtiring (`Bearer` so‘zisiz). **Basic Auth** ishlamaydi:
telefon va parol faqat `POST /api/auth/login` so‘rovining JSON body qismida
yuboriladi.

JavaScript namunasi:

```js
const API_URL = 'http://localhost:3010/api';
let accessToken = null;

async function login(phone, password) {
  const response = await fetch(`${API_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ phone, password }),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message);
  accessToken = data.accessToken;
  return data.employee;
}

async function api(path, options = {}) {
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: { ...options.headers, Authorization: `Bearer ${accessToken}` },
  });
  if (response.status === 401) {
    logout();
    throw new Error('Sessiya tugadi, qaytadan kiring');
  }
  const data = await response.json();
  if (!response.ok) throw new Error(data.message);
  return data;
}

function logout() {
  accessToken = null;
  // Foydalanuvchini login sahifasiga yo‘naltiring
}

// Foydalanish
await login('+996555123456', 'strong-password');
const products = await api('/products');
```

### 5. Tizimdan chiqish (logout)

Alohida logout endpointi yo‘q. Chiqish uchun UI saqlangan tokenni o‘chiradi va
login sahifasini ochadi. Token serverda bekor qilinmaydi va muddati tugaguncha
yaroqli qoladi.

### 6. Token muddati

Token login vaqtidan boshlab **12 soat** amal qiladi. Refresh token yo‘q: muddat
tugagach `401 Token expired` qaytadi va foydalanuvchi qaytadan kirishi kerak.
Xodimning roli o‘zgartirilsa, yangi rol keyingi logindan so‘ng kuchga kiradi.

### 7. Rollar

| Amal                                               | `ADMIN` | Boshqa rollar |
| -------------------------------------------------- | ------- | ------------- |
| Xodimlarni ko‘rish                                 | Ha      | Ha            |
| Xodim yaratish, tahrirlash, o‘chirish              | Ha      | Yo‘q (`403`)  |
| Savdo, mahsulot, mijoz, ishlab chiqarish va moliya | Ha      | Ha            |

Rol aynan `ADMIN` (katta harflarda) yozilishi kerak. Yangi xodimga login berish
uchun administrator tokeni bilan `POST /api/employees` yuboring (namuna
[Xodimlar](#xodimlar) bo‘limida); xodim o‘sha `phone` (yoki `username`)
va `password` bilan kiradi.

### 8. Xatolar

| Status | `message`                                    | Sababi va yechimi                                                         |
| ------ | -------------------------------------------- | ------------------------------------------------------------------------- |
| `400`  | Validatsiya xabarlari (massiv)               | Majburiy maydon yo‘q yoki ortiqcha maydon bor                             |
| `400`  | `phone must be a valid Kyrgyzstan number...` | Telefon `+996` formatida emas                                             |
| `401`  | `Invalid phone or password`                  | Login yoki parol noto‘g‘ri                                                |
| `401`  | `Bearer token is required`                   | `Authorization` headeri yuborilmagan                                      |
| `401`  | `Invalid token`                              | Token buzilgan, Basic Auth tanlangan yoki `JWT_SECRET` qiymatlari har xil |
| `401`  | `Token expired`                              | 12 soat o‘tgan, qaytadan login qiling                                     |
| `403`  | `Administrator role is required`             | Bu amal faqat `ADMIN` uchun                                               |
| `502`  | `Authentication service unavailable`         | employees-service ishlamayapti                                            |

## Ilova yangilanishlari

| Method | Route                 | Vazifa                           |
| ------ | --------------------- | -------------------------------- |
| `GET`  | `/api/updates/latest` | Serverdagi yangilanish manifesti |
| `GET`  | `/api/updates/apk`    | Oxirgi APK fayli                 |

Mobil ilova ishga tushganda `GET /api/updates/latest` orqali manifestni oling,
`version` qiymatini ilovaning joriy versiyasi bilan solishtiring. Farq bo‘lsa UI
yangilash oynasini chiqarsin va manifestdagi `apkUrl` manzilidan APK-ni yuklasin.

Manifest namunasi:

```json
{
  "version": "1.2.0",
  "apkUrl": "/api/updates/apk",
  "releaseNotes": "Yangi funksiyalar va tuzatishlar"
}
```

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
