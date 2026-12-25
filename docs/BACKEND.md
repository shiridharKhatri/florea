# Moving beyond this local demonstration

## Current boundaries

ProductService, WishlistService, BouquetService, CustomerService, OrderService and StorageService live in src/services/local.js. PricingService and InventoryService expose pure calculations implemented in pricing.js. RecommendationService is in recommendations.js. The Zustand shop owns UI state and writes local data through StorageService. Browser storage key florea1:shop holds JSON. IndexedDB florea-previews contains optional thumbnail blobs. The local dashboard is readable by anyone with the browser profile. There is no access control or multi-user synchronisation.

## Suggested migration

| Boundary | Future transport | Preserve |
| --- | --- | --- |
| Products | GET /v1/products and /v1/products/{slug} | Stable SKUs, dimensions, variants and asset paths |
| Inventory | GET /v1/availability and POST /v1/reservations | Per-SKU quantities, expiry and conflict responses |
| Quotes | POST /v1/quotes | Versioned design and line quantities, currency, discounts, delivery and expiry |
| Bouquet library | PUT /v1/designs/{id} | Version, exact transforms, manual locks, option IDs, revision and thumbnail |
| Preferences | GET and PATCH /v1/me, PUT /v1/me/wishlist | Consent, ownership and delete controls |
| Recommendations | POST /v1/recommendations | Preferences, exclusions, maximum charge and editable designs |
| Orders | POST /v1/orders, GET /v1/orders/{id} | Idempotency key, quote, trusted timestamps and immutable line snapshots |
| Florist | PATCH /v1/orders/{id}/status | Staff permissions, allowed state transitions, audit log and conflict control |

Introduce promise-based adapters behind the shop actions, with pending, failure, retry and reconciliation states. Retain instant local quotes for feedback. The backend must recompute prices, check inventory, verify delivery availability and validate every configuration field before creating an order. Never trust money, availability or status from local storage or a decoded link. Keep SKU references stable and use opaque, expiring tokens for private shared designs.

Add real identity and separate customer and florist authorization before sharing any remote data. Use a hosted payment provider flow with server-side verification and idempotent callbacks. Keep credentials outside the app. Protect personal data, establish retention and consent rules, and replace sample policies, demo contact links, delivery zones and stock. Refresh static catalogue pages on publication or load inventory after hydration. Rebuild SEO metadata using the deployed origin. Keep private orders outside the exported HTML.
