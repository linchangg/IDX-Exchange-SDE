# IDX Exchange 

Browse, filter, and sort over 50,000 real estate properties with IDX! 

![IDX Exchange homepage](docs/homepage.png)

## What's in this README

- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [Scripts](#scripts)
- [API Reference](#api-reference)
- [Database Schema](#database-schema)

## Tech Stack

<table>
  <thead><tr><th>Layer</th><th>Tool</th><th>Version</th></tr></thead>
  <tbody>
    <tr><td><b>Runtime</b></td><td>Node.js</td><td>22.x (developed on 22.19.0)</td></tr>
    <tr><td><b>Package manager</b></td><td>npm</td><td>10.x (10.9.3)</td></tr>
    <tr><td><b>Database</b></td><td>MySQL</td><td>8.4 (developed against MySQL 8 in Docker)</td></tr>
    <tr><td rowspan="6"><b>Backend</b></td><td>Express</td><td>5.2.1</td></tr>
    <tr><td>mysql2 (promise pool)</td><td>3.24.5</td></tr>
    <tr><td>cors</td><td>2.8.6</td></tr>
    <tr><td>dotenv</td><td>18.0.6</td></tr>
    <tr><td>nodemon (dev)</td><td>1.14.10</td></tr>
    <tr><td><code>node --test</code> (built-in test runner)</td><td>Node 22</td></tr>
    <tr><td rowspan="4"><b>Frontend</b></td><td>React / React DOM</td><td>19.3.1</td></tr>
    <tr><td>React Router (<code>react-router-dom</code>)</td><td>7.18.5</td></tr>
    <tr><td>Vite</td><td>8.3.5</td></tr>
    <tr><td>@vitejs/plugin-react</td><td>6.1.2</td></tr>
    <tr><td rowspan="4"><b>Frontend testing</b></td><td>Vitest</td><td>5.1.2</td></tr>
    <tr><td>@vitest/coverage-v8</td><td>5.1.2</td></tr>
    <tr><td>Testing Library (react / user-event)</td><td>16.3.3 / 14.6.8</td></tr>
    <tr><td>jsdom</td><td>29.1.1</td></tr>
    <tr><td><b>Linting</b></td><td>Oxlint</td><td>1.89.0</td></tr>
    <tr><td><b>External</b></td><td>Google Maps Embed API</td><td>—</td></tr>
  </tbody>
</table>

Versions are the ones currently installed (see each `package-lock.json`). Note: the original data dump was exported from MariaDB 10.2.44.

## Project Structure

```
IDX/
├── backend/                 Express API
│   ├── index.js             App setup, request logging, /api/health
│   ├── database.js          mysql2 connection pool (reads .env)
│   ├── routes/properties.js /api/properties endpoints + validation
│   ├── sql/                 Optional performance indexes
│   └── test/                node:test API tests (DB is mocked)
├── frontend/                React + Vite SPA
│   ├── src/api/client.js    Fetch wrapper for the API
│   ├── src/components/      Cards, filters, pagination, gallery, map
│   ├── src/pages/           Property detail page
│   └── test/                Vitest unit and component tests
├── docs/homepage.png        Homepage screenshot
├── rets_property.sql        Properties stored in relational database
└── rets_openhouse.sql       Open houses stored in relational database
```

## Getting Started

### 1. Prerequisites

- Node.js 22+ and npm
- Running MySQL 8 server
- Google Maps API key with the Maps Embed API enabled (optiona)

### 2. Create the database and load the data

The data dumps `rets_property.sql` and `rets_openhouse.sql` are not in git.

Start MySQL if not running:

```bash
docker run -d --name idx-mysql -p 3306:3306 -e MYSQL_ROOT_PASSWORD=changeme -e MYSQL_DATABASE=idx mysql:8
```

Import both dumps (the property dump is large, so allow a few minutes):

```bash
mysql -h 127.0.0.1 -u root -p idx < rets_property.sql
```

```bash
mysql -h 127.0.0.1 -u root -p idx < rets_openhouse.sql
```

Then add the optional filter/sort indexes (price, beds, baths):

```bash
mysql -h 127.0.0.1 -u root -p idx < backend/sql/property-filter-indexes.sql
```

### 3. Configure the backend

Create `backend/.env` (see [Environment variables](#environment-variables)):

```
DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=root
DB_PASSWORD=changeme
DB_NAME=idx
```

### 4. Configure the frontend

Create `frontend/.env`:

```
REACT_APP_GOOGLE_MAPS_API_KEY=your-key-here
```

Restrict the key in Google Cloud Console to the Maps Embed API and your allowed referrers (include `http://localhost:3000/*`). The key is visible in browser requests, so never commit `.env`.

### 5. Install and run

Open two terminals:

```bash
cd backend && npm install && npm run dev
```

```bash
cd frontend && npm install && npm run dev
```

- Frontend: http://localhost:3000 (Vite, `strictPort`, so it fails if 3000 is taken)
- Backend: http://localhost:5000 (override with `PORT`)

Vite proxies `/api/*` to `http://localhost:5000`, so the frontend needs no API URL configuration in development. Check the backend is connected to the DB:

```bash
curl http://localhost:5000/api/health
```

## Environment variables

| File | Variable | Default | Purpose |
| --- | --- | --- | --- |
| `backend/.env` | `DB_HOST` | `localhost` | MySQL host |
| | `DB_PORT` | `3306` | MySQL port |
| | `DB_USER` | — | MySQL user |
| | `DB_PASSWORD` | — | MySQL password |
| | `DB_NAME` | — | Database name |
| | `PORT` | `5000` | API port |
| `frontend/.env` | `REACT_APP_GOOGLE_MAPS_API_KEY` | — | Google Maps Embed API key (exposed to the browser; Vite `envPrefix` includes `REACT_APP_` and `VITE_`) |

## Scripts

Backend (`cd backend`):

| Command | Function |
| --- | --- |
| `npm start` | Run the API with Node |
| `npm run dev` | Run the API with nodemon (auto-restart) |
| `npm test` | Run API tests (`node --test`; database calls are mocked, no DB needed) |

Frontend (`cd frontend`):

| Command | Function |
| --- | --- |
| `npm run dev` | Vite dev server on port 3000 |
| `npm run build` | Production build to `frontend/dist` |
| `npm run preview` | Serve the production build locally |
| `npm run lint` | Lint with Oxlint |
| `npm test` | Run Vitest once |
| `npm run test:coverage` | Run Vitest with V8 coverage |

## API Reference

Base URL (dev): `http://localhost:5000`. All responses are JSON. Errors have the shape `{ "error": "message" }`. There is no authentication. Each request is logged to stdout as one JSON line (method, URL, status, duration).

### `GET /api/health`

Checks that the API can reach the database.

```bash
curl http://localhost:5000/api/health
```

```json
{ "status": "ok", "database": "connected" }
```

Returns `503` with `{ "status": "error", "database": "disconnected" }` if the DB query fails.

### `GET /api/properties`

Paginated, filterable, sortable list of properties. Each result is a full `rets_property` row (see [schema](#database-schema)).

| Query parameter | Type | Description |
| --- | --- | --- |
| `city` | string, ≤ 50 chars | Exact match on `L_City` |
| `zipcode` | string, ≤ 20 chars | Exact match on `L_Zip` |
| `minPrice` | integer | `L_SystemPrice >= minPrice` |
| `maxPrice` | integer | `L_SystemPrice <= maxPrice` (must be ≥ `minPrice`) |
| `beds` | integer | Minimum bedrooms (`L_Keyword2 >=`) |
| `baths` | number, 1 decimal max, ≤ 999.9 | Minimum bathrooms (`LM_Dec_3 >=`) |
| `limit` | integer 1–100 | Page size. Default `20` |
| `offset` | integer ≥ 0 | Rows to skip. Default `0` |
| `sortBy` | `L_SystemPrice`, `OnMarketDate`, `LM_Int2_3`, or `L_Keyword2` | Sort column (price, listing date, square feet, beds). Ties break on `id` |
| `sortOrder` | `ASC` or `DESC` | Default `ASC`. Requires `sortBy` |

Unknown parameters are rejected with `400`. Without `sortBy`, results are ordered by `id`.

Example request:

```bash
curl 'http://localhost:5000/api/properties?city=Irvine&beds=3&minPrice=500000&sortBy=L_SystemPrice&sortOrder=DESC&limit=2'
```

Example response (one result shown, long fields and most columns truncated):

```json
{
  "total": 723,
  "limit": 2,
  "offset": 0,
  "results": [
    {
      "id": 255393,
      "L_ListingID": "1171972504",
      "L_DisplayId": "1171972504",
      "L_Address": "76 Golden Eagle",
      "L_City": "Irvine",
      "L_State": "CA",
      "L_Zip": "92603",
      "L_Status": "Active",
      "L_Keyword2": 6,
      "LM_Dec_3": "10.0",
      "L_SystemPrice": 33500000,
      "LM_Int2_3": 13046,
      "YearBuilt": 2004,
      "LMD_MP_Latitude": "33.619683000000000",
      "LMD_MP_Longitude": "-117.792198000000000",
      "L_Photos": "[\"https://...\"]",
      "OnMarketDate": "2026-06-01T07:00:00.000Z"
    }
  ]
}
```

`total` is the count matching the filters (ignoring `limit`/`offset`); the example `total` above is for `city=Irvine` alone. `L_Photos` is a JSON-encoded array of image URLs stored as a string. Decimal columns (`LM_Dec_3`, latitude/longitude) are returned as strings.

Errors (`400`): `Unknown query parameter: foo`, `limit must be a whole number between 1 and 100`, `minPrice must be less than or equal to maxPrice`, `sortOrder requires sortBy`, and similar validation messages. `500`: `{ "error": "Unable to fetch properties" }`.

### `GET /api/properties/:id`

Returns a single property (full `rets_property` row) by `L_ListingID`. `:id` may contain only letters, numbers, hyphens, and underscores (max 50 characters).

```bash
curl http://localhost:5000/api/properties/1171972504
```

```json
{
  "id": 255393,
  "L_ListingID": "1171972504",
  "L_Address": "76 Golden Eagle",
  "L_City": "Irvine",
  "L_SystemPrice": 33500000,
  "...": "all other rets_property columns"
}
```

| Status | Body |
| --- | --- |
| `400` | `{ "error": "Listing ID must contain only letters, numbers, hyphens, or underscores and be at most 50 characters" }` |
| `404` | `{ "error": "Property not found for listing ID 999" }` |
| `500` | `{ "error": "Unable to fetch property" }` |

### `GET /api/properties/:id/openhouses`

Returns the open-house events for a listing as an array, ordered by date then start time. Each element is the parsed upstream MLS record stored in `rets_openhouse.all_data`. A listing with no open houses returns `[]`; an unknown listing returns `404`.

```bash
curl http://localhost:5000/api/properties/1190952876/openhouses
```

```json
[
  {
    "OpenHouseStatus": "Active",
    "OpenHouseType": "Public",
    "OpenHouseStartTime": "2026-09-27T13:30:00.000-07:00",
    "OpenHouseEndTime": "2026-09-27T15:30:00.000-07:00",
    "StandardStatus": "ComingSoon",
    "OriginatingSystemName": "CRMLS",
    "...": "other upstream fields"
  }
]
```

| Status | Body |
| --- | --- |
| `400` | Invalid listing ID (same message as above) |
| `404` | `{ "error": "Property not found for listing ID 999" }` |
| `500` | `{ "error": "Unable to fetch open houses" }` |

## Database Schema

Two tables hold the MLS data (originally exported from a MariaDB database named `boxgra5_cali`). Column names follow RETS field codes, so the key ones are listed below with their meaning. The `COMMENT` on each column in the dump gives the human-readable name.

### `rets_property` (InnoDB, utf8mb4)

One row per listing, with about 125 columns. Key columns:

| Column | Type | Meaning |
| --- | --- | --- |
| `id` | int, **primary key** | Internal row ID; default sort order |
| `L_ListingID` | varchar(255) | MLS system ID. Public identifier used by the API (`:id`). Indexed |
| `L_DisplayId` | varchar(255) | MLS number shown to users. Indexed |
| `L_Address`, `L_AddressStreet` | varchar | Full and street-only address |
| `L_City`, `L_State`, `L_Zip` | varchar | Location. `L_City` and `L_Zip` are indexed and used for filtering |
| `L_Class`, `L_Type_` | varchar | Property class (e.g. Residential) and type (e.g. SingleFamilyResidence). `L_Type_` is indexed |
| `L_Status` | varchar | Listing status (e.g. Active) |
| `L_SystemPrice` | int | Search/list price. Filter and sort column |
| `L_Keyword2` | int | Number of bedrooms. Filter and sort column |
| `LM_Dec_3` | decimal(4,1) | Number of bathrooms |
| `LM_Int2_3` | int | Approximate finished square footage. Sort column |
| `OnMarketDate`, `ListingContractDate` | datetime / date | When the listing went live. `OnMarketDate` is a sort column |
| `LMD_MP_Latitude`, `LMD_MP_Longitude` | decimal | Geocoordinates |
| `L_Photos` | longtext | JSON array of photo URLs (served from the MLS media API) |
| `PhotoCount` | int | Number of photos |
| `L_Remarks` | mediumtext | Listing description. Full-text indexed (`ft_remarks`) |
| `YearBuilt`, `DaysOnMarket`, `AssociationFee`, `StoriesTotal`, `LotSizeSquareFeet` | various | Additional property details |
| `LA1_UserFirstName`, `LA1_UserLastName`, `LO1_OrganizationName` | varchar | Listing agent and office |
| `ModificationTimestamp`, `up_date` | datetime / timestamp | Last MLS modification, and last local update |

Indexes: primary key on `id`; `idx_L_ListingID`, `idx_L_City`, `idx_L_Zip`, `idx_L_DisplayId`, `idx_rets_property_type`, and full-text `ft_remarks`. `backend/sql/property-filter-indexes.sql` adds `idx_rets_property_price` (`L_SystemPrice`), `idx_rets_property_beds` (`L_Keyword2`), and `idx_rets_property_baths` (`LM_Dec_3`).

### `rets_openhouse` (MyISAM, latin1 in the dump)

One row per open-house event.

| Column | Type | Meaning |
| --- | --- | --- |
| `id` | int, **primary key** | Internal row ID |
| `L_ListingID` | varchar(255) | Listing this event belongs to (links to `rets_property.L_ListingID`) |
| `L_DisplayId` | varchar(255) | MLS number of the listing |
| `OpenHouseDate` | date | Date of the event. Indexed |
| `OH_StartTime`, `OH_EndTime` | time | Start and end times |
| `OH_StartDate`, `OH_EndDate` | date | Start and end dates |
| `all_data` | longtext | Full upstream record as JSON (what the API returns) |
| `updated_date`, `up_date` | datetime / timestamp | Modification times |
| `API_OH_StartDate`, `API_OH_EndDate` | varchar(50) | Raw date strings from the upstream API |

Indexes: primary key on `id`; `idx_L_ListingID`, `idx_L_DisplayId`, `idx_OpenHouseDate`, and composite `idx_rets_openhouse_listingdate` (`L_DisplayId`, `OH_StartDate`, `OH_StartTime`).

### Relationships

```
rets_property (1) ───< (many) rets_openhouse
   L_ListingID  =  L_ListingID
```

A property has zero or more open houses, joined on `L_ListingID` (the same MLS number is also stored as `L_DisplayId` in both tables). There are no declared foreign keys (the open-house table is MyISAM, which does not support them), so the link is enforced only by the API, which returns `404` for open houses of an unknown listing.
