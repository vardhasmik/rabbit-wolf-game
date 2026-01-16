const express = require('express');
const http = require('http');
const path = require('path');
const { initSockets } = require('./sockets');

const app = express();
const server = http.createServer(app);

app.use(express.static(path.join(__dirname, '../public')));
app.use('/models', express.static(path.join(__dirname, '../models')));

const routes = require('./routes');
app.use(routes);

initSockets(server);

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

