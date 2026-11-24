# Fresh Bites Store Manager — Security Specification (`security_spec.md`)

## 1. Data Invariants & Master Source of Truth
1. **Store Manager Exclusive Access**: Only the verified store manager (`yugkavar3014@gmail.com` with `email_verified == true` or an existing document in `/admins/{uid}`) may list all store orders, view other customers' order PII, or update order status (`received` -> `preparing` -> `out_for_delivery` -> `delivered`).
2. **PII Isolation on `/orders/{orderId}`**: Order documents contain customer PII (`customerName`, `mobile`, `address`). Read (`get`/`list`) access is strictly restricted to `resource.data.customerUid == request.auth.uid` or the verified Store Manager (`isAdmin()`). Blanket `isSignedIn()` reads are forbidden.
3. **Strict Schema & Volumetric Bounds**: Every string field enforces `.size()` limits and regex guards (`isValidId`, `mobile.matches('^[0-9]+$')`). Unbounded arrays are eliminated by storing a bounded `itemsSummary` string (`size() <= 1000`).
4. **Immutable Identity & Temporal Integrity**: `orderId`, `customerUid`, and `createdAt` are immutable on update. All writes validate `createdAt == request.time` (on create) and `updatedAt == request.time` (on create and update).

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Shadow Field Injection**: Creating an order with an extra undeclared field `{"isPriority": true}` -> Rejected by `data.keys().hasOnly(...)`.
2. **Email Spoofing Attack**: Request with `request.auth.token.email == 'yugkavar3014@gmail.com'` but `email_verified == false` attempting to list `/orders` or update order status -> Rejected by `isVerifiedUser()`.
3. **Unauthorized Customer PII Scrape**: Authenticated non-manager user (`other@gmail.com`) attempting `get` or `list` on an order where `customerUid != request.auth.uid` -> Rejected by ownership/admin gate.
4. **Privilege Escalation in `/admins`**: Authenticated non-manager user attempting to create `/admins/{theirUid}` with `role: "store_manager"` -> Rejected because `isAdmin()` is required to create an admin record.
5. **Identity Spoofing on Order Create**: Authenticated user setting `customerUid` to another user's UID -> Rejected by `incoming().customerUid == request.auth.uid`.
6. **Path ID Poisoning**: Creating or getting `/orders/{orderId}` with a 500-character or special-character ID -> Rejected by `isValidId(orderId)`.
7. **Status Update by Regular Customer**: Order creator attempting to update their own order `status` to `'delivered'` -> Rejected because `allow update` requires `isAdmin()`.
8. **Immutable Field Tampering**: Store manager attempting to mutate `customerUid`, `orderId`, or `createdAt` during an order update -> Rejected by `affectedKeys().hasOnly(['status', 'updatedAt'])` and immutability checks.
9. **Client Timestamp Forgery**: Creating or updating an order with a past or future `updatedAt` timestamp instead of `request.time` -> Rejected by `incoming().updatedAt == request.time`.
10. **Value Poisoning on Status**: Store manager attempting to update `status` to `'cancelled_hack'` or a 1MB string -> Rejected by `isValidOrderRecord(incoming())` enum check.
11. **Denial-of-Wallet Oversized String**: Creating an order with a 50KB `itemsSummary` or `address` -> Rejected by `.size() <= 1000` and `.size() <= 300`.
12. **Unauthorized Order Deletion**: Any user attempting to `delete` an order document from `/orders/{orderId}` -> Rejected by `allow delete: if false`.
