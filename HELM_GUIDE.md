# Complete Helm Guide for Kubernetes

## Table of Contents
1. [Helm Installation](#1-helm-installation)
2. [Basic Commands](#2-basic-commands)
3. [Creating a Helm Chart](#3-creating-a-helm-chart)
4. [Installing Releases](#4-installing-releases)
5. [Managing Releases](#5-managing-releases)
6. [Upgrading & Rolling Back](#6-upgrading--rolling-back)
7. [Troubleshooting](#7-troubleshooting)
8. [Best Practices](#8-best-practices)

---
## Youtube Link : https://youtu.be/7A5cH8iqgHU?si=N1KGB25ZVW_nnVXl
---
## 1. Helm Installation

### Install Helm on Linux
```bash
# Using official script
curl https://raw.githubusercontent.com/helm/helm/main/scripts/get-helm-3 | bash

# Verify installation
helm version
```

### Install Helm on macOS
```bash
# Using Homebrew
brew install helm

# Verify
helm version
```

### Install Helm on Windows
```powershell
# Using Chocolatey
choco install kubernetes-helm

# Or using Scoop
scoop install helm
```

---

## 2. Basic Commands

### Repository Management
```bash
# Add a chart repository
helm repo add stable https://charts.helm.sh/stable

# List added repositories
helm repo list

# Update repositories (get latest charts)
helm repo update

# Search for charts
helm search repo nginx
helm search hub nginx      # Search Helm Hub

# Remove a repository
helm repo remove stable
```

### Chart Management
```bash
# Pull/download a chart
helm pull stable/nginx

# Show chart information
helm show chart stable/nginx
helm show values stable/nginx
helm show readme stable/nginx

# Lint a chart (check for errors)
helm lint ./my-chart

# Package a chart
helm package ./my-chart

# Verify a packaged chart
helm verify ./my-chart-1.0.0.tgz
```

---

## 3. Creating a Helm Chart

### Create New Chart
```bash
# Create a new chart from scratch
helm create my-chart

# This creates:
# my-chart/
#   ├── Chart.yaml          # Chart metadata
#   ├── values.yaml         # Default configuration values
#   ├── charts/             # Dependent charts
#   └── templates/          # Kubernetes manifest templates
#       ├── NOTES.txt
#       ├── _helpers.tpl
#       ├── deployment.yaml
#       ├── service.yaml
#       ├── ingress.yaml
#       ├── serviceaccount.yaml
#       └── hpa.yaml
```

### Chart.yaml Structure
```yaml
apiVersion: v2
name: my-application
description: A Helm chart for my application
type: application
version: 1.0.0           # Chart version
appVersion: "2.0.0"      # Application version

dependencies:
  - name: mysql
    version: "8.0.0"
    repository: https://charts.bitnami.com/bitnami
    condition: mysql.enabled
```

### Key Template Functions
```yaml
# values reference
{{ .Values.replicaCount }}
{{ .Values.image.repository }}

# Release info
{{ .Release.Name }}
{{ .Release.Namespace }}
{{ .Release.IsInstall }}
{{ .Release.IsUpgrade }}

# Chart info
{{ .Chart.Name }}
{{ .Chart.Version }}

# Capabilities
{{ .Capabilities.KubeVersion }}

# Files
{{ .Files.Get "config.json" }}

# Template functions
{{ include "mychart.fullname" . }}
{{ required "A valid .Values.host required!" .Values.host }}
{{ default "default-value" .Values.myValue }}
```

### Helper Functions (_helpers.tpl)
```yaml
{{/*
Expand the name of the chart.
*/}}
{{- define "mychart.name" -}}
{{- default .Chart.Name .Values.nameOverride | trunc 63 | trimSuffix "-" }}
{{- end }}

{{/*
Create a default fully qualified app name.
*/}}
{{- define "mychart.fullname" -}}
{{- if .Values.fullnameOverride }}
{{- .Values.fullnameOverride | trunc 63 | trimSuffix "-" }}
{{- else }}
{{- $name := default .Chart.Name .Values.nameOverride }}
{{- if contains $name .Release.Name }}
{{- .Release.Name | trunc 63 | trimSuffix "-" }}
{{- else }}
{{- printf "%s-%s" .Release.Name $name | trunc 63 | trimSuffix "-" }}
{{- end }}
{{- end }}
{{- end }}

{{/*
Common labels
*/}}
{{- define "mychart.labels" -}}
helm.sh/chart: {{ include "mychart.chart" . }}
{{ include "mychart.selectorLabels" . }}
{{- if .Chart.AppVersion }}
app.kubernetes.io/version: {{ .Chart.AppVersion | quote }}
{{- end }}
app.kubernetes.io/managed-by: {{ .Release.Service }}
{{- end }}
```

---

## 4. Installing Releases

### Basic Installation
```bash
# Install from repository
helm install my-release stable/nginx

# Install from local chart
helm install my-release ./my-chart

# Install with custom values
helm install my-release ./my-chart --set replicaCount=3

# Install with values file
helm install my-release ./my-chart -f custom-values.yaml

# Install with namespace
helm install my-release ./my-chart --namespace my-namespace --create-namespace

# Install with generated name
helm install ./my-chart --generate-name

# Dry run (preview without installing)
helm install my-release ./my-chart --dry-run --debug

# Install and wait for resources to be ready
helm install my-release ./my-chart --wait --timeout 5m
```

### Installation Options
```bash
helm install my-release ./my-chart \
  --set image.tag=latest \
  --set service.type=LoadBalancer \
  --set ingress.enabled=true \
  --atomic \
  --cleanup-on-fail \
  --wait
```

---

## 5. Managing Releases

### List Releases
```bash
# List all releases
helm list

# List in all namespaces
helm list --all-namespaces

# List in specific namespace
helm list --namespace production

# List with filters
helm list --filter 'my-*'
helm list --deployed      # Only deployed releases
helm list --failed        # Only failed releases
helm list --pending       # Only pending releases

# List with more details
helm list --output yaml
helm list --output json
helm list --short
```

### Get Release Information
```bash
# Get release status
helm status my-release

# Get release values
helm get values my-release           # User-supplied values
helm get values my-release --all     # All computed values

# Get release manifest
helm get manifest my-release

# Get release notes
helm get notes my-release

# Get release history
helm history my-release

# Get detailed info
helm get all my-release
```

### Testing Releases
```bash
# Run tests defined in chart
helm test my-release

# Test with logs
helm test my-release --logs

# Test specific timeout
helm test my-release --timeout 10m
```

---

## 6. Upgrading & Rolling Back

### Upgrade Releases
```bash
# Basic upgrade
helm upgrade my-release ./my-chart

# Upgrade with new values
helm upgrade my-release ./my-chart --set image.tag=v2.0

# Upgrade with values file
helm upgrade my-release ./my-chart -f new-values.yaml

# Upgrade or install (if not exists)
helm upgrade --install my-release ./my-chart

# Upgrade with atomic rollback on failure
helm upgrade my-release ./my-chart --atomic

# Force resource updates
helm upgrade my-release ./my-chart --force

# Recreate pods during upgrade
helm upgrade my-release ./my-chart --recreate-pods

# Cleanup on failure
helm upgrade my-release ./my-chart --cleanup-on-fail

# Wait for resources
helm upgrade my-release ./my-chart --wait

# Dry run upgrade
helm upgrade my-release ./my-chart --dry-run --debug
```

### Rollback Releases
```bash
# Rollback to previous revision
helm rollback my-release

# Rollback to specific revision
helm rollback my-release 3

# Rollback with cleanup
helm rollback my-release 3 --cleanup-on-fail

# Rollback with wait
helm rollback my-release 3 --wait
```

---

## 7. Troubleshooting

### Common Issues & Solutions

#### Issue 1: ImagePullBackOff
```bash
# Check pod status
kubectl get pods

# Describe pod for details
kubectl describe pod <pod-name>

# Check image pull errors
kubectl get events --field-selector type=Warning

# Solutions:
# 1. Verify image tag exists in registry
# 2. Check image pull secrets
kubectl create secret docker-registry my-secret \
  --docker-server=DOCKER_REGISTRY_SERVER \
  --docker-username=DOCKER_USER \
  --docker-password=DOCKER_PASSWORD \
  --docker-email=DOCKER_EMAIL

# 3. Add to values.yaml:
# imagePullSecrets:
#   - name: my-secret
```

#### Issue 2: Pending Pods
```bash
# Check why pods are pending
kubectl describe pod <pod-name>

# Common causes:
# - Insufficient resources
# - PVC not bound
# - Node selector mismatch
# - Taints/tolerations

# Check node resources
kubectl describe nodes

# Check PVC status
kubectl get pvc
```

#### Issue 3: CrashLoopBackOff
```bash
# Check pod logs
kubectl logs <pod-name>

# Check previous container logs
kubectl logs <pod-name> --previous

# Check events
kubectl get events | grep <pod-name>

# Common causes:
# - Application crashing
# - Missing environment variables
# - ConfigMap/Secret not mounted
# - Resource limits too low
```

#### Issue 4: DNS Resolution Failures
```bash
# Test DNS from within cluster
kubectl run -it --rm debug --image=busybox --restart=Never -- nslookup kubernetes.default

# Check CoreDNS
kubectl get pods -n kube-system | grep dns

# Check service endpoints
kubectl get endpoints <service-name>

# Check service DNS
kubectl run -it --rm debug --image=busybox --restart=Never -- nslookup <service-name>.<namespace>.svc.cluster.local
```

#### Issue 5: Helm Chart Lint Errors
```bash
# Lint chart
helm lint ./my-chart

# Template without installing
helm template ./my-chart

# Template with values
helm template ./my-chart -f values.yaml

# Debug template issues
helm install my-release ./my-chart --dry-run --debug
```

### Debug Commands

```bash
# Get all resources in namespace
kubectl get all -n <namespace>

# Get resource details
kubectl get <resource> <name> -o yaml

# Watch resources
kubectl get pods -w

# Port forward for debugging
kubectl port-forward pod/<pod-name> 8080:8080

# Execute into pod
kubectl exec -it <pod-name> -- /bin/sh

# Check environment variables in pod
kubectl exec <pod-name> -- env

# Check mounted configs
kubectl exec <pod-name> -- ls /etc/config

# Follow logs
kubectl logs -f <pod-name>

# Logs from all pods in deployment
kubectl logs -l app=<app-label>

# Logs with timestamps
kubectl logs <pod-name> --timestamps
```

### Helm-Specific Troubleshooting

```bash
# Debug Helm template rendering
helm template ./my-chart --debug

# Debug installation issues
helm install my-release ./my-chart --dry-run --debug

# Check release history
helm history my-release

# Check release secrets (stored in k8s)
kubectl get secret | grep sh.helm.release

# Get manifest of installed release
helm get manifest my-release

# Diff between releases
helm get manifest my-release --revision 2 > rev2.yaml
helm get manifest my-release --revision 3 > rev3.yaml
diff rev2.yaml rev3.yaml
```

---

## 8. Best Practices

### Chart Organization
```
my-chart/
├── Chart.yaml           # Chart metadata
├── values.yaml          # Default values
├── values-prod.yaml     # Production values
├── values-staging.yaml  # Staging values
├── charts/              # Dependencies
├── templates/
│   ├── _helpers.tpl     # Helper templates
│   ├── NOTES.txt        # Installation notes
│   ├── deployment.yaml
│   ├── service.yaml
│   ├── ingress.yaml
│   ├── configmap.yaml
│   └── secrets.yaml     # Use sealed-secrets or external-secrets
└── README.md            # Chart documentation
```

### Version Management
```bash
# Semantic versioning
helm package ./my-chart --version 1.2.3

# Sign charts
helm package ./my-chart --sign --key mykey

# Verify signatures
helm verify ./my-chart-1.2.3.tgz
```

### Security Best Practices
```bash
# Use Helm Secrets for sensitive data
helm plugin install https://github.com/jkroepke/helm-secrets

# Scan charts for vulnerabilities
helm plugin install https://github.com/naquoc/helm-detector

# Use OCI registries for charts
helm push ./my-chart-1.0.0.tgz oci://registry.example.com/charts
helm pull oci://registry.example.com/charts/my-chart --version 1.0.0
```

### CI/CD Integration
```yaml
# GitHub Actions example
name: Deploy with Helm

on:
  push:
    branches: [main]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      
      - name: Setup Helm
        uses: azure/setup-helm@v3
        with:
          version: '3.12.0'
      
      - name: Lint Chart
        run: helm lint ./my-chart
      
      - name: Template Check
        run: helm template ./my-chart
      
      - name: Deploy
        run: |
          helm upgrade --install my-release ./my-chart \
            --namespace production \
            --create-namespace \
            --set image.tag=${{ github.sha }} \
            --wait \
            --atomic
```

### Useful Plugins
```bash
# Install useful plugins
helm plugin install https://github.com/databus23/helm-diff    # Show differences
helm plugin install https://github.com/futuresimple/helm-secrets  # Manage secrets
helm plugin install https://github.com/helm/helm-2to3       # Migrate Helm 2 to 3
helm plugin install https://github.com/mumoshu/helm-x       # Extended Helm

# List installed plugins
helm plugin list

# Update plugins
helm plugin update <plugin-name>
```

---

## Quick Reference Card

| Command | Description |
|---------|-------------|
| `helm repo add <name> <url>` | Add chart repository |
| `helm repo update` | Update chart repositories |
| `helm search repo <keyword>` | Search charts in added repos |
| `helm install <name> <chart>` | Install a chart |
| `helm upgrade <name> <chart>` | Upgrade a release |
| `helm rollback <name> <rev>` | Rollback to revision |
| `helm uninstall <name>` | Delete a release |
| `helm list` | List all releases |
| `helm status <name>` | Show release status |
| `helm get values <name>` | Get release values |
| `helm get manifest <name>` | Get release manifest |
| `helm history <name>` | Show release history |
| `helm create <name>` | Create new chart |
| `helm lint <chart>` | Lint a chart |
| `helm template <chart>` | Render templates locally |
| `helm package <chart>` | Package a chart |
| `helm test <release>` | Run tests for release |

---

## Environment Variables Reference

| Variable | Description |
|----------|-------------|
| `HELM_CACHE_HOME` | Cache directory |
| `HELM_CONFIG_HOME` | Config directory |
| `HELM_DATA_HOME` | Data directory |
| `HELM_DEBUG` | Enable debug mode |
| `HELM_NAMESPACE` | Default namespace |
| `HELM_KUBECONTEXT` | Default kube context |
| `HELM_REPOSITORY_CONFIG` | Repositories file |
| `HELM_REPOSITORY_CACHE` | Repositories cache |

---

*Last Updated: 2024*
*Helm Version: 3.x*
