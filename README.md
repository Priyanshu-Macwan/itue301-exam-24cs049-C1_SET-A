# SwiftParcel

React frontend for the SwiftParcel courier booking and tracking system.

## Run the frontend

```bash
cd frontend
npm install
npm run dev
```

Open the local URL printed by Vite (normally `http://localhost:5173`). The frontend uses `VITE_API_URL` for the Express server origin (default `http://localhost:5000`) and calls its `/api/v1` routes for sign-in, registration, hubs, parcel booking, parcel listing, and cancellation.

## Run the backend

Open a second terminal:

```bash
cd backend
npm install
npm run seed
npm start
```

The API listens on `http://localhost:5000`. The server accepts the same command with `node server.js`. Copy `backend/.env.example` to `backend/.env` before starting. Keep both real `.env` files out of Git.

## Task 1 structure

- `frontend/src/pages/` contains LoginPage, BookParcelPage, MyParcelsPage, and the lazily imported AgentPanel.
- `frontend/src/components/` contains NavBar, ProtectedRoute, and the reusable ParcelCard.
- `frontend/src/state/AuthContext.jsx` holds the shared customer, token, and role session.
- `frontend/src/api.js` adds the configured API base URL and Bearer token to API requests.
- `frontend/src/App.jsx` configures the client-side routes.

## MongoDB setup

Install MongoDB Community Server and start it with a local data folder (this workstation already has MongoDB Server 8.2):

```powershell
mongod --dbpath D:\AWDF\examination\_mongo-data --bind_ip 127.0.0.1 --port 27017
```

The connection string is `mongodb://127.0.0.1:27017/swiftparcel`. Run `npm run seed` from `backend` to upsert three operational/inactive hub records into the exact `Hub` collection. MongoDB also stores records in the exact `Customer` and `Parcel` collections. For the agent panel, first register a normal account, then change its role directly in mongosh/Compass: `db.Customer.updateOne({ email: "agent@example.com" }, { $set: { role: "agent" } })`.

## Task 2: API usage and lazy loading

The sign-in and account creation forms call `/api/v1/auth/login` and `/api/v1/auth/register`. Booking loads operational hubs from `/api/v1/hubs` and submits to `/api/v1/parcels`. My Parcels loads the signed-in customer's data from `/api/v1/parcels/my`, filters it in the browser, and cancels a booked parcel with `PATCH /api/v1/parcels/:id/cancel`.

`AgentPanel` is imported with `React.lazy` and displayed through `Suspense`. Production builds show it in its own JavaScript chunk. The eager baseline uses the same route and role checks, with `AgentPanel` imported directly.

| Build | Main JavaScript | AgentPanel chunk |
|---|---:|---:|
| Before lazy loading | 289.69 kB (91.42 kB gzip) | Included in main bundle |
| After lazy loading | 292.50 kB (92.54 kB gzip) | 0.80 kB (0.45 kB gzip), loaded on `/agent` |

The placeholder panel is very small, so the lazy loader adds about 1.25 kB to the main file while keeping the 0.80 kB panel in a separate deferred chunk. Build output was produced by running `npm run build` from `frontend`.

Run the API checks from `backend` with `npm run smoke`. The smoke check exercises the customer and agent route rules, status flow, charge calculation, error responses, and cleanup of its temporary customer/parcels.

## Task 5: hub caching and measurement

`GET /api/v1/hubs` keeps the sorted hub list in an in-process `node-cache` entry for 60 seconds. Responses include `X-Cache: MISS` when read from MongoDB and `X-Cache: HIT` when served from memory. An agent hub update deletes the `hubs:all` entry so the next list request reads the updated value. The smoke script checks three update → MISS → HIT cycles, prints each response time and the average, and restores each hub's initial operational state.

Measured locally by three smoke-test requests per cache state:

| Cache state | Samples (ms) | Average (ms) |
|---|---|---:|
| MISS | 3.37, 3.68, 3.46 | 3.50 |
| HIT | 1.35, 1.31, 1.45 | 1.37 |

The current cache is per API process, so multiple servers could serve different hub snapshots; a shared Redis cache would provide consistent values and shared invalidation. The notification EventEmitter is also process-local and loses queued work if the server exits. A durable queue such as Redis Streams or RabbitMQ with a worker would support restart recovery and delivery across multiple API instances.

## Task 3: REST API and middleware

The Express API provides these eight endpoints:

| Method | Route | Access |
|---|---|---|
| POST | `/api/v1/auth/register` | Public; always creates a customer |
| POST | `/api/v1/auth/login` | Public; returns a one-hour JWT |
| GET | `/api/v1/hubs` | Public |
| PATCH | `/api/v1/hubs/:id` | Agent |
| POST | `/api/v1/parcels` | Customer |
| GET | `/api/v1/parcels/my` | Customer |
| PATCH | `/api/v1/parcels/:id/cancel` | Parcel owner |
| PATCH | `/api/v1/parcels/:id/status` | Agent |

`requestLogger` runs globally. Protected routes use `authGuard`; agent routes also use `authorize('agent')`. `validateParcel` rejects invalid booking input before database access. The final error middleware returns structured JSON for validation, duplicate-key, invalid-ID, not-found, and unexpected errors without a stack trace. Passwords are bcrypt-hashed and omitted from API responses.

Richardson Maturity Model: Level 2, because resources have distinct URLs and use HTTP methods and status codes.
It is not Level 3 because responses do not include hypermedia links that drive the next action.
