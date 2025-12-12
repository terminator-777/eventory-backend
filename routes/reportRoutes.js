const express = require("express");
const router = express.Router();
const { generateAdminReport } = require("../controllers/reportController");

// PDF admina
router.post("/generate", generateAdminReport);

module.exports = router;
