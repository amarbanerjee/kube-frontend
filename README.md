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

The EKS deployment runs the frontend as its own Helm release and Kubernetes Service in the `backend` namespace. The AWS Load Balancer Controller routes `/` to the frontend and keeps `/products`, `/orders`, and `/inventory` routed to their API services. The browser calls the API through same-origin paths, so the app and API share the ALB hostname. The AWS runtime was torn down; follow the Terraform README in the API project to recreate it.

The ALB hostname is generated when the ingress is deployed. After redeployment, get the current frontend URL from PowerShell:

```powershell
$albHost = kubectl get ingress backend-api -n backend -o jsonpath='{.status.loadBalancer.ingress[0].hostname}'
"http://$albHost/"
```

The frontend chart is in `charts/frontend`; its image is published to the private ECR repository `kube-microservice-dev/frontend` in `ap-southeast-2`. Build with `VITE_API_BASE_URL=same-origin` so browser requests go to the ALB's API paths.

After Terraform recreates ECR and the cluster, build and publish the frontend image, then install the chart:

```powershell
$region = "ap-southeast-2"
$registry = "201820368612.dkr.ecr.$region.amazonaws.com"
$repo = "$registry/kube-microservice-dev/frontend"
$tag = "dev-$(Get-Date -Format yyyyMMddHHmmss)"
aws ecr get-login-password --region $region --profile cloudops-todo | docker login --username AWS --password-stdin $registry
docker build --platform linux/amd64 --build-arg VITE_API_BASE_URL=same-origin -t "kube-frontend:$tag" .
docker tag "kube-frontend:$tag" "$repo`:$tag"
docker push "$repo`:$tag"
helm upgrade --install frontend .\charts\frontend --namespace backend --set image.repository=$repo --set image.tag=$tag --wait
```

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

Terraform creates and configures the bastion with `kubectl` and a kubeconfig. After infrastructure is applied, get the new session command from the Terraform environment:

```powershell
terraform output -raw bastion_ssm_command
```

Run the printed command from PowerShell to start the AWS Systems Manager session.

Then, in the bastion shell, run:

```bash
kubectl config current-context
kubectl get nodes
kubectl get pods -n backend
kubectl get ingress -n backend
```

The bastion uses its attached IAM role and the EKS private endpoint. Systems Manager access requires the CLI plugin and permission to start a session.
