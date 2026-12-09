# Ms. Crumbini

Pre-order shop and kitchen admin for the Ms. Crumbini cloud kitchen. The specification is in `SRS.MD`.

**Status:** the shop, the database and a first version of the admin are built. **No payment is taken**:
every order is saved as "Unpaid (demo)". Do not publish it as a real shop yet.

## First-time setup

Needs Node 24 and a MongoDB Atlas cluster.

1. `npm install`
2. Copy `.env.example` to `.env` and fill it in. In Atlas, allow this computer's IP under
   **Network Access**.
3. `npm run db:setup` creates the indexes and loads the sample menu. It is safe to run again.
4. `npm run admin:create` creates the owner account. Run it in your own terminal: it asks for an
   email and a password (at least 12 characters). Sign in to the admin with just those two.
5. `npm run dev`, then open the shop at http://localhost:3000 and the admin at http://localhost:3001.

Running `admin:create` again for the same email resets the password and signs that account out everywhere.

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Both apps, for development |
| `npm run build` then `npm start` | Both apps, production build |
| `npm run typecheck`, `npm run test` | Type check and unit tests. Database tests use a temporary local MongoDB |
| `npm run check:browser` | After a build: browser checks of both apps on a temporary database, never the one in `.env` |
| `npm run db:local` | A throwaway MongoDB on port 27027, if you want to work without Atlas |

`dev`, `build`, `start`, `typecheck` and `test` run through Turborepo. If Windows blocks `turbo.exe`
("An Application Control policy has blocked this file"), run each app's script directly, in two
terminals:

```sh
npm run dev -w @crumbini/admin
npm run dev -w @crumbini/web
```

`check:browser` does not use Turborepo.

## Layout

| Path | Contents |
| --- | --- |
| `apps/web` | The shop. It never touches the database: its server calls the admin app |
| `apps/admin` | Staff screens and the store API |
| `packages/db` | All database code, using the official MongoDB driver |
| `packages/core` | Types, pricing, delivery, validation and order rules |
| `packages/ui` | Stylesheets, brand art, shared components |
| `packages/config` | Shared TypeScript settings |

## How delivery works

- A pincode starting `560` counts as Bengaluru. Those orders pick a date and time slot.
- Everywhere else is posted: no date or slot, and only products marked **Can be posted** can be
  ordered. All products start unmarked.
- The customer does not choose a courier. Staff pick it per order: Porter (Bengaluru only) or
  India Post (anywhere). Choosing India Post for an order with a time slot asks for confirmation.
- Booking is manual. Staff book in the Porter app or post the parcel, then paste the tracking link
  or consignment number. No courier API is connected.

## Things you can change

| What | Where |
| --- | --- |
| Products, categories, prices, photos, sold out | The admin app |
| Contacts, delivery fees, tax, slots, cash on delivery (all placeholders) | `packages/core/src/settings.ts` |
| Which pincodes count as Bengaluru | `packages/core/src/delivery.ts` |
| Sample menu loaded by `db:setup` | `packages/db/src/seed-data.ts` |
| Photos for the hero, photo strip and social grid | put files in `apps/web/public/photos`, set paths in `apps/web/lib/data/media.ts` |
| Heading font | see `packages/ui/assets/fonts/README.md` |
| Brand SVGs | `packages/ui/assets/brand`, exported by `packages/ui/scripts/export-brand.py` (needs PyMuPDF) |

## Putting it online later

1. **Database:** create a separate **Flex** cluster for production with its own database user,
   limited to reading and writing that one database. Run `npm run db:setup -- --no-seed` against it,
   add the real menu, and test a restore from a backup.
2. **Apps:** two hosting projects from this repository, `apps/web` and `apps/admin`. Give the admin
   `MONGODB_URI`, `MONGODB_DB`, `STOREFRONT_API_KEY` and `STOREFRONT_URL`; give the
   shop `STOREFRONT_API_KEY` and `ADMIN_API_URL`. Use new secrets.
3. **Atlas network access:** hosts without fixed IP addresses need `0.0.0.0/0`, so use a long,
   unique database password.
4. **Visitor limits:** the apps read the visitor's address from `x-forwarded-for`. Check that your
   host sets it, or the limits on order lookup and sign-in can be sidestepped or shared by everyone.

## Still missing before real orders

- Payments (Razorpay), including holding a slot during payment.
- Slot capacity and cut-offs, store open or closed, holidays.
- Refunds, kitchen list, printed slips.
- Staff accounts and roles, and a security audit log (each order does keep its own history).
- Email or WhatsApp messages. The order page still says a receipt is on its way, and none is sent.
- Real prices, contacts, delivery fees, FSSAI and GST details, policy pages, the Matcha Mint font.
