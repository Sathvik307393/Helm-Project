# Helm Chart Creation Guide - Step by Step

## Table of Contents
1. [Creating a Chart from Scratch](#1-creating-a-chart-from-scratch)
2. [Chart Structure Explained](#2-chart-structure-explained)
3. [Writing Templates](#3-writing-templates)
4. [Managing Values](#4-managing-values)
5. [Adding Dependencies](#5-adding-dependencies)
6. [Installing Your Chart](#6-installing-your-chart)
7. [Upgrading and Managing](#7-upgrading-and-managing)

---

## 1. Creating a Chart from Scratch

### Step 1: Create the Chart
```bash
# Create new chart
helm create my-app

# Or create minimal chart manually
mkdir my-app
cd my-app
mkdir -p templates
```

### Step 2: Create Chart.yaml
```yaml
# my-app/Chart.yaml
apiVersion: v2
name: my-app
description: My application Helm chart
type: application
version: 1.0.0          # Chart version (semantic versioning)
appVersion: "2.0.0"     # Application version
keywords:
  - web
  - application
home: https://example.com/my-app
sources:
  - https://github.com/example/my-app
maintainers:
  - name: Your Name
    email: your.email@example.com
```

### Step 3: Create values.yaml
```yaml
# my-app/values.yaml

# Replica configuration
replicaCount: 1

# Image configuration
image:
  repository: nginx
  pullPolicy: IfNotPresent
  tag: "latest"

# Service configuration
service:
  type: ClusterIP
  port: 80
  targetPort: 80

# Ingress configuration
ingress:
  enabled: false
  className: nginx
  annotations: {}
  hosts:
    - host: my-app.local
      paths:
        - path: /
          pathType: Prefix
  tls: []

# Resources
resources:
  limits:
    cpu: 100m
    memory: 128Mi
  requests:
    cpu: 100m
    memory: 128Mi

# Environment variables
env:
  - name: ENVIRONMENT
    value: "production"

# ConfigMap
data:
  config.json: |
    {
      "key": "value"
    }
```

---

## 2. Chart Structure Explained

```
my-app/
├── Chart.yaml           # Chart metadata (name, version, dependencies)
├── values.yaml          # Default configuration values
├── values-dev.yaml      # Development environment values (optional)
├── values-prod.yaml     # Production environment values (optional)
├── .helmignore          # Files to ignore when packaging
├── charts/              # Subcharts/dependencies
│   └── mysql-8.0.0.tgz  # Packaged dependency
├── templates/           # Kubernetes manifest templates
│   ├── _helpers.tpl     # Helper templates and functions
│   ├── NOTES.txt        # Post-installation notes
│   ├── deployment.yaml  # Deployment manifest
│   ├── service.yaml     # Service manifest
│   ├── ingress.yaml     # Ingress manifest
│   ├── configmap.yaml   # ConfigMap manifest
│   ├── secret.yaml      # Secret manifest
│   ├── serviceaccount.yaml
│   └── hpa.yaml         # Horizontal Pod Autoscaler
└── README.md            # Chart documentation
```

---

## 3. Writing Templates

### _helpers.tpl (Helper Functions)
```yaml
{{/* vim: set filetype=mustache: */}}
{{/*
Expand the name of the chart.
*/}}
{{- define "my-app.name" -}}
{{- default .Chart.Name .Values.nameOverride | trunc 63 | trimSuffix "-" }}
{{- end }}

{{/*
Create a default fully qualified app name.
Truncates at 63 chars (DNS label limit).
*/}}
{{- define "my-app.fullname" -}}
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
Create chart name and version for labels.
*/}}
{{- define "my-app.chart" -}}
{{- printf "%s-%s" .Chart.Name .Chart.Version | replace "+" "_" | trunc 63 | trimSuffix "-" }}
{{- end }}

{{/*
Common labels
*/}}
{{- define "my-app.labels" -}}
helm.sh/chart: {{ include "my-app.chart" . }}
{{ include "my-app.selectorLabels" . }}
{{- if .Chart.AppVersion }}
app.kubernetes.io/version: {{ .Chart.AppVersion | quote }}
{{- end }}
app.kubernetes.io/managed-by: {{ .Release.Service }}
{{- end }}

{{/*
Selector labels
*/}}
{{- define "my-app.selectorLabels" -}}
app.kubernetes.io/name: {{ include "my-app.name" . }}
app.kubernetes.io/instance: {{ .Release.Name }}
{{- end }}

{{/*
Create the name of the service account
*/}}
{{- define "my-app.serviceAccountName" -}}
{{- if .Values.serviceAccount.create }}
{{- default (include "my-app.fullname" .) .Values.serviceAccount.name }}
{{- else }}
{{- default "default" .Values.serviceAccount.name }}
{{- end }}
{{- end }}
```

### deployment.yaml
```yaml
# my-app/templates/deployment.yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: {{ include "my-app.fullname" . }}
  labels:
    {{- include "my-app.labels" . | nindent 4 }}
spec:
  {{- if not .Values.autoscaling.enabled }}
  replicas: {{ .Values.replicaCount }}
  {{- end }}
  selector:
    matchLabels:
      {{- include "my-app.selectorLabels" . | nindent 6 }}
  template:
    metadata:
      {{- with .Values.podAnnotations }}
      annotations:
        {{- toYaml . | nindent 8 }}
      {{- end }}
      labels:
        {{- include "my-app.selectorLabels" . | nindent 8 }}
    spec:
      serviceAccountName: {{ include "my-app.serviceAccountName" . }}
      securityContext:
        {{- toYaml .Values.podSecurityContext | nindent 8 }}
      containers:
        - name: {{ .Chart.Name }}
          securityContext:
            {{- toYaml .Values.securityContext | nindent 12 }}
          image: "{{ .Values.image.repository }}:{{ .Values.image.tag | default .Chart.AppVersion }}"
          imagePullPolicy: {{ .Values.image.pullPolicy }}
          ports:
            - name: http
              containerPort: {{ .Values.service.port }}
              protocol: TCP
          livenessProbe:
            httpGet:
              path: /
              port: http
          readinessProbe:
            httpGet:
              path: /
              port: http
          resources:
            {{- toYaml .Values.resources | nindent 12 }}
          env:
            {{- toYaml .Values.env | nindent 12 }}
          volumeMounts:
            - name: config-volume
              mountPath: /etc/config
      volumes:
        - name: config-volume
          configMap:
            name: {{ include "my-app.fullname" . }}-config
      {{- with .Values.nodeSelector }}
      nodeSelector:
        {{- toYaml . | nindent 8 }}
      {{- end }}
      {{- with .Values.affinity }}
      affinity:
        {{- toYaml . | nindent 8 }}
      {{- end }}
      {{- with .Values.tolerations }}
      tolerations:
        {{- toYaml . | nindent 8 }}
      {{- end }}
```

### service.yaml
```yaml
# my-app/templates/service.yaml
apiVersion: v1
kind: Service
metadata:
  name: {{ include "my-app.fullname" . }}
  labels:
    {{- include "my-app.labels" . | nindent 4 }}
spec:
  type: {{ .Values.service.type }}
  ports:
    - port: {{ .Values.service.port }}
      targetPort: {{ .Values.service.targetPort }}
      protocol: TCP
      name: http
  selector:
    {{- include "my-app.selectorLabels" . | nindent 4 }}
```

### ingress.yaml
```yaml
# my-app/templates/ingress.yaml
{{- if .Values.ingress.enabled -}}
{{- $fullName := include "my-app.fullname" . -}}
{{- $svcPort := .Values.service.port -}}
{{- if and .Values.ingress.className (not (hasKey .Values.ingress.annotations "kubernetes.io/ingress.class")) }}
  {{- $_ := set .Values.ingress.annotations "kubernetes.io/ingress.class" .Values.ingress.className}}
{{- end }}
{{- if semverCompare ">=1.19-0" .Capabilities.KubeVersion.GitVersion -}}
apiVersion: networking.k8s.io/v1
{{- else if semverCompare ">=1.14-0" .Capabilities.KubeVersion.GitVersion -}}
apiVersion: networking.k8s.io/v1beta1
{{- else -}}
apiVersion: extensions/v1beta1
{{- end }}
kind: Ingress
metadata:
  name: {{ $fullName }}
  labels:
    {{- include "my-app.labels" . | nindent 4 }}
  {{- with .Values.ingress.annotations }}
  annotations:
    {{- toYaml . | nindent 4 }}
  {{- end }}
spec:
  {{- if and .Values.ingress.className (semverCompare ">=1.18-0" .Capabilities.KubeVersion.GitVersion) }}
  ingressClassName: {{ .Values.ingress.className }}
  {{- end }}
  {{- if .Values.ingress.tls }}
  tls:
    {{- range .Values.ingress.tls }}
    - hosts:
        {{- range .hosts }}
        - {{ . | quote }}
        {{- end }}
      secretName: {{ .secretName }}
    {{- end }}
  {{- end }}
  rules:
    {{- range .Values.ingress.hosts }}
    - host: {{ .host | quote }}
      http:
        paths:
          {{- range .paths }}
          - path: {{ .path }}
            {{- if and .pathType (semverCompare ">=1.18-0" $.Capabilities.KubeVersion.GitVersion) }}
            pathType: {{ .pathType }}
            {{- end }}
            backend:
              {{- if semverCompare ">=1.19-0" $.Capabilities.KubeVersion.GitVersion }}
              service:
                name: {{ $fullName }}
                port:
                  number: {{ $svcPort }}
              {{- else }}
              serviceName: {{ $fullName }}
              servicePort: {{ $svcPort }}
              {{- end }}
          {{- end }}
    {{- end }}
{{- end }}
```

### configmap.yaml
```yaml
# my-app/templates/configmap.yaml
apiVersion: v1
kind: ConfigMap
metadata:
  name: {{ include "my-app.fullname" . }}-config
  labels:
    {{- include "my-app.labels" . | nindent 4 }}
data:
  {{- toYaml .Values.data | nindent 2 }}
```

### NOTES.txt
```
{{/* my-app/templates/NOTES.txt */}}
1. Get the application URL by running these commands:
{{- if .Values.ingress.enabled }}
{{- range $host := .Values.ingress.hosts }}
  {{- range .paths }}
  http{{ if $.Values.ingress.tls }}s{{ end }}://{{ $host.host }}{{ .path }}
  {{- end }}
{{- end }}
{{- else if contains "NodePort" .Values.service.type }}
  export NODE_PORT=$(kubectl get --namespace {{ .Release.Namespace }} -o jsonpath="{.spec.ports[0].nodePort}" services {{ include "my-app.fullname" . }})
  export NODE_IP=$(kubectl get nodes --namespace {{ .Release.Namespace }} -o jsonpath="{.items[0].status.addresses[0].address}")
  echo http://$NODE_IP:$NODE_PORT
{{- else if contains "LoadBalancer" .Values.service.type }}
     NOTE: It may take a few minutes for the LoadBalancer IP to be available.
           You can watch the status of by running 'kubectl get --namespace {{ .Release.Namespace }} svc -w {{ include "my-app.fullname" . }}'
  export SERVICE_IP=$(kubectl get svc --namespace {{ .Release.Namespace }} {{ include "my-app.fullname" . }} --template "{{"{{ range (index .status.loadBalancer.ingress 0) }}{{.}}{{ end }}"}}")
  echo http://$SERVICE_IP:{{ .Values.service.port }}
{{- else if contains "ClusterIP" .Values.service.type }}
  export POD_NAME=$(kubectl get pods --namespace {{ .Release.Namespace }} -l "app.kubernetes.io/name={{ include "my-app.name" . }},app.kubernetes.io/instance={{ .Release.Name }}" -o jsonpath="{.items[0].metadata.name}")
  export CONTAINER_PORT=$(kubectl get pod --namespace {{ .Release.Namespace }} $POD_NAME -o jsonpath="{.spec.containers[0].ports[0].containerPort}")
  echo "Visit http://127.0.0.1:8080 to use your application"
  kubectl --namespace {{ .Release.Namespace }} port-forward $POD_NAME 8080:$CONTAINER_PORT
{{- end }}

2. To check the status of your deployment:
  kubectl get pods -n {{ .Release.Namespace }} -l app.kubernetes.io/name={{ include "my-app.name" . }}
```

---

## 4. Managing Values

### Default values.yaml
```yaml
# Default values for my-app
replicaCount: 1

image:
  repository: nginx
  pullPolicy: IfNotPresent
  tag: ""

imagePullSecrets: []
nameOverride: ""
fullnameOverride: ""

serviceAccount:
  create: true
  annotations: {}
  name: ""

podAnnotations: {}

podSecurityContext: {}
  # fsGroup: 2000

securityContext: {}
  # capabilities:
  #   drop:
  #   - ALL
  # readOnlyRootFilesystem: true
  # runAsNonRoot: true
  # runAsUser: 1000

service:
  type: ClusterIP
  port: 80

ingress:
  enabled: false
  className: ""
  annotations: {}
  hosts:
    - host: chart-example.local
      paths:
        - path: /
          pathType: ImplementationSpecific
  tls: []

resources: {}
  # limits:
  #   cpu: 100m
  #   memory: 128Mi
  # requests:
  #   cpu: 100m
  #   memory: 128Mi

autoscaling:
  enabled: false
  minReplicas: 1
  maxReplicas: 100
  targetCPUUtilizationPercentage: 80

nodeSelector: {}

tolerations: []

affinity: {}
```

### Environment-Specific Values

**values-dev.yaml:**
```yaml
replicaCount: 1

image:
  tag: "dev"

resources:
  limits:
    cpu: 100m
    memory: 128Mi
  requests:
    cpu: 50m
    memory: 64Mi

ingress:
  enabled: true
  hosts:
    - host: my-app-dev.local
```

**values-prod.yaml:**
```yaml
replicaCount: 3

image:
  tag: "stable"

resources:
  limits:
    cpu: 500m
    memory: 512Mi
  requests:
    cpu: 200m
    memory: 256Mi

autoscaling:
  enabled: true
  minReplicas: 3
  maxReplicas: 10
  targetCPUUtilizationPercentage: 70

ingress:
  enabled: true
  hosts:
    - host: my-app.example.com
  tls:
    - secretName: my-app-tls
      hosts:
        - my-app.example.com
```

---

## 5. Adding Dependencies

### Method 1: Subcharts (charts/ directory)
```bash
# Download dependency chart
helm repo add bitnami https://charts.bitnami.com/bitnami
helm pull bitnami/mysql --untar --untardir charts/

# Or manually create subchart
mkdir -p charts/mysql
# Copy chart files to charts/mysql/
```

### Method 2: Chart.yaml dependencies
```yaml
# my-app/Chart.yaml
apiVersion: v2
name: my-app
description: My application with dependencies
type: application
version: 1.0.0
appVersion: "2.0.0"

dependencies:
  # From repository
  - name: mysql
    version: 8.0.0
    repository: https://charts.bitnami.com/bitnami
    condition: mysql.enabled
    tags:
      - database
  
  # From local path
  - name: my-subchart
    version: 0.1.0
    repository: file://../my-subchart
  
  # From OCI registry
  - name: my-oci-chart
    version: 1.0.0
    repository: oci://registry.example.com/charts
```

### Download Dependencies
```bash
# Download all dependencies
helm dependency update

# Build with dependencies
helm dependency build

# List dependencies
helm dependency list
```

### Using Dependency Values
```yaml
# my-app/values.yaml
mysql:
  enabled: true
  auth:
    rootPassword: secretpassword
    database: myapp
  primary:
    persistence:
      enabled: true
      size: 8Gi
```

---

## 6. Installing Your Chart

### Local Chart Installation
```bash
# Install from local directory
helm install my-release ./my-app

# Install with custom values
helm install my-release ./my-app --set replicaCount=3

# Install with values file
helm install my-release ./my-app -f values-prod.yaml

# Install with multiple values files
helm install my-release ./my-app -f values.yaml -f values-prod.yaml

# Install with namespace
helm install my-release ./my-app --namespace production --create-namespace

# Install and wait for resources
helm install my-release ./my-app --wait --timeout 5m

# Dry run (preview)
helm install my-release ./my-app --dry-run --debug
```

### Remote Chart Installation
```bash
# Add repository
helm repo add my-repo https://charts.example.com
helm repo update

# Install from repo
helm install my-release my-repo/my-app

# Install specific version
helm install my-release my-repo/my-app --version 1.2.3
```

---

## 7. Upgrading and Managing

### Upgrading Releases
```bash
# Upgrade with new chart version
helm upgrade my-release ./my-app

# Upgrade with new values
helm upgrade my-release ./my-app --set replicaCount=5

# Upgrade or install (if not exists)
helm upgrade --install my-release ./my-app

# Upgrade with atomic rollback on failure
helm upgrade my-release ./my-app --atomic

# Force recreate pods
helm upgrade my-release ./my-app --recreate-pods

# Cleanup on failure
helm upgrade my-release ./my-app --cleanup-on-fail
```

### Rollback
```bash
# Rollback to previous version
helm rollback my-release

# Rollback to specific revision
helm rollback my-release 3

# View history
helm history my-release
```

### Managing Releases
```bash
# List releases
helm list
helm list --all-namespaces
helm list --namespace production

# Get release status
helm status my-release

# Get release values
helm get values my-release
helm get values my-release --all

# Get release manifest
helm get manifest my-release

# Get release notes
helm get notes my-release

# Uninstall release
helm uninstall my-release

# Uninstall and purge history
helm uninstall my-release --no-keep-history
```

---

## Quick Reference

| Command | Description |
|---------|-------------|
| `helm create NAME` | Create a new chart |
| `helm package CHART` | Package chart into tgz |
| `helm lint CHART` | Check chart for errors |
| `helm template CHART` | Render templates locally |
| `helm install NAME CHART` | Install a chart |
| `helm upgrade NAME CHART` | Upgrade a release |
| `helm rollback NAME REVISION` | Rollback to revision |
| `helm uninstall NAME` | Delete release |
| `helm list` | List releases |
| `helm status NAME` | Show release status |
| `helm history NAME` | Show revision history |
| `helm get values NAME` | Get release values |
| `helm get manifest NAME` | Get deployed manifests |
| `helm dependency update` | Download dependencies |
| `helm dependency build` | Rebuild dependencies |
| `helm repo add NAME URL` | Add chart repository |
| `helm repo update` | Update repositories |
| `helm search repo KEYWORD` | Search repository |
| `helm search hub KEYWORD` | Search Helm Hub |

---

## Template Functions Reference

### Built-in Objects
| Object | Description |
|--------|-------------|
| `.Values` | Values from values.yaml |
| `.Release` | Release information |
| `.Chart` | Chart information |
| `.Capabilities` | Cluster capabilities |
| `.Template` | Current template info |

### Common Functions
```yaml
# Default value
{{ .Values.myValue | default "default-value" }}

# Required value (fail if empty)
{{ required "A valid .Values.myValue is required!" .Values.myValue }}

# Quote string
{{ .Values.myValue | quote }}

# Upper/lower case
{{ .Values.myValue | upper }}
{{ .Values.myValue | lower }}

# Replace
{{ .Values.myValue | replace "old" "new" }}

# Truncate
{{ .Values.myValue | trunc 63 }}

# Indent
{{ .Values.myConfig | indent 4 }}
{{ .Values.myConfig | nindent 4 }}

# To YAML
{{ .Values.myObject | toYaml }}

# To JSON
{{ .Values.myObject | toJson }}

# B64 encode/decode
{{ .Values.myValue | b64enc }}
{{ .Values.myValue | b64dec }}
```

### Conditionals and Loops
```yaml
# If statement
{{- if .Values.enabled }}
enabled: true
{{- end }}

# If-else
{{- if .Values.enabled }}
enabled: true
{{- else }}
enabled: false
{{- end }}

# With (change scope)
{{- with .Values.resources }}
resources:
  {{- toYaml . | nindent 2 }}
{{- end }}

# Range (loop)
{{- range .Values.env }}
- name: {{ .name }}
  value: {{ .value | quote }}
{{- end }}

# Define template
{{- define "my-template" -}}
template content
{{- end }}

# Include template
{{- include "my-template" . }}

# Include with nindent
{{- include "my-template" . | nindent 4 }}
```

---

*End of Helm Chart Creation Guide*
