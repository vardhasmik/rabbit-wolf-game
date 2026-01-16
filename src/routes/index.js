const express = require('express');
const path = require('path');

const router = express.Router();

const sendHtml = file => (req, res) => {
  res.sendFile(path.join(__dirname, '../../public', file));
};

router.get('/', sendHtml('index.html'));

module.exports = router;

