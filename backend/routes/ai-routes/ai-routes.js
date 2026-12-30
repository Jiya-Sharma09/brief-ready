const express = require('express');
const router = express.Router();

const { analyzeProject } = require('../../controller/ai-controller');

router.post('/analyze', analyzeProject);

module.exports = router;