# MyScreener — Նախագծի ամբողջական փաստաթղթավորում

**MyScreener**-ը ինստիտուցիոնալ մակարդակի կրիպտո և ֆոնդային շուկայի **L2 order book (ստական) սքրիներ** է՝ իրական ժամանակի լիկվիդայնության պատերի (walls) հայտնաբերմամբ, սփուֆինգի վերլուծությամբ, արբիտրաժի ու դերիվատիվների մոնիթորինգով և ակնթարթային ալերտներով։

---

## 1. Ընդհանուր ճարտարապետություն

Նախագիծը կազմված է **մոնոռեպո** կառուցվածքով՝ երկու հիմնական մասից (`web/` և `server/`):

```mermaid
flowchart LR
    EX["13 բորսաների WebSocket / REST հոսքեր"] --> CM["ConnectorManager"]
    CM --> MS["Market Data & State"]
    MS --> WE["Wall Engine (L2 պատեր / սփուֆինգ)"]
    MS --> AE["Alert Engine (Կանոններ և տրիգերներ)"]
    WE --> SSE["Realtime SSE Stream"]
    AE --> SSE
    AE --> NOTIF["Telegram / Email / Webhook"]
    API["Express + Sequelize API (server/)"] <--> DB["SQLite / MySQL + Redis"]
    SSE --> WEB["React 19 + TanStack Router Frontend (web/)"]
    API <--> WEB
```

### Տեխնոլոգիական ստեք

| Շերտ | Տեխնոլոգիաներ |
| :--- | :--- |
| **Frontend (`web/`)** | React 19, TypeScript, Vite 8, TanStack Router / Start, TanStack Virtual, Tailwind CSS v4 |
| **Գրաֆիկներ և անիմացիաներ** | TradingView `lightweight-charts` v5, `motion` (Framer Motion), Three.js, Lenis smooth scroll, `lucide-react` |
| **Backend (`server/`)** | Node.js 22+, Express 4, TypeScript, `ws` (WebSocket), Zod վալիդացիա, `esbuild` bundle |
| **Տվյալների բազա և քեշ** | Sequelize ORM (SQLite / MySQL), `ioredis` (ըստ ցանկության Redis) |
| **Վճարումներ և աուդիտ** | Stripe, Binance Pay, ձեռքով QR/կտրոնի հաստատում (Admin), Audit Logs |
| **Թեստավորում** | Vitest + Testing Library (`web/`), `tsx` ինտեգրացիոն և դոմենային թեստեր (`server/`) |

---

## 2. Թղթապանակների կառուցվածքը

