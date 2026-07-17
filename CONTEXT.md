# POS System Domain

The core point-of-sale and online ordering system for managing orders, inventory, and payments in a single coffee shop or bakery.

## Language

**Order**:
A customer's request to purchase a set of products, either `ONLINE` (for delivery/pickup) or `IN_STORE` (at the counter).
_Avoid_: Cart, Bill

**PaymentTransaction**:
A raw log of a payment gateway's request or webhook (IPN) payload used for idempotency, debugging, and reconciliation.
_Avoid_: Payment History

**AIO Payment**:
An online payment method where the customer is redirected to MoMo's gateway (All-In-One) to complete the transaction.
_Avoid_: Web Payment, Redirect Payment

**QuickPay**:
An in-store payment method where the cashier scans a dynamic barcode (Payment Code) generated on the customer's MoMo app.
_Avoid_: POS Scan, Barcode Payment
