const express = require('express')
const path = require('path')
const app = express()
const request = require('request');

var backendApiUrl = process.env.HOST_IP || ''
var fallbackIp = 'localhost'
const API_GATEWAY_PORT = process.env.API_GATEWAY_PORT || '9999';

function getBackendApiUrl() {
    if (!backendApiUrl) {
        request('https://geolocation-db.com/json/344ec440-6bfc-11eb-a0c0-b5dee9e67313', { json: true, timeout: 5000 }, (err, res, body) => {
            if (err) {
                console.log('Geolocation service failed:', err);
                backendApiUrl = fallbackIp;
                return;
            }
            if (body && body.IPv4) {
                backendApiUrl = body.IPv4;
                console.log('Backend IP set to:', body.IPv4);
            } else {
                backendApiUrl = fallbackIp;
                console.log('No IPv4 in response, using fallback:', fallbackIp);
            }
        });
    }
}
getBackendApiUrl()

app.use(express.static(path.join(__dirname, 'dist')))

app.get('/ping', (req, res) => {
    return res.send('pong')
})

app.get('/myip', (req, res) => {
    return res.json({ url: '' + backendApiUrl, port: API_GATEWAY_PORT });
})

// ---- CORS PROXY ROUTES ----
// All API calls go through this server to avoid CORS issues in the browser
// Use Kubernetes internal service name (not external IP - that doesn't work from inside the cluster)
const ZUUL_INTERNAL = 'http://zuul-api-gateway:9999';

['shoe', 'offer', 'cart', 'wishlist'].forEach(service => {
    app.all(`/${service}*`, (req, res) => {
        const targetUrl = ZUUL_INTERNAL + req.url;
        console.log(`Proxying ${req.method}: ${req.url} -> ${targetUrl}`);
        req.pipe(
            request({ url: targetUrl, method: req.method, timeout: 10000 })
                .on('error', (err) => {
                    console.error('Proxy error:', err.message);
                    res.status(502).json({ error: 'Service unavailable', details: err.message });
                })
        ).pipe(res);
    });
});
// ---------------------------

app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'dist', 'index.html'))
})

const PORT = process.env.PORT || 8080;
app.listen(PORT, () => {
    console.log(`UI App Started...`);
    console.log(`Node Server is running on port ${PORT}.`);
    console.log(`Proxy routes active for: shoe, offer, cart, wishlist`);
});