```text
MyScreener/
├── web/                          # Frontend հավելված (Vite + TanStack Router)
│   ├── public/                   # Բրենդի լոգոներ, favicon, 3D գլոբուսի տեքստուրաներ
│   └── src/
│       ├── routes/               # Էջերի routing (Landing, Login, Legal, _app/*)
│       ├── components/
│       │   ├── Landing/          # Լենդինգ էջի բոլոր բլոկները և 3D/scroll անիմացիաները
│       │   ├── Screener/         # Հիմնական շուկայի սքրիներ և ֆիլտրեր
│       │   ├── Walls/            # L2 պատերի մոնիթորինգ և վերլուծություն
│       │   ├── Focus/            # Առանձին զույգի խորացված դիտում (գրաֆիկ + ստական)
│       │   ├── Derivatives/      # Funding Rate, Open Interest, Arbitrage, Spikes, Whales
│       │   ├── Alerts/           # Ալերտների կանոնների ստեղծում և պատմություն
│       │   ├── Trading/          # Թրեյդինգի և օրդերների մոդուլ
│       │   ├── Watchlists/       # Անձնական ցուցակներ (Watchlists)
│       │   ├── Blacklist/        # Անտեսվող սիմվոլների ցանկ
│       │   ├── History/          # Պատերի և ազդանշանների պատմություն
│       │   ├── Billing/          # Փաթեթների և վճարումների UI
│       │   ├── Settings/         # Օգտատիրոջ և UI կարգավորումներ
│       │   ├── Profile/          # Պրոֆիլ և սեսիաներ
│       │   ├── Admin/            # Ադմինիստրատորի վահանակ
│       │   ├── layout/           # TopBar, Sidebar, RightControls, SearchBar
│       │   └── ui/               # Ընդհանուր UI կոմպոնենտներ (Modal, Select, Card, Badge...)
│       ├── i18n/                 # Երկլեզու համակարգ (EN / RU) + կոմպակտ LanguageSwitcher
│       ├── hooks/                # Custom React hooks (realtime, market, alerts, auth...)
│       ├── providers/            # AppProviders (global state + context)
│       └── lib/                  # API client մոդուլներ, formatters, audio alerts
│
├── server/                       # Backend API և իրական ժամանակի շարժիչներ
│   └── src/
│       ├── app.ts                # Express հավելվածի կոնֆիգուրացիա
│       ├── routes/               # 15 API router-ներ
│       ├── controllers/          # 16 HTTP controller-ներ
│       ├── models/               # 23 Sequelize մոդելներ
│       ├── repositories/         # 12 data-access repository-ներ
│       ├── security/             # JWT Auth, Access/RBAC, Rate Limiter, CSP, Fingerprint
│       ├── validation/           # Zod սխեմաներ
│       └── services/
│           ├── connectors/       # 13 բորսաների WebSocket կոնեկտորներ
│           ├── market-data/      # Շուկայի տվյալների ագրեգացիա
│           ├── wall-engine/      # Լիկվիդայնության պատերի և սփուֆինգի շարժիչ
│           ├── alert-engine/     # Ալերտների ստուգման շարժիչ
│           ├── realtime/         # SSE իրական ժամանակի հեռարձակում
│           ├── notifications/    # Telegram, Email, Webhook ուղարկում
│           ├── billing/          # Փաթեթներ, Stripe, Binance Pay, QR ապացույցներ
│           ├── trading/          # Բորսային հաշիվներ և օրդերների կառավարում
│           ├── auth/             # Մուտք, Google OAuth, սեսիաներ
│           └── observability/    # Մետրիկաներ և մոնիթորինգ
│
├── docs/                         # Տեխնիկական և անվտանգության փաստաթղթեր
├── scripts/                      # Build, prod start, DB backup, security audit սկրիպտներ
└── nginx/                        # Nginx reverse-proxy կոնֆիգուրացիա
```

---

## 3. Ինչ է պարունակում Լենդինգ էջը (`/`)

