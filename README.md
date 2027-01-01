# Marketplace Microservices — DevOps & Cloud Migration (AWS EKS)

Migration d'une architecture microservices **Marketplace** vers **Amazon EKS (Kubernetes)** avec packaging **Helm**, CI/CD **Jenkins → Amazon ECR**, et observabilité complète via **Prometheus & Grafana**.

---

## 1. Architecture

L'application est composée de 6 services déployés sur un cluster Amazon EKS (`marketplace-cluster`, Kubernetes `v1.34.13`, région `us-east-1`, 2 nœuds `t3.medium`) :

| Service | Rôle | Port | Exposition |
| :--- | :--- | :--- | :--- |
| `api-gateway` | Point d'entrée HTTP / routage vers les microservices | `80` | `LoadBalancer` (AWS ELB) |
| `user-service` | Gestion des utilisateurs | `50051` | `ClusterIP` |
| `product-service` | Catalogue des produits | `50052` | `ClusterIP` |
| `order-service` | Gestion des commandes | `50053` | `ClusterIP` |
| `kafka` | Broker de messagerie asynchrone | `9092` | `ClusterIP` |
| `zookeeper` | Coordination du cluster Kafka | `2181` | `ClusterIP` |

---

## 2. Prérequis & Outils

- `aws-cli` (v2.44+)
- `eksctl` (v0.234+)
- `kubectl` (v1.34+)
- `helm` (v4.3+)
- Rôle IAM AWS Academy : `LabRole` (`arn:aws:iam::731152376232:role/LabRole`)

---

## 3. Déploiement sur Amazon EKS

### 3.1 Authentification AWS Academy
Démarrer le lab sur AWS Academy et mettre à jour les identifiants temporaires (`aws_access_key_id`, `aws_secret_access_key`, `aws_session_token`) dans `~/.aws/credentials` (sous Windows : `C:\Users\<USER>\.aws\credentials`).

### 3.2 Création du cluster EKS (~15-20 min)
```powershell
eksctl create cluster -f eks-cluster.yaml
kubectl get nodes
```

### 3.3 Déploiement de l'application avec Helm
```powershell
helm install marketplace ./helm/marketplace
kubectl get pods
kubectl get svc
```

### 3.4 Vérification via le LoadBalancer AWS
Récupérer l'adresse `EXTERNAL-IP` du service `api-gateway` puis tester :
```powershell
curl.exe http://<EXTERNAL-IP-DU-LOADBALANCER>
```

> **Note technique :** `enableServiceLinks: false` est configuré dans les specs de `kafka` et des microservices (`user-service`, `product-service`, `order-service`) afin d'éviter que Kubernetes n'injecte automatiquement des variables `<SERVICE>_PORT=tcp://...` qui entrent en conflit avec la configuration interne de Kafka et Node.js (`EACCES`).

---

## 4. Observabilité (Prometheus & Grafana)

### 4.1 Installation de `kube-prometheus-stack`
```powershell
helm repo add prometheus-community https://prometheus-community.github.io/helm-charts
helm repo update
helm install monitoring prometheus-community/kube-prometheus-stack --namespace monitoring --create-namespace
kubectl get pods -n monitoring
```

### 4.2 Accès à Grafana
Récupérer le mot de passe `admin` (PowerShell) :
```powershell
[System.Text.Encoding]::UTF8.GetString([System.Convert]::FromBase64String((kubectl get secret -n monitoring monitoring-grafana -o jsonpath="{.data.admin-password}")))
```

Ouvrir le port-forward (port `3001` si `3000` est déjà occupé localement) :
```powershell
kubectl port-forward -n monitoring svc/monitoring-grafana 3001:80
```

- **URL :** `http://localhost:3001`
- **Login :** `admin`
- **Dashboards recommandés :**
  - `Kubernetes / Compute Resources / Namespace (Pods)` (sélectionner `default`)
  - `Kubernetes / Compute Resources / Cluster`
  - `Node Exporter / Nodes`

---

## 5. Nettoyage AWS (Fin de projet / Économie des crédits)

Pour supprimer toutes les ressources AWS créées et éviter la consommation inutile de crédits :
```powershell
helm uninstall monitoring -n monitoring
helm uninstall marketplace
eksctl delete cluster --name marketplace-cluster --region us-east-1
```

---

## 6. Redéploiement rapide pour une démo

Si le cluster a été supprimé après le projet, lancer ces étapes **~30 minutes avant la démo** :
1. Mettre à jour les identifiants AWS Academy dans `C:\Users\<USER>\.aws\credentials`.
2. Recréer le cluster : `eksctl create cluster -f eks-cluster.yaml`
3. Déployer l'application : `helm install marketplace ./helm/marketplace`
4. Déployer le monitoring : `helm repo update && helm install monitoring prometheus-community/kube-prometheus-stack --namespace monitoring --create-namespace`
5. Ouvrir Grafana via `kubectl port-forward -n monitoring svc/monitoring-grafana 3001:80`.