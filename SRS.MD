# Ms. Crumbini: software requirements specification

Version 2.0, 28 November 2026. For building a **new project from scratch** with **Next.js** in a **Turborepo**. Everything needed is in this file, apart from the brand files listed in section 2.

- **Part A** (sections 1 to 6): the storefront, its design and its wording.
- **Part B** (sections 7 to 11): pre-orders, admin, backend and delivery.
- **Appendices:** the exact stylesheets, sample catalogue and pattern art.

Build Part A first and get it approved, then Part B.

---

## 0. Instructions for whoever builds this

1. Match the appendix styles and the wording in section 5. Do not redesign or rewrite copy.
2. Use only the supplied brand art. No invented characters, stock illustration or emoji.
3. Do not invent business facts: prices, reviews, ratings, hours, lead times or food claims. Placeholders in this file stay marked as placeholders.
4. Check current official documentation for Next.js, payment and courier APIs. If a vendor API is not documented or needs credentials, build an interface with a mock and say so.
5. Run typecheck, build and a browser check at 375 px and 1280 px before calling anything done. Report what was not verified.

---

## 1. Product

**Ms. Crumbini** is a cloud-kitchen bakery in India selling cupcakes, cookies, cakes, pastries, brownies and donuts. Tagline: **Life Happens • Eat Crumbs**. There is no café.

**Pre-order only:** customers pick a delivery date and slot, and the kitchen bakes to order. There is no instant delivery.

**Audience:** ages 18 to 28, about 80% women, mostly on phones.

**Today:** staff book a Porter courier by hand for every order. Part B replaces this.

---

## 2. Brand files

| File | Use | Source |
| --- | --- | --- |
| `Logo and Pallete.ai` / `.pdf` | Logo, lettering, mascot, palette | Owner adds |
| `thank you_final.ai` / `.pdf`, `baking paper … final.pdf` | Packaging style, care rules, checkerboard | Owner adds |
| `matcha-mint.ttf` and its licence file | Heading font. **Not inside the Illustrator files** | Owner adds |

Web assets, as SVG. If the owner supplies them, use them as they are. Otherwise export them from the Illustrator files and **ask the owner to approve them**.

| Asset | Description |
| --- | --- |
| `logo.svg`, `logo-pink.svg` | Full logo (178 × 66), standard and pink |
| `wordmark.svg` | Lettering only (178 × 45), used as a mask |
| `sweet-things.svg` | "Sweet things for sweet souls" sticker (208 × 134) |
| `mascot/*.svg` | Ten single-colour expressions: `cupcake`, `grumpy`, `kiss`, `laugh`, `munch`, `shades`, `shush`, `treat`, `whisk`, `wink` (about 4:3) |
| `checker.svg` | Heart checkerboard (Appendix C) |
| `favicon.svg` | Pink `#FAD9E8` circle with the red bitten "C" |

---

## 3. Architecture

```
apps/
  web/      Next.js storefront                      port 3000   www.<domain>
  admin/    Next.js admin panel AND the backend     port 3001   admin.<domain>
packages/
  ui/       tokens, stylesheets, brand assets, shared components
  core/     types, validation, pricing, slot and order rules (no I/O)
  db/       database schema, migrations, seed (used only by apps/admin)
  config/   shared TypeScript settings
turbo.json
package.json   npm workspaces
SRS.md
```

| Concern | Choice |
| --- | --- |
| Framework | **Next.js 16**, App Router, TypeScript strict |
| Monorepo | Turborepo 2, npm workspaces, Node 24 |
| UI | React 19, **plain CSS** with tokens (no Tailwind or component kit) |
| Motion | Framer Motion |
| Cart state | Zustand, persisted in the browser |
| Fonts | `next/font/local` for Matcha Mint, `next/font/google` for Figtree |
| Validation | Zod |
| Database (Part B) | PostgreSQL (Supabase, Mumbai region), Drizzle |

Next.js rules:

- Server Components by default; Client Components only for interaction (cart, forms, filters, motion, carousel).
- Pages that show catalogue data render on the server, with `loading`, `error` (with retry) and `not-found` files.
- Set page titles and descriptions with the Metadata API. Default title: `Ms. Crumbini Bakehouse · Life Happens, Eat Crumbs`. Description: `Ms. Crumbini — a cloud kitchen baking cupcakes, cookies, cakes and croissants. Life happens. Eat crumbs.` Theme colour `#FCF7F3`, language `en`.
- The cart lives in the browser, so render the bag count only after hydration to avoid mismatches.
- In Part A the web app reads a typed data layer backed by Appendix B. In Part B only that layer changes, to call the backend. Pages never import seed data directly.

---

## 4. Design

### 4.1 Direction

**Premium with a little funk.** Calm layouts, generous space, rounded corners, playful voice. The client rejected "too funky and moving" and "too much pink". Reference they like: `https://notfar.in/`.

### 4.2 Colour

| Token | Value | Use |
| --- | --- | --- |
| `--bg` | `#fcf7f3` | Page base (warm cream) |
| `--white` | `#ffffff` | Cards |
| `--cocoa` / `--ink` | `#623932` | Text, headings, dark sections |
| `--red` | `#d12914` | Primary actions |
| `--red-dark` | `#a81f0e` | Hover, error text |
| `--pink` | `#fad9e8` | **Highlight only** |
| `--latte` | `#f4e9e2` | Soft sections |
| `--cream` | `#fffaf6` | Text on dark and red |
| `--muted` | `#7d645e` | Secondary text |

### 4.3 Type and shape

