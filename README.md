# DroploPay Node.js SDK

Accept **bKash, Nagad, Rocket, Upay, bank transfer** and more in your Node.js app with [DroploPay](https://droplopay.com). Zero dependencies, TypeScript types included.

Requires **Node.js 18+**.

## Installation
```bash
npm install github:droplopay/droplopay-node
```

## Setup
```js
const DroploPay = require('droplopay');

const dp = new DroploPay({
  baseUrl: process.env.DROPLOPAY_BASE_URL, // https://yourname.droplo.online
  apiKey: process.env.DROPLOPAY_API_KEY,
});
```

## Express example
```js
const express = require('express');
const DroploPay = require('droplopay');

const app = express();
app.use(express.json());
const dp = new DroploPay({ baseUrl: process.env.DROPLOPAY_BASE_URL, apiKey: process.env.DROPLOPAY_API_KEY });

// 1. Create a payment
app.post('/pay/:orderId', async (req, res) => {
  const order = await Orders.find(req.params.orderId);
  const charge = await dp.createCharge({
    full_name: order.name,
    email: order.email,
    amount: order.total,
    metadata: { order_id: order.id },
    redirect_url: 'https://yoursite.com/droplopay/return',
    cancel_url: 'https://yoursite.com/checkout',
    webhook_url: 'https://yoursite.com/droplopay/webhook',
    return_type: 'GET',
  });
  res.redirect(charge.payment_url);
});

// 2. Verify (return page + webhook)
async function confirm(invoiceId) {
  if (!invoiceId) return false;
  const p = await dp.verifyPayment(invoiceId);
  if (p.status !== 'COMPLETED') return false;
  const order = await Orders.find(p.metadata.order_id);
  if (!order || Number(p.amount) + 0.01 < Number(order.total)) return false;
  if (!order.paid) await Orders.markPaid(order.id, p.transaction_id);
  return true;
}

app.get('/droplopay/return', async (req, res) => {
  const ok = await confirm(DroploPay.invoiceIdFrom(req));
  res.redirect(ok ? '/thank-you' : '/checkout?payment=failed');
});

app.post('/droplopay/webhook', async (req, res) => {
  const ok = await confirm(DroploPay.invoiceIdFrom(req));
  res.status(ok ? 200 : 400).send(ok ? 'OK' : 'Invalid');
});

app.listen(3000);
```

> ⚠️ Always call `verifyPayment()`. Never mark an order as paid just because someone opened your return URL.

## Methods
| Method | Description |
|---|---|
| `createCharge(data)` | Creates a payment, returns `payment_url` |
| `verifyPayment(invoiceId)` | Returns status, amount, method, transaction ID, metadata |
| `isPaid(invoiceId)` | `true` only if COMPLETED |
| `DroploPay.invoiceIdFrom(req)` | Reads `invoice_id` from query or JSON body |

Errors throw `DroploPayError` with `.status` and `.response`.

## TypeScript
```ts
import DroploPay from 'droplopay';
```

## Support
- 💬 Discord: https://discord.gg/kB5eECvszk
- 🌐 Website: https://droplopay.com

## License
MIT
