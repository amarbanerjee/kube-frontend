# kube-frontend

React and Vite storefront for the local order and inventory demo. This is a standalone frontend repository; the FastAPI services and Helm charts live in the separate `kube-microservice` API repository.

## Run locally

Prerequisites: Node.js 20 or newer and npm.

```powershell
npm install
npm run dev
```

Open <http://localhost:5173>. The APIs must be running and forwarded to the host:

- Catalog: `http://localhost:8001`
- Orders: `http://localhost:8002`

The workspace README has the full Minikube setup and the port-forward script.

## API URL configuration

The defaults are suitable for local development. To override them, create `.env.local`:

```dotenv
VITE_CATALOG_URL=http://localhost:8001
VITE_ORDERS_URL=http://localhost:8002
```

Environment files containing local settings or credentials are ignored by Git. Keep `.env.example` safe for sharing and never place secrets in variables prefixed with `VITE_`; Vite embeds these values in browser-visible code.

## Build

```powershell
npm run build
npm run preview
```

The production static output is generated in `dist/`, which is excluded from Git.