- Headings: **Matcha Mint**, weight 400. Body: **Figtree** 400 to 800, 16.5 px, line height 1.65.
- Matcha Mint has no `₹`, dashes or accented letters. Keep prices, and words such as "café", in Figtree.
- Radii 14, 20, 30, 40 px and pill. Container 1240 px with a fluid side gutter.
- Buttons are pills: outline by default, red for primary. Badges are tilted like stickers.
- Section edges: **scallop** (a bakery-box frill) and **bite** (echoes the bite in the logo's "C").

The bite divider is a 46 px strip with the lower section's colour as background and two copies of this 160 × 48 SVG filled with the upper colour, one near the left (8%) and one mirrored near the right (7%). Circles as `cx, cy, r`: (64,0,32), (94.7,4.3,9), (89.1,18.2,9), (77.6,27.9,9), (64,31,9), (50.4,27.9,9), (38.9,18.2,9), (33.3,4.3,9), (120,22,5), (133,36,3.5).

### 4.4 Imagery

- A product without a photo shows a mascot expression on a tone: `pink` (latte), `rose` (pink), `checker`, `cocoa`.
- Mascot art is drawn with a CSS mask so it takes the current text colour.
- Photo paths for the hero, photo strip and social grid are configurable; empty ones fall back to mascot art.

### 4.5 Motion

Only: one fade-and-rise (16 px) when a block first scrolls into view; photo zoom to 1.05 on card hover; one 70-second photo strip that pauses on hover; short transitions for drawer, menu, toast and cart lines. Easing `cubic-bezier(0.16, 1, 0.3, 1)`; durations 0.3 s and 0.6 s. Nothing else loops or bounces. Honour `prefers-reduced-motion`.

### 4.6 Icons and accessibility

Inline SVG icons on a 24 grid, stroke 2.4, round caps. Meet WCAG 2.1 AA: skip link to main content, visible focus ring, labelled fields, errors linked to their fields, focus trap and restore in the drawer, no sideways scroll from 320 px.

---

## 5. Storefront pages and wording

### 5.1 Shared layout

**Header** (sticky, logo centred)

- Left: Menu, Party orders, About, Contact. Right: Track order, "Order now" button, bag button with count.
- At 1100 px and below, hide Track order. At 920 px and below, links move to a menu button listing Home, Menu, Party orders, About, Contact, Track order. At 600 px and below, hide "Order now".

**Footer** (cocoa, scallop edge above; the edge's upper colour matches the section above, pink on Home)

- Newsletter: "Come back hungry!" / "New bakes and box drops, straight to your inbox." / button "Join" / success "You're on the list!" (show only after the email is really saved).
- **Shop:** Full menu, Celebration cakes, Cookie boxes, Eggless picks, Party & corporate.
- **Help:** About us, Contact us, Track an order, Your bag, email, phone.
- **Find us:** WhatsApp us, Instagram handle, "Delivering in {cities}".
- Large pink wordmark, then "© {year} Ms. Crumbini" and the tagline.

**Bag drawer:** opens from any page; title "Your bag"; lines with quantity and remove; totals; "Go to checkout", "View full bag". Empty: `grumpy`, "Your box is empty", "Let's get it shamelessly full.", "Browse the menu". Escape closes; page scroll locks.

**Toast:** "{product} added to your bag" with "View bag", about 3.6 s.

**Phone bag bar** (700 px and below): "View bag · {n} items" and subtotal. Hidden on product, bag, checkout and order pages.

**Totals:** Subtotal, Delivery ("Free" when zero), Taxes (5%), Total. Above them, while under the free-delivery amount: "Add {amount} more for free delivery" with a progress bar.

**Product card:** picture, badges (Fan fave, New, Eggless), name, short description, price, "Add" button, "Sold out today" when unavailable. Two compact columns on phones, without the description.

### 5.2 Home `/`

In order:

1. **Hero.** Eyebrow "Ms. Crumbini Bakehouse". Title "Life happens. / *Eat crumbs.*" (second line red). Lead "Cupcakes, cookies, cakes and brownies for every mood: the good days, the bad days and the 2am ones. Boxed with love by our cloud kitchen." Buttons "Explore the menu", "Meet Ms. Crumbini". Picture (`treat` on checker) with the sweet-things sticker overlapping its lower left.
2. Bite divider into **Brand story** (cocoa, `whisk` art). "Sweet things / for sweet souls". "Ms. Crumbini is the girl who believes every feeling deserves dessert. Passed the exam? Cake. Got ghosted? Brownie. Survived Monday? Honestly, make it a box." "We are a cloud kitchen, so there is no café and no queue. You order, we bake and box it, and it comes to you." Button "Find your mood".
3. Scallop, then **Categories** (cupcakes, cookies, cakes, brownies). "Signature cravings" / "What's the mood today?" / "View full menu".
4. **Carousel** of up to 8, bestsellers first. "Gone in seconds" / "The fan faves" / "See everything". Swipe on touch, arrow buttons on desktop.
5. **Photo strip** of 8 tiles.
6. **How it works.** "How it works" / "From our oven to your door". Four steps:
   - `wink`, "You pick": "Choose your treats and a delivery slot that suits you."
   - `whisk`, "We bake": "Your order goes to the kitchen and gets mixed, baked and finished."
   - `kiss`, "We box it": "Packed like a gift in our signature box, with a little note inside."
   - `shades`, "It lands": "Follow it to your door, then pretend you will share."
7. **Social card.** "Loved the dessert? Don't ghost us." / "Follow along for new drops, box reveals and behind-the-scenes crumbs." / handle. Six tiles (`laugh` rose, `munch` checker, `shades` pink, `shush` checker, `kiss` cocoa, `grumpy` checker). Three quotes, each labelled **"Sample review"**: "Packed like a gift. The little note made my whole week." / "That brownie at midnight? A love language." / "Eggless that doesn't taste like an apology." Replace with real ones before launch.
8. Bite divider into the **pink order band** with faded `treat` and `kiss` art: "Caught feelings?" / "Order another box. We won't judge, we'll just start preheating." / "Order now", "Plan a celebration" (to party orders).

### 5.3 Menu `/menu`

Page hero (latte, scallop below): "The menu" / "Pick your craving" / "For every mood, from “treat yourself” to “it's been a week”." Art `treat`. Category chips ("All treats" first), search ("Search e.g. chocolate"), "Eggless only" toggle, Sort (Featured, Price: low to high, Price: high to low). Filters live in the URL: `category`, `q`, `eggless=1`, `sort`. Empty: `grumpy`, "No crumbs match that", "Try a different search or clear your filters. There's something sweet here for you.", "Clear filters".

### 5.4 Product `/product/[slug]`

"Back to menu". Large picture beside: badges, name, description, option pills with price differences, live total, quantity (1 to 50), "Add to bag" or "Sold out today", "Weight:", "Contains:", the care card, then "You might also crave" (up to 6 from the same category or bestsellers). The buy bar sticks to the bottom on phones.

**Care card, "Sweet rules":** Warm it up: "Microwave for 10 to 15 seconds, or longer, until pleasantly warm." Keep it cool: "Store your dessert in a cool, dry place." Saving some?: "Refrigerate it, then let it come to room temperature or microwave before eating." Don't wait: "Best enjoyed within 3 to 4 days." Closing line: "Sharing with others is optional!"

### 5.5 Bag `/cart`

"Almost yours" / "Your bag". Lines and a summary with "Go to checkout" and "Keep shopping". Empty: "Your box is empty" / "Nothing in here yet. Our fan faves are a great place to start." The bag persists between visits.

### 5.6 Checkout `/checkout`

"Last step, promise" / "Checkout". Validate on blur, clear errors once fixed, autosave the draft.

| Step | Fields and error messages |
| --- | --- |
| 1 "Who's it for?" | Full name: "Add your name so we know who the crumbs are for." Mobile number (10 digits starting 6 to 9): "Enter a 10-digit mobile number, e.g. 98765 43210." Email: "Enter an email like name@example.com for your receipt." |
| 2 "Where should we bring it?" | Address (8+ characters; placeholder "Flat, building, street, landmark"): "Add a house number and street so our rider can find you." City, Pincode: "Pincodes have 6 digits." Delivery date and slot. "Note for the baker (optional)", placeholder "Write “Happy birthday Aditi” on the cake" |
| 3 "How would you like to pay?" | UPI "GPay, PhonePe, Paytm"; Card "Credit or debit"; Cash on delivery "Pay the rider". In Part A, note: "Payments run in demo mode. No real money moves until a payment gateway is connected." |

Order summary beside the form; button "Pay {total}" or "Place order · {total}"; full-screen `whisk` overlay "Preheating the oven…". Failure: "We couldn't place your order: {reason}. Your bag is saved, so please try again." Empty: "Nothing to check out yet" / "Add a treat or two to your bag first."

### 5.7 Orders `/orders` and `/orders/[id]`

List page: "Where are my crumbs?" / "Track your order"; lookup form; "Recent orders on this device"; empty "No orders yet" / "Once you order, you can follow it here from oven to doorstep." / "Place your first order".

Tracking: "Order {id}", status as title, mascot and blurb, step list, "Delivering to", "Slot", "Payment", and "What's in the box" with "Order something else". New order banner: "You've got great taste! Order confirmed. A receipt is on its way to {email}." Not found: "We can't find that order" / "Check the order ID in your confirmation email, or look through your recent orders." / "See my orders".

| Status | Label | Blurb | Art |
| --- | --- | --- | --- |
| `placed` | Order placed | We got it! Ms. Crumbini is reading your order. | `wink` |
| `baking` | In the oven | Butter is melting, sugar is caramelising. | `whisk` |
| `packed` | Boxed with love | Ribbon tied. Sticker applied. | `kiss` |
| `out_for_delivery` | On the way | Your crumbs are zooming over. | `shades` |
| `delivered` | Delivered | Life happened. Now eat crumbs. | `munch` |
| `cancelled` | Cancelled | | `grumpy` |

### 5.8 Party and corporate `/party-orders`

Page hero: "Party & corporate orders" / "Crumbs for the whole crowd" / "Big boxes and celebration cakes for your people, baked for the date you choose." / "Plan my order" (scrolls to the form). Art `laugh`.

Two cards:

- **Parties:** "Birthdays, showers, farewells, house parties and every “just because” in between." Points: A celebration cake as the centrepiece; Cupcake and donut boxes to pass around; A message on the cake.
- **Corporate:** "Team treats, client gifting, launches and office celebrations." Points: Cookie and brownie boxes for the whole team; Gift boxes for clients, with a note inside; Eggless picks for mixed crowds.

Link "Browse the menu for ideas".

Form "Tell us about it": What kind of order? (Party, Corporate); Your name; Company (optional, corporate only); Date needed (tomorrow or later); How many people?; City; "What do you have in mind? (optional)" with placeholder "Flavours, eggless needs, theme, budget". Errors: "Add your name so we know who to reply to." / "Pick the date you need the order." / "We bake to order, so choose tomorrow or later." / "Add a rough head count, e.g. 25."

Buttons "Send on WhatsApp" and "Send by email" open a ready-written message listing the fields. Note: "This opens a ready-written message. Your enquiry reaches us once you press send there." Afterwards: "Your message is ready. Press send in {WhatsApp | your email app} so it reaches us. Nothing opened? Open it here."

Side panel "How it works": Tell us the plan ("Fill in the form with your date, head count and what you have in mind."); We confirm the details ("We reply with what we can bake, the price and the delivery time."); We bake and deliver ("Once you say yes, your order goes on our baking calendar.").

### 5.9 About `/about`

Page hero: "About us" / "Meet Ms. Crumbini" / "She believes every feeling deserves dessert." Art `wink`.

- "Life happens. Eat crumbs." / "Passed the exam? Cake. Got ghosted? Brownie. Survived Monday? Honestly, make it a box. Ms. Crumbini is here for the good days, the bad days and the 2am ones." / "We bake cupcakes, cookies, cakes, pastries, brownies and donuts, then send them to your door." / "See the menu", "Say hi". Sticker beside.
- Three cards: **Baked when you order** ("You pre-order for the day you want it, and then we get the butter out."); **Kitchen to door** ("We are a cloud kitchen, so there is no café and no queue. All our fuss goes into the bake."); **Boxed like a gift** ("Every order leaves in our signature box with a little note inside.").
- The "How it works" steps, then the care card beside "Where we deliver" / "We currently deliver in {cities}." / "Planning something bigger than one box? We take party and office orders too." / "Party & corporate orders".

### 5.10 Contact `/contact`

Page hero: "Contact us" / "Come say hi" / "Message us on WhatsApp. Pick a topic and we will start the message for you." Art `kiss`.

"Chat on WhatsApp" topics, each opening `https://wa.me/<digits>?text=<encoded>`:

| Topic | Prefilled message |
| --- | --- |
| Ask about my order | Hi Ms. Crumbini! I have a question about my order. My order ID is |
| Plan a custom cake | Hi Ms. Crumbini! I would like to ask about a custom cake for |
| Party or office order | Hi Ms. Crumbini! I would like to ask about a bulk order for |
| Something else | Hi Ms. Crumbini! |

Button "Open WhatsApp". "Other ways": Phone, Email, Instagram, Delivering in, "Track an order".

### 5.11 Not found

`laugh`, "Crumbs! This page got eaten.", "Ms. Crumbini swears it wasn't her. Let's get you back to the good stuff.", "Go home", "See the menu".

---

## 6. Data and settings

All money is stored as integer **paise**; display with `en-IN` rupee format.

| Setting | Current value (placeholders) |
| --- | --- |
| Delivery fee / free above | 4900 / 99900 |
| Tax | 5% on subtotal minus discount; delivery untaxed |
| Cities | Bengaluru, Hyderabad, Pune |
| Slots | 12:00–14:00, 16:00–18:00, 19:00–21:00, each with a date |
| Phone | +91 90000 00000 |
| WhatsApp digits | 919000000000 (**fake; replace before publishing**) |
| Email | hello@miss.crumbini.example |
| Instagram | @miss.crumbini |

Product fields: id, slug, name, category, price, short and long description, rating, review count, tags, allergens, weight, bestseller, new, eggless, in stock, options (choices with a price difference), art, tone, optional photo. Ratings and counts are sample data: do not display them. The full list is in Appendix B.

---

# Part B: pre-orders, admin, backend and delivery

## 7. Backend

The backend lives in `apps/admin`: route handlers for the public API and webhooks, server actions for admin screens, and scheduled jobs. Only this app reaches the database. The storefront calls it from the server; secrets never reach a browser.

- The server calculates all prices. The browser sends only product IDs, choices, quantities, address, slot.
- Re-price the saved bag before checkout and report changes.
- Round the total to a whole rupee on the server, so shown and charged amounts match.
- Orders are opened with a long random tracking link, or order number **plus** mobile number. An order number alone reveals nothing.
- Evaluate dates and cut-offs in `Asia/Kolkata`.
- Scheduled work runs from a protected route called every minute by the host's scheduler, with job records in the database so retries are safe.
- Party enquiries and newsletter sign-ups are saved.

## 8. Admin

A hidden page is not enough: invite-only staff accounts, no sign-up, two-factor for owner and manager, role checks on every server request, rate-limited login, and an audit log.

| Area | Requirements |
| --- | --- |
| Store status | Open or closed with a message and reopen time; holiday dates. Closed blocks new orders only. The storefront shows a banner |
| Products | Create, edit, archive (never hard delete); categories, options, prices, photos, allergens, eggless, lead time, vehicle type, featured, sold out, order |
| Delivery slots | Weekly template with capacity and cut-off; per-date close, change or add |
| Zones | Pickup kitchens, pincodes, fee, free-above, minimum order |
| Orders | Live board; detail; advance status; cancel; refund; print slip |
| Kitchen list | Quantities and cake messages by date and slot |
| Delivery | Book, track, cancel, rebook; cost per order |
| Settings and staff | Business details, tax, contacts, invite and disable staff |

The **owner** can do everything. A **manager** can do all but settings and staff. **Kitchen** staff view orders, update baking and packing, book couriers and mark items sold out.

## 9. Pre-orders and payment

- A slot is offered only when the store is open, the date is not a holiday, the cut-off has not passed, the longest **lead time** in the bag fits, and capacity remains.
- Hold a slot for 15 minutes during payment, inside a transaction, so the last place is sold once.
- Status: `pending_payment → placed → baking → packed → out_for_delivery → delivered`, plus `cancelled` and `expired`.
- **Razorpay:** create the order on the server, verify the signature there, and process webhooks once each as the safety net. Idempotent order creation; expire unpaid holds; refunds from admin. Include a mock for local use.
- Cash on delivery stays **off** until the owner decides. Hide it when off.

## 10. Delivery

One interface (`quote`, `book`, `cancel`, `status`, `webhook`) with an adapter per courier.

| Stage | Behaviour |
| --- | --- |
| 1 Assisted | Admin lists due orders with copy buttons; staff book in the Porter app and paste the tracking link. **Needed for launch** |
| 2 One tap | "Book courier" shows a quote and books through an API |
| 3 Automatic | When marked packed, book at slot start minus travel time and rider buffer; alert if not packed in time |

- Never double-book: after a timeout, check with the courier before retrying.
- Verify and de-duplicate webhooks; also poll active deliveries.
- No rider in time: alert, then rebook or switch. Manual override and pause switch always.
- Send the customer the tracking link and status messages (WhatsApp and email behind interfaces).
- Products are `bike safe` or `car needed`; an order takes the strictest. Orders needing a car stay manual until an API proves it can book one.
- **Borzo** publishes a business API (`https://borzodelivery.com/in/business-api/doc`); its documentation showed motorbikes only for new orders. **Porter** says its API covers two-wheelers only; do not build against it without Porter's official contract.
- Intra-city couriers work within one city, so list only cities that have a kitchen.

## 11. Build order and acceptance

| Step | Deliver | Accept when |
| --- | --- | --- |
| 1 | Turborepo, `packages/ui`, fonts and assets | Builds; design tokens and art render |
| 2 | All Part A pages | Matches sections 4 and 5 at 375 and 1280 px; no console errors |
| 3 | Database, admin login, products, store status, slots | Owner changes appear on the storefront |
| 4 | Pre-order checkout and payments | Paid, failed, abandoned, double-submit and last-slot cases pass |
| 5 | Orders, kitchen list, assisted delivery | A full day of test orders is handled in admin |
| 6 | Courier API, then automatic dispatch | Failures tested with no double booking |

**Still needed from the owner:** real products, photos and prices; kitchen addresses and pincodes; lead times, cut-offs and capacity; which items need a car; cancellation and refund rules; real contacts; FSSAI and GST details; policy page wording; payment and courier accounts; confirmation of the font licence.

---

# Appendices

## Appendix A: stylesheets

Use these as the starting stylesheets in `packages/ui`, in this order. Class names are the contract: build markup to match them. Adjust only asset and font paths for Next.js (`../assets/brand/…`, `/fonts/matcha-mint.ttf`, and the font variables when using `next/font`).

### A.1 global.css

```css
/* ==========================================================================
   Ms. Crumbini — design tokens & base
   Cream base, cocoa for text and dark blocks, pink as a highlight, red for actions.
   ========================================================================== */
@font-face {
  font-family: 'Matcha Mint';
  src: url('/fonts/matcha-mint.ttf') format('truetype');
  font-display: swap;
}

:root {
  /* Brand */
  --cocoa: #623932;
  --red: #d12914;
  --pink: #fad9e8;
  /* Supporting */
  --ink: var(--cocoa);
  --red-dark: #a81f0e;
  --latte: #f4e9e2;
  --cream: #fffaf6;
  --white: #ffffff;
  --muted: #7d645e;
  --bg: #fcf7f3;
  --line: #62393224;
  --line-strong: #62393247;

  /* Type. Matcha Mint has no ₹ or dashes, so prices and body use Figtree. */
  --font-display: 'Matcha Mint', 'Figtree', system-ui, sans-serif;
  --font-body: 'Figtree', system-ui, -apple-system, 'Segoe UI', sans-serif;

  /* Shape */
  --r-sm: 14px;
  --r-md: 20px;
  --r-lg: 30px;
  --r-xl: 40px;
  --r-pill: 999px;

  --ease: cubic-bezier(0.16, 1, 0.3, 1);
  --t: 250ms;

  --container: 1240px;
  --gutter: clamp(18px, 4vw, 48px);
}

*,
*::before,
*::after {
  box-sizing: border-box;
}

html {
  scroll-behavior: smooth;
  -webkit-text-size-adjust: 100%;
}

body {
  margin: 0;
  background: var(--bg);
  color: var(--ink);
  font-family: var(--font-body);
  font-size: 16.5px;
  line-height: 1.65;
  -webkit-font-smoothing: antialiased;
  overflow-x: clip;
}

img,
svg {
  display: block;
  max-width: 100%;
}

a {
  color: inherit;
  text-decoration: none;
}

button {
  font: inherit;
  color: inherit;
  cursor: pointer;
}

input,
select,
textarea {
  font: inherit;
  color: inherit;
}

h1,
h2,
h3,
h4 {
  margin: 0;
  font-family: var(--font-display);
  font-weight: 400;
  line-height: 1.04;
  color: var(--heading, var(--cocoa));
  text-wrap: balance;
}

p {
  margin: 0;
}

::selection {
  background: var(--red);
  color: var(--cream);
}

:focus-visible {
  outline: 3px solid var(--red);
  outline-offset: 3px;
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}

.container {
  width: 100%;
  max-width: var(--container);
  margin-inline: auto;
  padding-inline: var(--gutter);
}

.section {
  position: relative;
  padding-block: clamp(56px, 8vw, 104px);
}

/* ---------- Headings ---------- */
.eyebrow {
  display: inline-block;
  font-size: 0.76rem;
  font-weight: 700;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: var(--cocoa);
  line-height: 1.4;
}

.section-title {
  margin-top: 10px;
  font-size: clamp(2.1rem, 4.6vw, 3.4rem);
}

.display {
  font-size: clamp(2.7rem, 7vw, 5.2rem);
  line-height: 0.98;
}

.section-head {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 16px 24px;
  margin-bottom: 36px;
}

.section-head-center {
  flex-direction: column;
  align-items: center;
  text-align: center;
}

.section-head-center p {
  max-width: 46ch;
}

.section-more {
  display: flex;
  justify-content: center;
  margin-top: 36px;
}

.text-link {
  font-weight: 700;
  color: var(--cocoa);
  text-decoration: underline;
  text-decoration-thickness: 2px;
  text-underline-offset: 5px;
}

/* ---------- Buttons ---------- */
.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  min-height: 48px;
  padding: 12px 26px;
  border: 1.5px solid var(--ink);
  border-radius: var(--r-pill);
  background: transparent;
  color: var(--ink);
  font-weight: 700;
  font-size: 0.96rem;
  line-height: 1.2;
  white-space: nowrap;
  transition: background-color var(--t), color var(--t), border-color var(--t);
}

.btn:hover {
  background: var(--ink);
  color: var(--cream);
}

.btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.btn-primary {
  background: var(--red);
  border-color: var(--red);
  color: var(--cream);
}

.btn-primary:hover {
  background: var(--red-dark);
  border-color: var(--red-dark);
}

.btn-lg {
  min-height: 56px;
  padding: 15px 32px;
  font-size: 1.02rem;
}

.btn-sm {
  min-height: 42px;
  padding: 8px 18px;
  font-size: 0.9rem;
}

.btn-block {
  width: 100%;
}

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}

.icon-btn {
  display: inline-grid;
  place-items: center;
  flex: none;
  width: 46px;
  height: 46px;
  border-radius: 50%;
  border: 1px solid var(--line-strong);
  background: transparent;
  transition: background-color var(--t), color var(--t);
}

.icon-btn:hover {
  background: var(--ink);
  color: var(--cream);
}

.icon-btn:disabled {
  opacity: 0.35;
  cursor: not-allowed;
  background: transparent;
  color: inherit;
}

/* ---------- Chips & badges ---------- */
.chip {
  display: inline-flex;
  align-items: center;
  min-height: 44px;
  padding: 8px 20px;
  border-radius: var(--r-pill);
  border: 1px solid var(--line-strong);
  background: transparent;
  font-weight: 600;
  font-size: 0.93rem;
  transition: background-color var(--t), color var(--t), border-color var(--t);
}

.chip:hover {
  background: var(--white);
}

.chip[aria-pressed='true'] {
  background: var(--ink);
  border-color: var(--ink);
  color: var(--cream);
}

/* Tilted like a sticker slapped on the box */
.badge {
  display: inline-block;
  padding: 5px 12px;
  border-radius: var(--r-pill);
  background: var(--white);
  color: var(--ink);
  border: 1px solid var(--ink);
  font-size: 0.72rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  line-height: 1.3;
  rotate: -4deg;
}

.badge-cherry {
  background: var(--red);
  border-color: var(--cream);
  color: var(--cream);
}

/* ---------- Forms ---------- */
.field {
  display: grid;
  align-content: start;
  gap: 6px;
}

.field label,
.field-label {
  font-weight: 700;
  font-size: 0.92rem;
}

.input,
.select,
.textarea {
  width: 100%;
  min-height: 50px;
  padding: 12px 18px;
  border: 1px solid var(--line-strong);
  border-radius: var(--r-sm);
  background: var(--white);
  transition: box-shadow var(--t), border-color var(--t);
}

.textarea {
  min-height: 96px;
  resize: vertical;
}

.input:focus,
.select:focus,
.textarea:focus {
  outline: none;
  border-color: var(--red);
  box-shadow: 0 0 0 4px #d1291426;
}

.field.has-error .input,
.field.has-error .select,
.field.has-error .textarea {
  border-color: var(--red);
  background: #fff1ef;
}

.field-error {
  color: var(--red-dark);
  font-size: 0.85rem;
  font-weight: 600;
}

.field-hint {
  color: var(--muted);
  font-size: 0.88rem;
}

/* ---------- Card ---------- */
.card {
  background: var(--white);
  border: 1px solid var(--line);
  border-radius: var(--r-lg);
  padding: clamp(20px, 3vw, 32px);
}

/* ---------- Brand art ---------- */
.art {
  display: block;
  width: 100%;
  aspect-ratio: 4 / 3;
  background-color: currentColor;
  -webkit-mask: var(--art) center / contain no-repeat;
  mask: var(--art) center / contain no-repeat;
}

/* A photo frame that falls back to brand art */
.shot {
  position: relative;
  display: grid;
  place-items: center;
  aspect-ratio: 1;
  border-radius: var(--r-md);
  overflow: hidden;
  isolation: isolate;
}

.shot img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.shot .art {
  width: 76%;
}

.shot-pink {
  background: var(--latte);
  color: var(--cocoa);
}

.shot-cocoa {
  background: var(--cocoa);
  color: var(--pink);
}

.shot-rose {
  background: var(--pink);
  color: var(--cocoa);
}

/* The heart checkerboard from the cake box */
.shot-checker {
  background: url('../assets/brand/checker.svg') center / 33.34%;
  color: var(--red);
}

.shot-checker:has(.art)::before {
  content: '';
  position: absolute;
  z-index: -1;
  width: 82%;
  aspect-ratio: 1;
  border-radius: 50%;
  background: var(--cream);
}

.shot-checker .art {
  width: 66%;
}

@media (prefers-reduced-motion: reduce) {
  html {
    scroll-behavior: auto;
  }
  *,
  *::before,
  *::after {
    animation-duration: 0.001ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.001ms !important;
  }
}
```

### A.2 layout.css

```css
/* ==========================================================================
   Chrome: header, footer, edges, carousel, product card, bag, toast
   ========================================================================== */
.skip-link {
  position: absolute;
  left: 16px;
  top: -70px;
  z-index: 100;
  padding: 10px 18px;
  background: var(--ink);
  color: var(--cream);
  border-radius: var(--r-pill);
  font-weight: 600;
}

.skip-link:focus {
  top: 12px;
}

/* ---------- Header: logo in the middle ---------- */
.nav {
  position: sticky;
  top: 0;
  z-index: 40;
  background: var(--bg);
  border-bottom: 1px solid var(--line);
}

.nav-inner {
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
  gap: 12px;
  min-height: 90px;
}

.nav-start {
  display: flex;
  align-items: center;
}

.nav-links {
  display: flex;
  gap: 30px;
}

.nav-link {
  padding: 6px 0;
  white-space: nowrap;
  font-weight: 600;
  font-size: 0.95rem;
  border-bottom: 2px solid transparent;
}

.nav-link:hover,
.nav-link.is-active {
  border-bottom-color: var(--red);
}

.brand img {
  width: auto;
  height: 66px;
}

.nav-actions {
  display: flex;
  justify-content: flex-end;
  align-items: center;
  gap: 12px;
}

.cart-btn {
  position: relative;
}

.cart-count {
  position: absolute;
  top: -4px;
  right: -4px;
  display: grid;
  place-items: center;
  min-width: 21px;
  height: 21px;
  padding: 0 6px;
  border-radius: var(--r-pill);
  background: var(--red);
  color: var(--cream);
  font-size: 0.72rem;
  font-weight: 700;
}

.nav-toggle {
  display: none;
}

.mobile-menu {
  position: absolute;
  inset: 100% 0 auto;
  display: grid;
  padding: 4px var(--gutter) 20px;
  background: var(--bg);
  border-bottom: 1px solid var(--line);
}

.mobile-menu a {
  padding: 13px 2px;
  font-family: var(--font-display);
  font-size: 1.7rem;
  border-bottom: 1px solid var(--line);
}

.mobile-menu a:last-child {
  border-bottom: none;
}

/* Narrower screens need tighter links to keep the logo centred. Track order stays in the footer. */
@media (max-width: 1100px) {
  .nav-links {
    gap: 18px;
  }
  .nav-track {
    display: none;
  }
}

@media (max-width: 920px) {
  .nav-links {
    display: none;
  }
  .nav-toggle {
    display: inline-grid;
  }
  .nav-inner {
    min-height: 72px;
  }
  .brand img {
    height: 50px;
  }
}

@media (max-width: 600px) {
  .nav-cta {
    display: none;
  }
}

/* ---------- Section edges ---------- */
.edge {
  position: relative;
}

.edge-scallop {
  height: 17px;
  background-image: radial-gradient(circle at 50% 0, var(--from) 15.5px, transparent 16.5px);
  background-size: 32px 17px;
  background-position: center top;
  background-repeat: repeat-x;
}

.edge-bite {
  height: 46px;
}

.edge-mark {
  position: absolute;
  top: -1px;
  left: 8%;
  fill: var(--from);
}

.edge-mark-end {
  left: auto;
  right: 7%;
  scale: -1 1;
}

/* ---------- Carousel ---------- */
.carousel-controls {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  margin-bottom: 18px;
}

.carousel-track {
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: var(--slide-w);
  gap: 20px;
  overflow-x: auto;
  scroll-snap-type: x mandatory;
  scroll-padding-inline: 4px;
  padding: 6px;
  margin-inline: -6px;
  scrollbar-width: none;
  overscroll-behavior-x: contain;
}

.carousel-track::-webkit-scrollbar {
  display: none;
}

.carousel-slide {
  display: flex;
  scroll-snap-align: start;
}

.carousel-slide > * {
  flex: 1;
  min-width: 0;
}

@media (max-width: 600px) {
  .carousel-controls {
    display: none;
  }
}

/* ---------- Product card ---------- */
.product-card {
  position: relative;
  display: flex;
  flex-direction: column;
  height: 100%;
  padding: 10px;
  background: var(--white);
  border: 1px solid var(--line);
  border-radius: var(--r-lg);
}

.product-card-media {
  position: relative;
  display: block;
  border-radius: var(--r-md);
  overflow: hidden;
}

.product-card-media .shot > * {
  transition: scale 600ms var(--ease);
}

.product-card:hover .shot > * {
  scale: 1.05;
}

.product-card-badges {
  position: absolute;
  top: 20px;
  left: 20px;
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  pointer-events: none;
}

.product-card-soldout {
  position: absolute;
  inset: auto 12px 12px;
  padding: 6px;
  border-radius: var(--r-pill);
  background: var(--ink);
  color: var(--cream);
  text-align: center;
  font-size: 0.85rem;
  font-weight: 700;
}

.product-card-body {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 6px;
  padding: 16px 8px 6px;
}

.product-card-title {
  font-family: var(--font-body);
  font-size: 1.12rem;
  font-weight: 800;
  line-height: 1.25;
}

.product-card-title a:hover {
  color: var(--red);
}

.product-card-desc {
  color: var(--muted);
  font-size: 0.93rem;
  line-height: 1.45;
}

.product-card-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-top: auto;
  padding-top: 12px;
}

.price {
  font-size: 1.2rem;
  font-weight: 800;
}

/* ---------- Stepper ---------- */
.stepper {
  display: inline-flex;
  align-items: center;
  height: 46px;
  border: 1px solid var(--line-strong);
  border-radius: var(--r-pill);
  background: var(--white);
}

.stepper button {
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  border: none;
  border-radius: 50%;
  background: transparent;
}

.stepper button:hover:not(:disabled) {
  background: var(--latte);
}

.stepper button:disabled {
  opacity: 0.35;
  cursor: not-allowed;
}

.stepper output {
  min-width: 28px;
  text-align: center;
  font-weight: 700;
}

/* ---------- Bag drawer ---------- */
.drawer-scrim {
  position: fixed;
  inset: 0;
  z-index: 60;
  background: #2e1a1699;
}

.drawer {
  position: fixed;
  inset: 0 0 0 auto;
  z-index: 61;
  display: flex;
  flex-direction: column;
  width: min(440px, 100vw);
  background: var(--bg);
}

.drawer-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 18px 24px;
  border-bottom: 1px solid var(--line);
}

.drawer-head h2 {
  font-size: 1.8rem;
}

.drawer-body {
  flex: 1;
  overflow-y: auto;
  padding: 20px 24px;
}

.drawer-foot {
  display: grid;
  gap: 12px;
  padding: 20px 24px 24px;
  background: var(--white);
  border-top: 1px solid var(--line);
}

.drawer-link {
  text-align: center;
  font-weight: 700;
  text-decoration: underline;
  text-underline-offset: 5px;
}

.drawer-empty {
  display: grid;
  flex: 1;
  place-content: center;
  justify-items: center;
  gap: 12px;
  padding: 24px;
  text-align: center;
}

.drawer-empty h3 {
  font-size: 1.8rem;
}

.drawer-empty p {
  color: var(--muted);
}

/* ---------- Bag lines & totals ---------- */
.cart-lines {
  display: grid;
  gap: 14px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.cart-line {
  display: grid;
  grid-template-columns: 72px 1fr auto;
  align-items: start;
  gap: 14px;
  padding-bottom: 14px;
  border-bottom: 1px solid var(--line);
  overflow: hidden;
}

.cart-line:last-child {
  border-bottom: none;
}

.cart-line-thumb {
  width: 72px;
  height: 72px;
  border-radius: var(--r-sm);
}

.cart-line-info {
  display: grid;
  gap: 4px;
  min-width: 0;
}

.cart-line-name {
  font-weight: 700;
  line-height: 1.3;
}

.cart-line-name:hover {
  color: var(--red);
}

.cart-line-sel {
  color: var(--muted);
  font-size: 0.86rem;
}

.cart-line-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 4px;
}

.cart-line-actions .stepper {
  height: 40px;
}

.cart-line-actions .stepper button {
  width: 38px;
  height: 38px;
}

.cart-line-price {
  font-weight: 700;
}

.link-btn {
  display: grid;
  place-items: center;
  width: 40px;
  height: 40px;
  border: none;
  border-radius: 50%;
  background: transparent;
  color: var(--muted);
}

.link-btn:hover {
  background: var(--latte);
  color: var(--red-dark);
}

.totals dl {
  display: grid;
  gap: 8px;
  margin: 0;
}

.totals dl > div {
  display: flex;
  justify-content: space-between;
  gap: 12px;
}

.totals dt {
  color: var(--muted);
}

.totals dd {
  margin: 0;
  font-weight: 700;
}

.totals .totals-grand {
  margin-top: 6px;
  padding-top: 14px;
  border-top: 1px solid var(--line-strong);
}

.totals .totals-grand dt,
.totals .totals-grand dd {
  color: var(--ink);
  font-size: 1.3rem;
  font-weight: 800;
}

.free-delivery {
  display: grid;
  gap: 8px;
  margin-bottom: 14px;
  padding: 12px 14px;
  border-radius: var(--r-sm);
  background: var(--latte);
  font-size: 0.9rem;
}

.free-delivery-bar {
  height: 5px;
  border-radius: var(--r-pill);
  background: var(--white);
  overflow: hidden;
}

.free-delivery-bar span {
  display: block;
  height: 100%;
  background: var(--red);
}

/* ---------- Toast & phone bag bar ---------- */
.toast-region {
  position: fixed;
  left: 50%;
  bottom: 20px;
  z-index: 70;
  width: min(460px, calc(100vw - 24px));
  translate: -50% 0;
  pointer-events: none;
}

.toast {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 10px 10px 12px;
  border-radius: var(--r-pill);
  background: var(--ink);
  color: var(--cream);
  font-size: 0.92rem;
  line-height: 1.35;
  pointer-events: auto;
}

.toast-icon {
  display: grid;
  flex: none;
  place-items: center;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: var(--pink);
  color: var(--ink);
}

.toast-action {
  flex: none;
  margin-left: auto;
  padding: 9px 15px;
  border: none;
  border-radius: var(--r-pill);
  background: var(--pink);
  color: var(--ink);
  font-size: 0.86rem;
  font-weight: 700;
}

.bag-bar {
  display: none;
}

@media (max-width: 700px) {
  .bag-bar {
    position: fixed;
    inset: auto 12px 12px;
    z-index: 45;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    min-height: 56px;
    padding: 10px 22px;
    border: 1.5px solid var(--cream);
    border-radius: var(--r-pill);
    background: var(--red);
    color: var(--cream);
    font-weight: 600;
  }
  .bag-bar strong {
    display: inline-flex;
    align-items: center;
    gap: 8px;
  }
  .toast-region {
    bottom: 80px;
  }
}

/* ---------- Footer ---------- */
.footer {
  --heading: var(--pink);
  background: var(--cocoa);
  color: var(--cream);
}

.footer :focus-visible {
  outline-color: var(--pink);
}

.footer .btn-primary {
  background: var(--pink);
  border-color: var(--pink);
  color: var(--cocoa);
}

.footer .btn-primary:hover {
  background: var(--cream);
  border-color: var(--cream);
}

.footer-inner {
  display: grid;
  grid-template-columns: 1.7fr 1fr 1.2fr 1fr;
  gap: 40px;
  padding-block: 48px 56px;
}

.footer-news {
  display: grid;
  align-content: start;
  gap: 12px;
}

.footer-news h2 {
  font-size: clamp(2rem, 3.4vw, 2.7rem);
}

.footer-news form {
  display: flex;
  gap: 8px;
  max-width: 400px;
}

.footer-news .input {
  min-width: 0;
  border-radius: var(--r-pill);
  background: var(--white);
  color: var(--ink);
}

.footer-joined {
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: 700;
}

.footer-col {
  display: grid;
  align-content: start;
  gap: 10px;
  min-width: 0;
  overflow-wrap: anywhere;
}

.footer-col h3 {
  margin-bottom: 6px;
  font-size: 1.35rem;
}

.footer-col a {
  width: fit-content;
  max-width: 100%;
}

.footer-col a:hover {
  text-decoration: underline;
  text-underline-offset: 4px;
}

.footer-col a.footer-whatsapp {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-weight: 700;
}

.footer-wordmark {
  width: 100%;
  aspect-ratio: 177.82 / 44.69;
  background: var(--pink);
  -webkit-mask: url('../assets/brand/wordmark.svg') center / contain no-repeat;
  mask: url('../assets/brand/wordmark.svg') center / contain no-repeat;
}

.footer-base {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 8px;
  margin-top: 28px;
  padding-block: 20px 28px;
  border-top: 1px solid #fffaf633;
  font-size: 0.86rem;
}

@media (max-width: 900px) {
  .footer-inner {
    grid-template-columns: 1fr 1fr;
    gap: 32px 20px;
  }
  .footer-news {
    grid-column: 1 / -1;
  }
}

@media (max-width: 520px) {
  .footer-inner {
    grid-template-columns: 0.8fr 1.2fr;
  }
  .footer-col a {
    font-size: 0.9rem;
  }
}

@media (max-width: 700px) {
  .footer {
    padding-bottom: 72px;
  }
}

/* ---------- Loading ---------- */
.route-loading,
.product-loading {
  min-height: 70vh;
}

.skeleton-card,
.skeleton-row {
  border-radius: var(--r-lg);
  background: var(--white);
  opacity: 0.6;
}

.skeleton-card {
  aspect-ratio: 3 / 4;
}

.skeleton-row {
  height: 84px;
}
```

### A.3 home.css

```css
/* ==========================================================================
   Homepage
   ========================================================================== */

/* ---------- Hero ---------- */
.hero {
  padding-block: clamp(32px, 6vw, 80px) clamp(24px, 4vw, 48px);
}

.hero-grid {
  display: grid;
  grid-template-columns: 1.2fr 0.8fr;
  align-items: center;
  gap: clamp(32px, 6vw, 80px);
}

.hero-copy {
  display: grid;
  justify-items: start;
  gap: 22px;
}

.hero-title {
  font-size: clamp(2.5rem, 5.9vw, 4.9rem);
  line-height: 0.95;
}

.hero-title em {
  font-style: normal;
  color: var(--red);
}

.hero-lead {
  max-width: 44ch;
  font-size: 1.12rem;
  color: var(--muted);
}

.hero-visual {
  position: relative;
  width: 100%;
  max-width: 560px;
  justify-self: end;
}

.hero-shot {
  aspect-ratio: 4 / 4.4;
  border-radius: var(--r-xl);
  border: 10px solid var(--white);
}

.shot.hero-shot .art {
  width: 82%;
}

.hero-sticker {
  position: absolute;
  left: -52px;
  bottom: -22px;
  width: 38%;
  max-width: 210px;
  rotate: -8deg;
}

@media (max-width: 860px) {
  .hero-grid {
    grid-template-columns: 1fr;
  }
  .hero-title {
    font-size: clamp(2.5rem, 11vw, 4.9rem);
  }
  .hero-visual {
    justify-self: center;
  }
  .hero-shot {
    aspect-ratio: 1;
  }
  .hero-sticker {
    left: -6px;
    bottom: -26px;
  }
}

@media (max-width: 480px) {
  .hero .actions {
    width: 100%;
  }
  .hero .actions .btn {
    flex: 1 1 100%;
  }
}

/* ---------- Brand story ---------- */
.story {
  --heading: var(--pink);
  background: var(--cocoa);
  color: var(--cream);
  scroll-margin-top: 90px;
}

.story .btn-primary {
  background: var(--pink);
  border-color: var(--pink);
  color: var(--cocoa);
}

.story .btn-primary:hover {
  background: var(--cream);
  border-color: var(--cream);
}

.story :focus-visible {
  outline-color: var(--pink);
}

.story-grid {
  display: grid;
  grid-template-columns: 1.1fr 0.9fr;
  align-items: center;
  gap: 48px;
}

.story-copy {
  display: grid;
  justify-items: start;
  gap: 20px;
}

.story-copy .display {
  font-size: clamp(2.4rem, 5.2vw, 4.3rem);
}

.story-copy p {
  max-width: 50ch;
  font-size: 1.12rem;
}

.story-art {
  width: 100%;
  max-width: 460px;
  justify-self: center;
  color: var(--pink);
}

@media (max-width: 800px) {
  .story-grid {
    grid-template-columns: 1fr;
  }
  .story-art {
    max-width: 320px;
  }
}

/* ---------- Categories ---------- */
.categories {
  padding-bottom: 0;
}

.cat-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 20px;
}

.cat-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  padding: 10px 10px 20px;
  border-radius: var(--r-lg);
  background: var(--white);
  border: 1px solid var(--line);
  text-align: center;
}

.cat-card .shot {
  width: 100%;
  margin-bottom: 12px;
}

.cat-card .shot > * {
  transition: scale 600ms var(--ease);
}

.cat-card:hover .shot > * {
  scale: 1.05;
}

.cat-name {
  font-family: var(--font-display);
  font-size: clamp(1.4rem, 2.4vw, 1.9rem);
  line-height: 1.1;
}

.cat-blurb {
  color: var(--muted);
  font-size: 0.92rem;
  line-height: 1.4;
}

@media (max-width: 800px) {
  .cat-grid {
    grid-template-columns: repeat(2, 1fr);
    gap: 12px;
  }
  .cat-card {
    padding: 8px 8px 16px;
  }
}

/* ---------- Photo strip ---------- */
.strip {
  overflow: hidden;
  padding-block: 8px;
}

.strip-track {
  display: flex;
  width: max-content;
  animation: strip 70s linear infinite;
}

.strip:hover .strip-track {
  animation-play-state: paused;
}

.strip-row {
  display: flex;
  gap: 16px;
  padding-right: 16px;
}

.strip-tile {
  flex: none;
  width: clamp(190px, 26vw, 320px);
}

@keyframes strip {
  to {
    transform: translateX(-50%);
  }
}

@media (prefers-reduced-motion: reduce) {
  .strip {
    overflow-x: auto;
  }
  .strip-track {
    animation: none;
  }
}

/* ---------- Steps ---------- */
.step-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 20px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.step {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 28px 18px;
  border: 1.5px dashed var(--line-strong);
  border-radius: var(--r-lg);
  background: var(--white);
  text-align: center;
}

.step .art {
  width: min(150px, 100%);
  margin-bottom: 8px;
  color: var(--red);
}

.step-no {
  font-size: 0.74rem;
  font-weight: 700;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: var(--cocoa);
}

.step h3 {
  font-size: 1.7rem;
}

.step p {
  color: var(--muted);
  font-size: 0.95rem;
  line-height: 1.5;
}

@media (max-width: 900px) {
  .step-grid {
    grid-template-columns: repeat(2, 1fr);
    gap: 12px;
  }
  .step {
    padding: 20px 12px;
  }
  .step h3 {
    font-size: 1.3rem;
  }
}

/* ---------- Sweet talk ---------- */
.talk {
  padding-top: 0;
}

.talk-card {
  padding: clamp(32px, 5vw, 64px) clamp(16px, 4vw, 48px);
  border-radius: var(--r-xl);
  background: var(--white);
}

.talk-card .section-title {
  max-width: 18ch;
  margin: 0;
}

.handle {
  display: inline-block;
  padding: 10px 22px;
  border-radius: var(--r-pill);
  background: var(--ink);
  color: var(--cream);
  font-weight: 700;
  rotate: -2deg;
}

.talk-grid {
  display: grid;
  grid-template-columns: repeat(6, 1fr);
  gap: 12px;
}

.talk-quotes {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 12px;
  margin: 24px 0 0;
  padding: 0;
  list-style: none;
}

.talk-quotes li {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 12px;
  padding: 22px;
  border-radius: var(--r-md);
}

.talk-quotes blockquote {
  margin: 0;
  font-size: 1.08rem;
  font-weight: 600;
  line-height: 1.45;
}

.talk-quotes span {
  color: var(--muted);
  font-size: 0.76rem;
  font-weight: 700;
  letter-spacing: 0.14em;
  text-transform: uppercase;
}

@media (max-width: 800px) {
  .talk-grid {
    grid-template-columns: repeat(3, 1fr);
    gap: 8px;
  }
  .talk-quotes {
    grid-template-columns: 1fr;
  }
}

/* ---------- Order band ---------- */
.cta-band {
  position: relative;
  overflow: hidden;
  padding-block: clamp(48px, 7vw, 96px) clamp(56px, 8vw, 112px);
  background: var(--pink);
  color: var(--ink);
}

.cta-copy {
  position: relative;
  z-index: 1;
  display: grid;
  justify-items: center;
  gap: 20px;
  text-align: center;
}

.cta-copy p {
  max-width: 40ch;
  font-size: 1.12rem;
}

.cta-copy .actions {
  justify-content: center;
}

/* Oversized, faded mascot, as on the thank-you card */
.cta-art {
  position: absolute;
  width: clamp(220px, 28vw, 400px);
  color: var(--red);
  opacity: 0.2;
  pointer-events: none;
}

.cta-art-start {
  left: -50px;
  top: -20px;
  rotate: -12deg;
}

.cta-art-end {
  right: -40px;
  bottom: -30px;
  rotate: 10deg;
}

@media (max-width: 1000px) {
  .cta-art {
    opacity: 0.1;
  }
}
```

### A.4 pages.css

```css
/* ==========================================================================
   Inner pages: menu, product, bag, checkout, orders
   ========================================================================== */
.page-hero {
  padding-block: clamp(28px, 4vw, 52px) clamp(16px, 2vw, 28px);
  background: var(--latte);
}

.page-hero-inner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
}

.art.page-hero-art {
  flex: none;
  width: clamp(104px, 20vw, 220px);
  color: var(--cocoa);
}

.page-title {
  margin: 10px 0 12px;
  font-size: clamp(2.5rem, 6vw, 4.4rem);
}

.page-lead {
  max-width: 44ch;
  font-size: 1.08rem;
  color: var(--ink);
}

.page-narrow {
  padding-block: clamp(32px, 5vw, 60px) clamp(64px, 8vw, 104px);
}

.subhead {
  margin: 44px 0 18px;
  font-size: 1.8rem;
}

/* ---------- Menu ---------- */
.menu-wrap {
  padding-block: 24px clamp(64px, 8vw, 104px);
}

.menu-toolbar {
  display: grid;
  gap: 16px;
  margin-bottom: 28px;
}

.menu-cats {
  display: flex;
  gap: 8px;
  overflow-x: auto;
  padding: 4px;
  margin-inline: -4px;
  scrollbar-width: none;
}

.menu-cats::-webkit-scrollbar {
  display: none;
}

.menu-cats .chip {
  flex: none;
}

.menu-filters {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 16px;
}

.search-field {
  position: relative;
  flex: 1 1 260px;
  max-width: 420px;
}

.search-field svg {
  position: absolute;
  left: 18px;
  top: 50%;
  translate: 0 -50%;
  pointer-events: none;
}

.search-field .input {
  padding-left: 52px;
  border-radius: var(--r-pill);
}

.sort-field {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-left: auto;
  font-weight: 700;
}

.sort-field .select {
  width: auto;
  border-radius: var(--r-pill);
}

.toggle {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  font-weight: 700;
  cursor: pointer;
}

.toggle input {
  position: absolute;
  opacity: 0;
  width: 1px;
  height: 1px;
}

.toggle-track {
  position: relative;
  width: 52px;
  height: 30px;
  border: 1px solid var(--line-strong);
  border-radius: var(--r-pill);
  background: var(--white);
  transition: background-color var(--t);
}

.toggle-track span {
  position: absolute;
  top: 4px;
  left: 4px;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background: var(--ink);
  transition: transform var(--t) var(--ease), background-color var(--t);
}

.toggle input:checked + .toggle-track {
  background: var(--red);
}

.toggle input:checked + .toggle-track span {
  background: var(--cream);
  transform: translateX(22px);
}

.toggle input:focus-visible + .toggle-track {
  outline: 3px solid var(--red);
  outline-offset: 3px;
}

.product-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 270px), 1fr));
  gap: 20px;
}

/* Two compact columns on phones */
@media (max-width: 600px) {
  .product-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 10px;
  }
  .product-grid .product-card {
    padding: 6px;
    border-radius: var(--r-md);
  }
  .product-grid .product-card .shot {
    border-radius: var(--r-sm);
  }
  .product-grid .product-card-badges {
    top: 12px;
    left: 10px;
  }
  .product-grid .product-card-badges .badge {
    padding: 3px 8px;
    font-size: 0.6rem;
  }
  .product-grid .product-card-body {
    padding: 10px 4px 4px;
  }
  .product-grid .product-card-title {
    font-size: 0.95rem;
  }
  .product-grid .product-card-desc {
    display: none;
  }
  .product-grid .product-card-foot {
    flex-wrap: wrap;
    gap: 8px;
  }
  .product-grid .product-card-foot .btn {
    width: 100%;
  }
  .sort-field {
    margin-left: 0;
  }
}

.empty-state {
  display: grid;
  justify-items: center;
  gap: 14px;
  padding-block: 48px;
  text-align: center;
}

.art.empty-art {
  width: 180px;
  color: var(--red);
}

.empty-state h2 {
  font-size: 2.1rem;
}

.empty-state p {
  max-width: 42ch;
  color: var(--muted);
}

.not-found .page-title {
  max-width: 16ch;
}

/* ---------- Product detail ---------- */
.pdp {
  padding-top: 24px;
}

.back-link {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 20px;
  font-weight: 700;
}

.back-link:hover {
  color: var(--red);
}

.pdp-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  align-items: start;
  gap: clamp(28px, 5vw, 64px);
}

.pdp-media {
  position: sticky;
  top: 114px;
  border-radius: var(--r-xl);
}

.pdp-info {
  display: grid;
  gap: 18px;
}

.pdp-badges {
  display: flex;
  gap: 8px;
}

.pdp-badges:empty {
  display: none;
}

.pdp-title {
  font-size: clamp(2.3rem, 4.8vw, 3.6rem);
}

.pdp-desc {
  font-size: 1.1rem;
  color: var(--muted);
}

.pdp-option {
  border: none;
  padding: 0;
  margin: 0;
}

.pdp-option legend {
  margin-bottom: 10px;
  padding: 0;
  font-weight: 700;
}

.pdp-choices,
.slot-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.choice {
  position: relative;
  cursor: pointer;
}

.choice input {
  position: absolute;
  inset: 0;
  opacity: 0;
  cursor: pointer;
}

.choice span {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: 46px;
  padding: 9px 20px;
  border: 1px solid var(--line-strong);
  border-radius: var(--r-pill);
  background: var(--white);
  font-weight: 600;
  transition: background-color var(--t), color var(--t);
}

.choice span small {
  opacity: 0.75;
}

.choice:hover span {
  background: var(--latte);
}

.choice input:checked + span {
  background: var(--ink);
  border-color: var(--ink);
  color: var(--cream);
}

.choice input:focus-visible + span {
  outline: 3px solid var(--red);
  outline-offset: 3px;
}

.pdp-buy {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 14px;
  padding: 16px 18px;
  border: 1px solid var(--line);
  border-radius: var(--r-lg);
  background: var(--white);
}

.pdp-price {
  min-width: 4ch;
  font-size: 1.9rem;
  font-weight: 800;
}

.pdp-add {
  flex: 1 1 200px;
}

.pdp-facts {
  display: grid;
  gap: 6px;
  margin: 0;
  padding: 0;
  list-style: none;
  color: var(--muted);
}

.pdp-facts strong {
  color: var(--ink);
}

/* Care instructions from the thank-you card */
.rules {
  display: grid;
  gap: 16px;
  padding: 26px;
  border-radius: var(--r-lg);
  background: var(--white);
  color: var(--ink);
}

.rules h2 {
  font-size: 1.9rem;
}

.rules dl {
  display: grid;
  gap: 12px;
  margin: 0;
}

.rules dt {
  font-weight: 800;
}

.rules dd {
  margin: 0;
  line-height: 1.5;
}

.rules p {
  font-family: var(--font-display);
  color: var(--red);
  font-size: 1.25rem;
}

@media (max-width: 860px) {
  .pdp-grid {
    grid-template-columns: minmax(0, 1fr);
  }
  .pdp-media {
    position: relative;
    top: 0;
    justify-self: center;
    width: 100%;
    max-width: 520px;
    aspect-ratio: 1 / 0.86;
  }
  .pdp-buy {
    position: sticky;
    bottom: 10px;
    z-index: 20;
    flex-wrap: nowrap;
    gap: 8px;
    padding: 8px;
    border-color: var(--line-strong);
    border-radius: var(--r-pill);
  }
  .pdp-price {
    padding-left: 8px;
    font-size: 1.15rem;
  }
  .pdp-buy .stepper button {
    width: 34px;
  }
  .pdp-buy .stepper output {
    min-width: 20px;
  }
  .pdp-add {
    flex: 1 1 0;
    min-width: 0;
    padding-inline: 10px;
  }
}

/* ---------- Bag / checkout split ---------- */
.split {
  display: grid;
  grid-template-columns: minmax(0, 1.5fr) minmax(0, 1fr);
  align-items: start;
  gap: 24px;
  margin-top: 20px;
}

.summary {
  position: sticky;
  top: 114px;
  display: grid;
  gap: 18px;
}

.summary-title {
  font-size: 1.7rem;
}

@media (max-width: 900px) {
  .split {
    grid-template-columns: minmax(0, 1fr);
  }
  .summary {
    position: static;
  }
}

.checkout-main {
  display: grid;
  gap: 20px;
}

.checkout-block {
  display: grid;
  gap: 18px;
  min-width: 0;
  margin: 0;
}

.checkout-legend {
  display: flex;
  align-items: center;
  gap: 12px;
  float: left;
  width: 100%;
  margin-bottom: 4px;
  padding: 0;
  font-family: var(--font-display);
  font-size: 1.6rem;
  line-height: 1.15;
}

.checkout-legend span {
  display: grid;
  flex: none;
  place-items: center;
  width: 38px;
  height: 38px;
  border-radius: 50%;
  background: var(--pink);
  color: var(--ink);
  font-family: var(--font-body);
  font-size: 1rem;
  font-weight: 800;
}

.form-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
}

.span-2 {
  grid-column: 1 / -1;
}

.pay-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 12px;
}

@media (max-width: 600px) {
  .form-grid,
  .pay-grid {
    grid-template-columns: 1fr;
  }
}

.pay-option {
  position: relative;
  cursor: pointer;
}

.pay-option input {
  position: absolute;
  inset: 0;
  opacity: 0;
  cursor: pointer;
}

.pay-option > span {
  display: grid;
  gap: 2px;
  height: 100%;
  padding: 16px 18px;
  border: 1px solid var(--line-strong);
  border-radius: var(--r-md);
  transition: background-color var(--t), border-color var(--t);
}

.pay-option small {
  color: var(--muted);
}

.pay-option input:checked + span {
  border-color: var(--ink);
  background: var(--latte);
}

.pay-option input:checked + span small {
  color: var(--ink);
}

.pay-option input:checked + span strong::after {
  content: ' ✓';
}

.pay-option input:focus-visible + span {
  outline: 3px solid var(--red);
  outline-offset: 3px;
}

.form-error {
  padding: 12px 16px;
  border: 2px solid var(--red);
  border-radius: var(--r-sm);
  background: #fff1ef;
  color: var(--red-dark);
  font-weight: 600;
}

.baking-overlay {
  position: fixed;
  inset: 0;
  z-index: 80;
  display: grid;
  place-content: center;
  justify-items: center;
  gap: 18px;
  background: var(--bg);
}

.baking-text {
  font-family: var(--font-display);
  font-size: 2rem;
}

/* ---------- Orders ---------- */
.fresh-banner {
  margin-bottom: 24px;
  padding: 16px 22px;
  border-radius: var(--r-md);
  background: var(--white);
}

.fresh-banner strong {
  display: inline-block;
  margin-right: 8px;
  line-height: 1.2;
  font-family: var(--font-display);
  font-size: 1.4rem;
  font-weight: 400;
}

.tracker {
  display: grid;
  gap: 28px;
}

.tracker-hero {
  display: flex;
  align-items: center;
  gap: 20px;
  padding: 20px;
  border-radius: var(--r-md);
  background: var(--latte);
}

.tracker-hero .art {
  flex: none;
  width: clamp(100px, 24vw, 160px);
  color: var(--red);
}

.tracker-hero p {
  font-size: 1.12rem;
  font-weight: 600;
  line-height: 1.45;
}

.tracker-steps {
  display: grid;
  margin: 0;
  padding: 0;
  list-style: none;
}

.tracker-steps li {
  position: relative;
  display: flex;
  align-items: center;
  gap: 14px;
  padding-bottom: 22px;
}

.tracker-steps li:last-child {
  padding-bottom: 0;
}

.tracker-steps li:not(:last-child)::before {
  content: '';
  position: absolute;
  left: 17px;
  top: 36px;
  bottom: 0;
  border-left: 2px dashed var(--line-strong);
}

.tracker-steps li.is-done:not(:last-child)::before {
  border-left: 2px solid var(--ink);
}

.tracker-dot {
  display: grid;
  flex: none;
  place-items: center;
  width: 36px;
  height: 36px;
  border: 1px solid var(--line-strong);
  border-radius: 50%;
  background: var(--white);
  font-size: 0.9rem;
  font-weight: 700;
}

.is-done .tracker-dot {
  border-color: var(--ink);
  background: var(--ink);
  color: var(--cream);
}

.is-current .tracker-dot {
  border-color: var(--red);
  background: var(--red);
  color: var(--cream);
  box-shadow: 0 0 0 6px #d1291426;
}

.tracker-label {
  font-weight: 700;
}

.is-current .tracker-label {
  font-family: var(--font-display);
  font-weight: 400;
  font-size: 1.4rem;
  color: var(--red);
}

.tracker-steps li:not(.is-done):not(.is-current) .tracker-label {
  color: var(--muted);
}

.order-meta {
  display: grid;
  gap: 12px;
  margin: 0;
  padding-top: 20px;
  border-top: 1px solid var(--line);
}

.order-meta dt {
  color: var(--muted);
  font-size: 0.76rem;
  font-weight: 700;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}

.order-meta dd {
  margin: 0;
  font-weight: 600;
  overflow-wrap: anywhere;
}

.lookup {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  gap: 16px;
  margin-top: 16px;
}

.lookup .field {
  flex: 1 1 240px;
}

.order-list {
  display: grid;
  gap: 12px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.order-row {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 16px 20px;
  border: 1px solid var(--line);
  border-radius: var(--r-lg);
  background: var(--white);
  transition: border-color var(--t);
}

.order-row:hover {
  border-color: var(--ink);
}

.order-row-thumbs {
  display: flex;
}

.order-row-thumbs .shot {
  width: 52px;
  border: 2px solid var(--white);
  border-radius: 50%;
}

.order-row-thumbs .shot + .shot {
  margin-left: -16px;
}

.order-row-info {
  display: grid;
  flex: 1;
  min-width: 0;
}

.order-row-info span {
  color: var(--muted);
  font-size: 0.86rem;
}

.order-row-total {
  font-weight: 800;
}

@media (max-width: 600px) {
  .order-row {
    flex-wrap: wrap;
  }
  .order-row-arrow {
    display: none;
  }
}

/* ---------- About, party orders, contact ---------- */
.about-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  align-items: center;
  gap: clamp(28px, 5vw, 64px);
}

.about-copy {
  display: grid;
  justify-items: start;
  gap: 18px;
}

.about-copy .section-title {
  margin: 0;
}

.about-sticker {
  width: min(320px, 80%);
  margin-inline: auto;
  rotate: -6deg;
}

.about-promises {
  margin-top: clamp(40px, 6vw, 72px);
}

.about-after {
  padding-top: 0;
}

.info-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 20px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.info-grid-two {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.info-grid > li {
  display: grid;
  align-content: start;
  gap: 12px;
}

.info-grid h2 {
  font-size: 2.1rem;
}

.info-grid h3 {
  font-size: 1.6rem;
}

.info-grid p {
  color: var(--muted);
}

.ticks {
  display: grid;
  gap: 8px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.ticks li {
  position: relative;
  padding-left: 24px;
}

.ticks li::before {
  content: '♥';
  position: absolute;
  left: 0;
  color: var(--red);
}

.party-jump {
  margin-top: 20px;
}

.party-enquiry {
  padding-top: 0;
  scroll-margin-top: 110px;
}

.subhead-flush {
  font-size: 1.8rem;
}

.how-list {
  display: grid;
  gap: 16px;
  margin: 0;
  padding-left: 20px;
}

.how-list li::marker {
  font-weight: 800;
}

.how-list p {
  color: var(--muted);
  font-size: 0.95rem;
}

.contact-chat {
  display: grid;
  gap: 18px;
}

.topic-list {
  display: grid;
  gap: 10px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.topic-list a {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-height: 56px;
  padding: 12px 20px;
  border: 1px solid var(--line-strong);
  border-radius: var(--r-md);
  font-weight: 700;
  transition: background-color var(--t), border-color var(--t);
}

.topic-list a:hover {
  border-color: var(--ink);
  background: var(--latte);
}

.contact-meta {
  padding-top: 0;
  border-top: none;
}

.contact-meta a:hover {
  color: var(--red);
}

@media (max-width: 800px) {
  .about-grid,
  .info-grid,
  .info-grid-two {
    grid-template-columns: minmax(0, 1fr);
  }
}
```

## Appendix B: sample catalogue

Sample data. Prices are in paise.

### B.1 catalog.ts

```ts
import type { Category, Product } from '@/types'

/**
 * Seed catalogue used by the mock catalog service.
 * Prices are in paise (₹1 = 100).
 */

export const categories: Category[] = [
  { id: 'cupcakes', name: 'Cupcakes', blurb: 'Tiny cakes, big swirls', art: 'treat', tone: 'pink' },
  { id: 'cookies', name: 'Cookies', blurb: 'Gooey middles, crisp edges', art: 'munch', tone: 'checker' },
  { id: 'cakes', name: 'Cakes', blurb: 'Layers for every life event', art: 'cupcake', tone: 'cocoa' },
  { id: 'pastries', name: 'Pastries', blurb: 'Buttery, flaky, golden', art: 'kiss', tone: 'pink' },
  { id: 'brownies', name: 'Brownies', blurb: 'Fudgy squares of joy', art: 'shades', tone: 'rose' },
  { id: 'donuts', name: 'Donuts', blurb: 'Glazed, filled & sprinkled', art: 'wink', tone: 'checker' },
]

const cakeSizes = {
  id: 'size',
  name: 'Size',
  choices: [
    { id: '500g', label: '½ kg', priceDelta: 0 },
    { id: '1kg', label: '1 kg', priceDelta: 55000 },
    { id: '2kg', label: '2 kg', priceDelta: 140000 },
  ],
}

const boxOf = (base: number) => ({
  id: 'box',
  name: 'Box',
  choices: [
    { id: '1', label: 'Single', priceDelta: 0 },
    { id: '4', label: 'Box of 4', priceDelta: base * 3 - Math.round(base * 0.3) },
    { id: '6', label: 'Box of 6', priceDelta: base * 5 - Math.round(base * 0.6) },
  ],
})

export const products: Product[] = [
  {
    id: 'p1', slug: 'strawberry-cloud-cupcake', name: 'Strawberry Cloud Cupcake', category: 'cupcakes',
    price: 12900, art: 'treat', tone: 'pink',
    shortDescription: 'Vanilla sponge, real strawberry buttercream.',
    description: 'A pillowy vanilla bean sponge crowned with a tall swirl of fresh strawberry buttercream and a glossy cherry on top. Our most-hugged cupcake.',
    rating: 4.9, reviews: 812, tags: ['fruity', 'bestseller'], allergens: ['gluten', 'dairy', 'egg'], weight: '90 g',
    isBestseller: true, inStock: true, options: [boxOf(12900)],
  },
  {
    id: 'p2', slug: 'midnight-choco-cupcake', name: 'Midnight Choco Cupcake', category: 'cupcakes',
    price: 13900, art: 'laugh', tone: 'pink',
    shortDescription: 'Dark chocolate sponge, ganache heart.',
    description: 'Deep cocoa sponge with a molten ganache centre and whipped chocolate frosting. For 2am cravings and big feelings.',
    rating: 4.8, reviews: 540, tags: ['chocolate'], allergens: ['gluten', 'dairy', 'egg'], weight: '95 g',
    inStock: true, options: [boxOf(13900)],
  },
  {
    id: 'p3', slug: 'brown-butter-choc-chip', name: 'Brown Butter Choc Chip', category: 'cookies',
    price: 9900, art: 'munch', tone: 'checker',
    shortDescription: 'Crispy edge, gooey centre, sea salt.',
    description: 'Nutty brown butter dough loaded with two kinds of chocolate and finished with flaky sea salt. Crunchy outside, gooey inside, gone in seconds.',
    rating: 4.9, reviews: 1204, tags: ['chocolate', 'bestseller'], allergens: ['gluten', 'dairy', 'egg'], weight: '110 g',
    isBestseller: true, inStock: true, options: [boxOf(9900)],
  },
  {
    id: 'p4', slug: 'red-velvet-crinkle', name: 'Red Velvet Crinkle', category: 'cookies',
    price: 9900, art: 'kiss', tone: 'rose',
    shortDescription: 'Soft crinkle cookie with cream cheese chips.',
    description: 'A soft, fudgy red velvet cookie rolled in powdered sugar and studded with tangy cream cheese chips.',
    rating: 4.7, reviews: 388, tags: ['eggless'], allergens: ['gluten', 'dairy'], weight: '100 g',
    isNew: true, isEggless: true, inStock: true, options: [boxOf(9900)],
  },
  {
    id: 'p5', slug: 'pink-party-layer-cake', name: 'Pink Party Layer Cake', category: 'cakes',
    price: 89900, art: 'cupcake', tone: 'pink',
    shortDescription: 'Raspberry, vanilla & a whole lot of sprinkles.',
    description: 'Three layers of vanilla sponge sandwiched with raspberry jam and silky buttercream, wrapped in pink and showered with sprinkles. Celebrations, sorted.',
    rating: 4.9, reviews: 302, tags: ['celebration', 'bestseller'], allergens: ['gluten', 'dairy', 'egg'], weight: '½ kg',
    isBestseller: true, inStock: true, options: [cakeSizes],
  },
  {
    id: 'p6', slug: 'biscoff-dream-cake', name: 'Biscoff Dream Cake', category: 'cakes',
    price: 99900, art: 'shades', tone: 'checker',
    shortDescription: 'Spiced cookie butter, caramel drip.',
    description: 'Brown sugar sponge layered with cookie butter mousse, finished with a caramel drip and crushed speculoos.',
    rating: 4.8, reviews: 221, tags: ['caramel', 'eggless'], allergens: ['gluten', 'dairy'], weight: '½ kg',
    isEggless: true, inStock: true, options: [cakeSizes],
  },
  {
    id: 'p7', slug: 'classic-butter-croissant', name: 'Classic Butter Croissant', category: 'pastries',
    price: 14900, art: 'wink', tone: 'pink',
    shortDescription: '72-hour laminated, 81 flaky layers.',
    description: 'Laminated over three days with cultured French-style butter for a shattering crust and honeycomb crumb.',
    rating: 4.8, reviews: 655, tags: ['breakfast', 'bestseller'], allergens: ['gluten', 'dairy'], weight: '85 g',
    isBestseller: true, inStock: true, options: [boxOf(14900)],
  },
  {
    id: 'p8', slug: 'cinnamon-swirl-roll', name: 'Cinnamon Swirl Roll', category: 'pastries',
    price: 15900, art: 'whisk', tone: 'rose',
    shortDescription: 'Brioche spiral, cream cheese glaze.',
    description: 'Soft brioche rolled with brown sugar and Ceylon cinnamon, baked golden and drowned in cream cheese glaze.',
    rating: 4.9, reviews: 498, tags: ['breakfast'], allergens: ['gluten', 'dairy', 'egg'], weight: '140 g',
    isNew: true, inStock: true, options: [boxOf(15900)],
  },
  {
    id: 'p9', slug: 'pistachio-rose-macarons', name: 'Pistachio Rose Macarons', category: 'pastries',
    price: 34900, art: 'kiss', tone: 'checker',
    shortDescription: 'Box of 6 · pistachio, rose, raspberry.',
    description: 'Crisp almond shells with chewy centres, filled with pistachio ganache, rose buttercream and raspberry jam.',
    rating: 4.7, reviews: 176, tags: ['gift', 'gluten-free'], allergens: ['nuts', 'dairy', 'egg'], weight: '6 pcs',
    inStock: true,
  },
  {
    id: 'p10', slug: 'fudge-bomb-brownie', name: 'Fudge Bomb Brownie', category: 'brownies',
    price: 11900, art: 'shades', tone: 'pink',
    shortDescription: 'Crackly top, molten fudgy core.',
    description: 'Made with 70% dark chocolate and a shocking amount of butter. Crackly top, fudgy middle, zero regrets.',
    rating: 4.9, reviews: 932, tags: ['chocolate', 'bestseller'], allergens: ['gluten', 'dairy', 'egg'], weight: '100 g',
    isBestseller: true, inStock: true, options: [boxOf(11900)],
  },
  {
    id: 'p11', slug: 'nutella-swirl-brownie', name: 'Hazelnut Swirl Brownie', category: 'brownies',
    price: 12900, art: 'munch', tone: 'pink',
    shortDescription: 'Hazelnut ribbons through dark fudge.',
    description: 'Our fudge brownie marbled with ribbons of hazelnut chocolate spread and toasted hazelnuts.',
    rating: 4.8, reviews: 410, tags: ['chocolate', 'nutty'], allergens: ['gluten', 'dairy', 'egg', 'nuts'], weight: '100 g',
    inStock: true, options: [boxOf(12900)],
  },
  {
    id: 'p12', slug: 'sprinkle-party-donut', name: 'Sprinkle Party Donut', category: 'donuts',
    price: 10900, art: 'laugh', tone: 'cocoa',
    shortDescription: 'Pink glaze, rainbow sprinkles.',
    description: 'A fluffy yeast-raised donut dipped in strawberry glaze and buried under rainbow sprinkles.',
    rating: 4.6, reviews: 287, tags: ['kids'], allergens: ['gluten', 'dairy', 'egg'], weight: '80 g',
    inStock: true, options: [boxOf(10900)],
  },
  {
    id: 'p13', slug: 'matcha-mint-donut', name: 'Matcha Mint Donut', category: 'donuts',
    price: 11900, art: 'wink', tone: 'checker',
    shortDescription: 'Ceremonial matcha glaze, white choc.',
    description: 'Yeast-raised donut glazed with ceremonial-grade matcha and a drizzle of white chocolate.',
    rating: 4.7, reviews: 143, tags: ['new'], allergens: ['gluten', 'dairy', 'egg'], weight: '80 g',
    isNew: true, inStock: false, options: [boxOf(11900)],
  },
  {
    id: 'p14', slug: 'lemon-blueberry-cupcake', name: 'Lemon Blueberry Cupcake', category: 'cupcakes',
    price: 12900, art: 'treat', tone: 'rose',
    shortDescription: 'Zesty lemon curd, blueberry frosting.',
    description: 'Lemon sponge with a hidden curd centre, topped with blueberry buttercream. Sunshine in a wrapper.',
    rating: 4.7, reviews: 201, tags: ['fruity', 'eggless'], allergens: ['gluten', 'dairy'], weight: '90 g',
    isEggless: true, inStock: true, options: [boxOf(12900)],
  },
]
```

## Appendix C: checkerboard pattern

### C.1 checker.svg

```xml
<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 96 96"><path fill="#F7EEE8" d="M0 0h96v96H0z"/><path fill="#EEDDD3" d="M48 0h48v48H48zM0 48h48v48H0z"/><path fill="#F7EEE8" d="M72 34c-9-5-12-9-12-13a6 6 0 0 1 12-2 6 6 0 0 1 12 2c0 4-3 8-12 13Z"/></svg>
```
