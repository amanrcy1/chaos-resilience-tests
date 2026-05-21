const express = require('express');

const app = express();
const PORT = process.env.PORT || 3002;

const orders = [
  { id: 1, userId: 1, product: 'Laptop Pro', amount: 1299.99, status: 'delivered' },
  { id: 2, userId: 2, product: 'Wireless Mouse', amount: 49.99, status: 'shipped' },
  { id: 3, userId: 1, product: 'USB-C Hub', amount: 79.99, status: 'processing' },
  { id: 4, userId: 3, product: 'Mechanical Keyboard', amount: 159.99, status: 'delivered' },
  { id: 5, userId: 4, product: 'Monitor Stand', amount: 89.99, status: 'shipped' }
];

app.use(express.json());

app.get('/health', (req, res) => {
  res.json({ status: 'healthy', service: 'order-service', timestamp: new Date().toISOString() });
});

app.get('/orders', (req, res) => {
  res.json({ orders, total: orders.length });
});

app.get('/orders/:id', (req, res) => {
  const id = parseInt(req.params.id, 10);
  const order = orders.find((o) => o.id === id);

  if (!order) {
    return res.status(404).json({ error: 'Order not found', id });
  }

  res.json(order);
});

const server = app.listen(PORT, () => {
  console.log(`Order Service running on port ${PORT}`);
});

module.exports = { app, server };
