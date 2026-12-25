const express = require('express');
const { listProducts, listCategories, getProduct } = require('../controllers/product.controller');

const router = express.Router();

router.get('/', listProducts);
router.get('/categories', listCategories);
router.get('/:idOrSlug', getProduct);

module.exports = router;
