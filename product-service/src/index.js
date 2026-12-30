const http = require('http');
const client = require('prom-client');

const PORT = process.env.PRODUCT_SERVICE_PORT || 50052;
const SERVICE_NAME = 'product-service';

const register = new client.Registry();
client.collectDefaultMetrics({ register });

const httpRequestsTotal = new client.Counter({
  name: 'http_requests_total',
  help: 'Total des requetes HTTP',
  labelNames: ['service', 'method', 'route', 'status'],
  registers: [register]
});

const server = http.createServer(async (req, res) => {
  const url = req.url.split('?')[0];

  if (url === '/metrics') {
    res.writeHead(200, { 'Content-Type': register.contentType });
    return res.end(await register.metrics());
  }

  res.writeHead(200, { 'Content-Type': 'application/json' });
  httpRequestsTotal.inc({ service: SERVICE_NAME, method: req.method, route: url, status: 200 });
  res.end(JSON.stringify({ status: 'ok', service: SERVICE_NAME, probe: url }));
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(SERVICE_NAME + ' running on port ' + PORT);
});