Լենդինգ էջը ([index.tsx](file:///Users/tigran/Desktop/Projects/MyScreener/web/src/routes/index.tsx)) կառուցված է սահուն սքրոլով (Lenis) և բաժանված է հետևյալ բլոկների․

1. **Նավիգացիա ([LandingNavbar.tsx](file:///Users/tigran/Desktop/Projects/MyScreener/web/src/components/Landing/LandingNavbar.tsx))** — Scroll-spy մենյու, կոմպակտ `EN/RU` dropdown select, մուտքի և տերմինալի կոճակներ, մոբայլ drawer։
2. **Hero բլոկ ([HeroSection.tsx](file:///Users/tigran/Desktop/Projects/MyScreener/web/src/components/Landing/HeroSection.tsx))** — Գլխավոր վերնագիր, 3D WebGL գլոբուս ([HeroGlobeCanvas.tsx](file:///Users/tigran/Desktop/Projects/MyScreener/web/src/components/Landing/HeroGlobeCanvas.tsx)) և լողացող լայվ քարտեր ([HeroFloatingCards.tsx](file:///Users/tigran/Desktop/Projects/MyScreener/web/src/components/Landing/HeroFloatingCards.tsx))։
3. **Բորսաների վազող տող ([ExchangesMarquee.tsx](file:///Users/tigran/Desktop/Projects/MyScreener/web/src/components/Landing/ExchangesMarquee.tsx))** — Աջակցվող բորսաների անվերջ հոսք։
4. **Հնարավորություններ և Տերմինալ ([PlatformFeaturesSection.tsx](file:///Users/tigran/Desktop/Projects/MyScreener/web/src/components/Landing/PlatformFeaturesSection.tsx))** — Տերմինալի ինտերակտիվ նախադիտում ([TerminalPreviewPanel.tsx](file:///Users/tigran/Desktop/Projects/MyScreener/web/src/components/Landing/TerminalPreviewPanel.tsx)), ալիքաձև կինետիկ վերնագիր և ազդանշանների խողովակաշար ([LiveSignalPipeline.tsx](file:///Users/tigran/Desktop/Projects/MyScreener/web/src/components/Landing/LiveSignalPipeline.tsx))։
5. **Գործարկում և Կրիպտո կոնստելյացիա ([NumbersSection.tsx](file:///Users/tigran/Desktop/Projects/MyScreener/web/src/components/Landing/NumbersSection.tsx))** — Մկնիկին հետևող լուսավորվող կրիպտո մեդալիոնների ցանց և սքրոլով փոխվող 3-քայլանոց գործարկման ուղեցույց (`01 → 02 → 03`)։
6. **Պորտալ և Կարծիքներ ([LabShowcaseSection.tsx](file:///Users/tigran/Desktop/Projects/MyScreener/web/src/components/Landing/LabShowcaseSection.tsx), [ReviewsSection.tsx](file:///Users/tigran/Desktop/Projects/MyScreener/web/src/components/Landing/ReviewsSection.tsx))** — Սքրոլով բացվող պորտալ-անիմացիա, CTA բլոկ և օգտատերերի կարծիքներ։
7. **Սակագներ ([PricingSection.tsx](file:///Users/tigran/Desktop/Projects/MyScreener/web/src/components/Landing/PricingSection.tsx))** — 3 փաթեթ (`Starter` \$19, `Pro Trader` \$44, `Institutional` \$89) ամսական/տարեկան (-20%) անջատիչով և տակից վերև սքրոլ-անիմացիայով։
8. **Footer ([LandingFooter.tsx](file:///Users/tigran/Desktop/Projects/MyScreener/web/src/components/Landing/LandingFooter.tsx))** — Հղումներ, իրավական էջեր (`/terms`, `/privacy`, `/cookies`, `/aup`) և կոնտակտներ։

---

## 4. Աշխատանքային տերմինալի էջերը (`web/src/routes/_app/`)

| Էջ / Route | Նկարագրություն |
| :--- | :--- |
| `/screener` | Հիմնական բազմաբորսային սքրիներ՝ զտումներով, դասավորմամբ և վիրտուալացված աղյուսակով |
| `/walls` | Իրական ժամանակի L2 լիկվիդայնության պատերի (Bid/Ask walls) և սփուֆինգի մոնիթոր |
| `/focus` | Առանձին սիմվոլի խորացված տեսք՝ մոմային գրաֆիկով (`lightweight-charts`) և ստականով |
| `/whales` | Խոշոր գործարքների և «կետերի» (Whale flow) հետևում |
| `/spikes` | Ծավալի և գնի կտրուկ թռիչքների (Volume / Price Spikes) սկաներ |
| `/funding-oi` | Ֆանդինգի տոկոսադրույքների (Funding Rate) և Open Interest-ի վերլուծություն |
| `/arbitrage` | Միջբորսային արբիտրաժի և սփրեդների մոնիթորինգ |
| `/alerts` | Ալերտների կանոնների ստեղծում (գին, պատ, ծավալ) և Telegram/Email/Webhook ծանուցումներ |
| `/watchlists` | Անհատական հետևման ցուցակների կառավարում |
| `/blacklist` | Սև ցուցակ՝ սքրիներից և ալերտներից անցանկալի զույգերը հեռացնելու համար |
| `/history` | Հայտնաբերված պատերի և ազդանշանների արխիվ |
| `/trading` | Բորսային հաշիվների կապում և օրդերների կառավարում |
| `/pricing` | Փաթեթների համեմատություն, վճարում և բաժանորդագրության կառավարում |
| `/profile` | Օգտատիրոջ պրոֆիլ, պլանի կարգավիճակ և ակտիվ սեսիաներ |
| `/settings` | UI նախընտրություններ, լեզու (`EN/RU`), ձայնային ազդանշաններ, Telegram կապ |
| `/admin` | Ադմինի վահանակ՝ օգտատերերի, բաժանորդագրությունների, վճարման ապացույցների և լոգերի կառավարում |

---

## 5. Աջակցվող բորսաների կոնեկտորներ (`server/src/services/connectors/`)

`ConnectorManager`-ում գրանցված է **13 իրական կոնեկտոր**․

- **CEX (Spot & Futures):** Binance, Bybit, OKX, MEXC, Gate.io, Bitget, KuCoin, Kraken, BingX
- **DEX / Perp DEX:** Hyperliquid, AsterDEX, Lighter
- **Ֆոնդային շուկա:** US Equities (`STOCK_EXCHANGE`)

---

## 6. Backend API և անվտանգություն (`server/src/`)

### Հիմնական API մոդուլներ (`server/src/routes/`)
- **Auth & Users:** `authRoutes`, `userRoutes`, `settingsRoutes` (JWT, Google OAuth, 7-օրյա սեսիաներ, դերեր՝ `USER`, `TRADER`, `ADMIN`)
- **Market & Screener:** `marketRoutes`, `wallRoutes`, `realtimeRoutes` (SSE հոսքեր՝ `tickers_batch`, `wall_event`, `alert_trigger`)
- **User Tools:** `watchlistRoutes`, `presetRoutes`, `blacklistRoutes`, `alertRoutes`, `telegramRoutes`, `tradingRoutes`
- **Billing & Admin:** `billingRoutes`, `adminRoutes`, `systemRoutes`

### Անվտանգության մեխանիզմներ (`server/src/security/`)
- Rate limiting և request fingerprinting
- Role-based access control (RBAC) և պլանների սահմանափակումների ստուգում
- CSP, CORS, SSRF պաշտպանություն և Zod մուտքային տվյալների վալիդացիա
- Աուդիտի լոգավորում (`AuditLog`) և HMAC-ստորագրված webhook-ներ

---

## 7. Երկլեզու համակարգ (`web/src/i18n/`)

- Ամբողջ կայքն ու տերմինալը աջակցում են **անգլերեն (`en`)** և **ռուսերեն (`ru`)** լեզուներ։
- Ընտրությունը պահպանվում է `localStorage`-ում և cookie-ում, սինխրոնացվում է բրաուզերի բոլոր tab-երի միջև։
- `LanguageSwitcher`-ը ունի 3 տեսք՝ `pill` (լենդինգ navbar-ի կոմպակտ select), `compact` (տերմինալի TopBar / Login select) և `segmented` (Settings էջ)։

---

## 8. Գործարկման հրամաններ

```bash
# Կախվածությունների տեղադրում
npm install
npm --prefix web install

# Զարգացման ռեժիմ (Development)
npm run dev:api              # Backend API (port 3002)
npm --prefix web run dev     # Frontend Vite dev server

# Արտադրական build և գործարկում (Production)
npm run build:all            # esbuild (server) + vite build (web)
npm run start:all            # Միասին գործարկում է API + Web

# Ստուգում և թեստեր
npm --prefix web run lint    # TypeScript ստուգում (web)
npm --prefix web run test    # Vitest թեստեր (web)
npm test                     # Server թեստեր
```

---

## 9. Լրացուցիչ փաստաթղթեր `docs/` թղթապանակում

- [ARCHITECTURE.md](file:///Users/tigran/Desktop/Projects/MyScreener/docs/ARCHITECTURE.md) — Համակարգի խորացված ճարտարապետություն
- [API.md](file:///Users/tigran/Desktop/Projects/MyScreener/docs/API.md) — API endpoint-ների տեղեկատու
- [DEPLOYMENT.md](file:///Users/tigran/Desktop/Projects/MyScreener/docs/DEPLOYMENT.md) — Սերվերում տեղակայման ուղեցույց
- [BACKUP_RESTORE.md](file:///Users/tigran/Desktop/Projects/MyScreener/docs/BACKUP_RESTORE.md) — Բազայի պահուստավորում և վերականգնում
- [SECURITY_CHECKLIST.md](file:///Users/tigran/Desktop/Projects/MyScreener/SECURITY_CHECKLIST.md) — Անվտանգության ստուգացանկ
