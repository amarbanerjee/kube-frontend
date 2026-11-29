# kube-frontend

React and Vite storefront for the order and inventory demo. This is a standalone frontend repository; the FastAPI services and their charts live in the separate API repository.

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

For local Minikube development, create `.env.local`:

```dotenv
VITE_CATALOG_URL=http://localhost:8001
VITE_ORDERS_URL=http://localhost:8002
VITE_INVENTORY_URL=http://localhost:8003
```

For the EKS deployment, the image build sets `VITE_API_BASE_URL=same-origin`, which makes the browser call `/products`, `/orders`, and `/inventory` on the same host as the frontend. Vite embeds `VITE_*` values in browser-visible JavaScript, so use these for public configuration only, never credentials or secret keys.

Environment files containing local settings or credentials are ignored by Git. Keep `.env.example` safe for sharing and never place secrets in variables prefixed with `VITE_`; Vite embeds these values in browser-visible code.

## Build

```powershell
npm run build
npm run preview
```

The production static output is generated in `dist/`, which is excluded from Git.

## EKS deployment

The production frontend is deployed as its own Helm release and Kubernetes Service in the `backend` namespace. The existing AWS Load Balancer Controller routes `/` to the frontend and keeps `/products`, `/orders`, and `/inventory` routed to their API services. The browser calls the API through same-origin paths, so the app and API share the ALB hostname.

Open the application at:

<http://k8s-backend-backenda-caf0fc4d2d-2040686079.ap-southeast-2.elb.amazonaws.com/>

The frontend chart is in `charts/frontend`; its image is published to the private ECR repository `kube-microservice-dev/frontend` in `ap-southeast-2`. Build with `VITE_API_BASE_URL=same-origin` so browser requests go to the ALB's API paths.

### Connect kubectl from PowerShell

The EKS cluster is `kube-microservice-dev-eks` in `ap-southeast-2`. With AWS CLI credentials for the `cloudops-todo` profile:

```powershell
aws eks update-kubeconfig --name kube-microservice-dev-eks --region ap-southeast-2 --profile cloudops-todo
kubectl config current-context
kubectl get nodes
kubectl get pods -n backend
kubectl get ingress -n backend
```

The kubeconfig uses short-lived credentials from the AWS CLI profile. Refresh your AWS CLI login if `kubectl` reports an expired or invalid token.

### Connect through the bastion

The bastion already has `kubectl` and a kubeconfig. Start an AWS Systems Manager session from PowerShell:

```powershell
aws ssm start-session --target i-05a13fa4851edcf16 --region ap-southeast-2 --profile cloudops-todo
```

Then, in the bastion shell, run:

```bash
kubectl config current-context
kubectl get nodes
kubectl get pods -n backend
kubectl get ingress -n backend
```

The bastion uses its attached IAM role and the EKS private endpoint. Systems Manager access requires the CLI plugin and permission to start a session.
