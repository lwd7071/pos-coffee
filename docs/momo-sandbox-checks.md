# MoMo Sandbox Verification Checklist

This document provides a manual verification checklist to ensure MoMo AIO and QuickPay payments are safe before moving to production credentials.

## Prerequisites
- A MoMo Sandbox account (`MOMO_PARTNER_CODE`, `MOMO_ACCESS_KEY`, `MOMO_SECRET_KEY`)
- `MOMO_IPN_URL` exposed via a public tunnel (e.g., ngrok) so MoMo can reach your local server.

## 1. AIO Payment Flow
- [ ] **Create AIO Payment**: Submit an order online. Verify that the user is redirected to a MoMo Sandbox payment page.
- [ ] **Database Log**: Check `payment_transactions` table to ensure an `OUTBOUND` record was created for the `/create` endpoint with `resultCode: 0`.
- [ ] **Complete Payment**: Use the MoMo sandbox mobile app to scan and pay.
- [ ] **IPN Callback**: Ensure your local server receives a POST to `/momo/ipn`.
- [ ] **Database Update**: Verify that the `payment_transactions` table has an `INBOUND` record, and that its `processedAt` field is populated.
- [ ] **Business State**: Verify the `orders` table shows `status: COMPLETED`. Check `cash_transactions` for the income entry, and `ingredients` for stock deduction.

## 2. In-Store QuickPay Flow
- [ ] **Generate Payment Code**: Use the MoMo sandbox mobile app to generate a payment code for testing.
- [ ] **Submit QuickPay**: Submit the payment code via the POS interface to the `/momo/quickpay` endpoint.
- [ ] **Database Log**: Check `payment_transactions` table to ensure an `OUTBOUND` record was created for the `/pay` endpoint with `resultCode: 0`.
- [ ] **Immediate Completion**: Ensure the backend responds with success and the order immediately transitions to `COMPLETED`.
- [ ] **IPN Callback (Race Condition)**: MoMo will subsequently send an IPN callback. Ensure the IPN handler returns idempotently without creating duplicate stock deductions or cash transactions.

## 3. Failure & Edge Cases
- [ ] **Invalid Signature**: Send a manual POST to `/momo/ipn` with an invalid signature. Ensure `signatureValid: false` is logged in `payment_transactions` and the order remains `PENDING`.
- [ ] **Duplicate IPN**: Resend the same successful IPN payload to `/momo/ipn`. Ensure the system skips processing (returns 204 without side effects).
- [ ] **Insufficient Funds (QuickPay)**: Use a sandbox test card that triggers an error. Ensure the QuickPay endpoint returns an error, the `OUTBOUND` transaction logs the non-zero `resultCode`, and the order remains `PENDING`.
