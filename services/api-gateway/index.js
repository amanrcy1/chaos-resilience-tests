const express = require('express');
const axios = require('axios');

const app = express();
const PORT = process.env.PORT || 3000;

const USER_SERVICE_URL = process.env.USER_SERVICE_URL || 'http://localhost:3001';
const ORDER_SERVICE_URL = process.env.ORDER_SERVICE_URL || 'http://localhost:3002';

app.use(express.json());

app.get('/health', (req, res) => {
  res.json({ status: 'healthy', service: 'api-gateway', timestamp: new Date().toISOString() });
});

app.get('/users', async (req, res) => {
  try {
    const response = await axios.get(`${USER_SERVICE_URL}/users`, { timeout: 5000 });
    res.json(response.data);
  } catch (error) {
    const status = error.response ? error.response.status : 503;
    res.status(status).json({
      error: 'Failed to fetch users',
      service: 'user-service',
      message: error.message
    });
  }
});

app.get('/users/:id', async (req, res) => {
  try {
    const response = await axios.get(`${USER_SERVICE_URL}/users/${req.params.id}`, { timeout: 5000 });
    res.json(response.data);
  } catch (error) {
    const status = error.response ? error.response.status : 503;
    res.status(status).json({
      error: `Failed to fetch user ${req.params.id}`,
      service: 'user-service',
      message: error.message
    });
  }
});

app.get('/orders', async (req, res) => {
  try {
    const response = await axios.get(`${ORDER_SERVICE_URL}/orders`, { timeout: 5000 });
    res.json(response.data);
  } catch (error) {
    const status = error.response ? error.response.status : 503;
    res.status(status).json({
      error: 'Failed to fetch orders',
      service: 'order-service',
      message: error.message
    });
  }
});

app.get('/orders/:id', async (req, res) => {
  try {
    const response = await axios.get(`${ORDER_SERVICE_URL}/orders/${req.params.id}`, { timeout: 5000 });
    res.json(response.data);
  } catch (error) {
    const status = error.response ? error.response.status : 503;
    res.status(status).json({
      error: `Failed to fetch order ${req.params.id}`,
      service: 'order-service',
      message: error.message
    });
  }
});

const server = app.listen(PORT, () => {
  console.log(`API Gateway running on port ${PORT}`);
  console.log(`User Service URL: ${USER_SERVICE_URL}`);
  console.log(`Order Service URL: ${ORDER_SERVICE_URL}`);
});

module.exports = { app, server };
