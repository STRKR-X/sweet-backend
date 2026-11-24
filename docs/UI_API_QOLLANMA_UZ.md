# Sweet System — UI uchun API qo‘llanma

## Asosiy manzil

| Muhit | Base URL |
|---|---|
| Production | `https://sweetsystem.farsoft.uz/api` |
| Lokal | `http://localhost:3010/api` |

UI faqat API Gateway (`/api`) orqali murojaat qiladi. Barcha JSON so‘rovlari uchun `Content-Type: application/json` ishlating.

## Mijozlar

| Method | Route | Vazifa |
|---|---|---|
| `GET` | `/clients` | Mijozlar ro‘yxati |
| `GET` | `/clients/:id` | Bitta mijoz |
| `POST` | `/clients` | Yaratish |
| `PATCH` / `PUT` | `/clients/:id` | Tahrirlash |
| `DELETE` | `/clients/:id` | O‘chirish |

```json
{
  "fullName": "Ali Valiyev",
  "phone": "+998901234567",
  "address": "Toshkent"
}
```

## Mahsulotlar

| Method | Route | Vazifa |
|---|---|---|
| `GET` | `/products` | Mahsulotlar ro‘yxati |
| `GET` | `/products/:id` | Bitta mahsulot |
| `POST` | `/products` | Yaratish, rasm bilan bo‘lishi mumkin |
| `PATCH` / `PUT` | `/products/:id` | Tahrirlash, rasm bilan bo‘lishi mumkin |
| `PATCH` | `/products/:id/quantity` | Qoldiqni o‘zgartirish |
| `GET` | `/products/:id/price-history` | Narx tarixi |
| `GET` | `/products/images/:filename` | Rasmni olish |
| `DELETE` | `/products/:id` | O‘chirish |

### Rasm bilan yaratish yoki tahrirlash

`POST`, `PATCH` va `PUT` da `multipart/form-data` yuboring. Fayl maydoni **`image`** deb nomlanadi.

| Maydon | Turi | Majburiyligi |
|---|---|---|
| `name` | text | Yaratishda majburiy |
| `price` | number/text | Yaratishda majburiy |
| `description` | text | Ixtiyoriy |
| `image` | fayl | Ixtiyoriy |

Qo‘llab-quvvatlanadigan rasm formatlari: JPEG, PNG, WebP. Maksimal hajm: 5 MB.

Javob namunasi:

```json
{
  "id": 1,
  "name": "Tort",
  "quantity": "12.000",
  "price": "85000.00",
  "description": "1 kg",
  "imageUrl": "/api/products/images/0f5d0eaa-0000-0000-0000-000000000000.jpg"
}
```

Frontend rasmni ko‘rsatishda domenni `imageUrl` bilan birlashtiradi:

```text
https://sweetsystem.farsoft.uz/api/products/images/...
```

Rasm o‘zgartirilsa eski fayl o‘chiriladi. `image` yuborilmasa, mavjud rasm saqlanib qoladi.

### Qoldiq

```json
PATCH /products/1/quantity
{ "delta": 2.5 }
```

`delta` musbat bo‘lsa qoldiq oshadi, manfiy bo‘lsa kamayadi. Qoldiq manfiy bo‘lishi mumkin emas.

## Ishlab chiqarish

| Method | Route | Vazifa |
|---|---|---|
| `GET` | `/productions` | Ro‘yxat |
| `GET` | `/productions/products` | Mahsulot selecti uchun |
| `POST` | `/productions` | Ishlab chiqarish yaratish |
| `PUT` | `/productions/:id` | Tahrirlash |
| `DELETE` | `/productions/:id` | O‘chirish |

```json
{ "productId": 1, "quantity": 10.5 }
```

Production yaratish mahsulot qoldig‘ini oshiradi.

## Moliya

| Method | Route | Vazifa |
|---|---|---|
| `GET` | `/finance` | Ro‘yxat |
| `GET` | `/finance/clients` | Mijozlar selecti uchun |
| `GET` | `/finance/clients/:clientId/balance` | Mijoz balansi |
| `POST` | `/finance` | Yozuv yaratish |
| `PUT` | `/finance/:id` | Tahrirlash |
| `DELETE` | `/finance/:id` | O‘chirish |

```json
{
  "clientId": 1,
  "direction": "CLIENT_OWES_US",
  "amount": 120000,
  "note": "Qarz savdo"
}
```

`direction`: `CLIENT_OWES_US` yoki `WE_OWE_CLIENT`.

## Savdolar

| Method | Route | Vazifa |
|---|---|---|
| `GET` | `/sales` | Savdolar ro‘yxati |
| `GET` | `/sales/:id` | Bitta savdo va `items`lari |
| `GET` | `/sales/clients` | Doimiy mijoz selecti uchun |
| `GET` | `/sales/products` | Mahsulot selecti uchun |
| `POST` | `/sales` | Savdo yaratish |
| `PUT` | `/sales/:id` | Savdoni tahrirlash |
| `DELETE` | `/sales/:id` | Savdoni o‘chirish |

### Doimiy mijoz bilan savdo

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

### Martalik mijoz bilan savdo

```json
{
  "clientType": "ONE_TIME",
  "clientName": "Madina Karimova",
  "clientPhone": "+998901112233",
  "items": [{ "productId": 1, "quantity": 1 }],
  "paymentStatus": "ON_CREDIT"
}
```

| Maydon | Ruxsat etilgan qiymatlar |
|---|---|
| `clientType` | `REGULAR`, `ONE_TIME` |
| `paymentStatus` | `FULLY_PAID`, `PARTIALLY_PAID`, `ON_CREDIT` |

`REGULAR` uchun `clientId` majburiy. `ONE_TIME` uchun `clientName` va `clientPhone` majburiy.

`PARTIALLY_PAID` uchun `paidAmount` majburiy; u `0` dan katta va jami summadan kichik bo‘lishi kerak. `totalAmount`, `paidAmount`, `dueAmount`, mahsulot nomi hamda narxi backendda hisoblanadi.

### Savdoni tahrirlash/o‘chirish

`PUT /sales/:id` ga `POST /sales` dagidek to‘liq body yuboring. Backend eski savdo miqdorini omborga qaytaradi, keyin yangi savdo miqdorini ayiradi.

`DELETE /sales/:id` savdoni o‘chiradi va undagi mahsulotlar miqdorini omborga qaytaradi.

## Xatoliklar

```json
{
  "statusCode": 400,
  "message": "Product quantity cannot be below zero",
  "error": "Bad Request"
}
```

Asosiy javob kodlari: `200`, `201`, `400`, `404`, `502`.
