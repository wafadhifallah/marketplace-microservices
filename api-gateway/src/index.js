const http = require('http');
const client = require('prom-client');

const PORT = process.env.GATEWAY_PORT || 3000;
const SERVICE_NAME = 'api-gateway';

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

  if (url === '/health/live' || url === '/health/ready' || url === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    httpRequestsTotal.inc({ service: SERVICE_NAME, method: req.method, route: url, status: 200 });
    return res.end(JSON.stringify({ status: 'ok', service: SERVICE_NAME, probe: url }));
  }

  res.writeHead(200, { 'Content-Type': 'application/json' });
  httpRequestsTotal.inc({ service: SERVICE_NAME, method: req.method, route: url, status: 200 });
  res.end(JSON.stringify({
    message: 'Marketplace API Gateway is running',
    services: {
      users: process.env.USER_SERVICE_GRPC || 'user-service:50051',
      products: process.env.PRODUCT_SERVICE_GRPC || 'product-service:50052',
      orders: process.env.ORDER_SERVICE_GRPC || 'order-service:50053'
    },
    kafka: process.env.KAFKA_BROKER || 'kafka:9092'
  }));
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`${SERVICE_NAME} running on port ${PORT}`);
});
