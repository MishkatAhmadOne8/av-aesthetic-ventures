const express = require('express');
const rateLimit = require('express-rate-limit');
const { requireAuth, requireAdmin, verifyCsrf } = require('../middleware/auth');
const { uploadImage } = require('../middleware/upload');

const authCtrl = require('../controllers/authController');
const shopCtrl = require('../controllers/shopController');
const cartCtrl = require('../controllers/cartController');
const orderCtrl = require('../controllers/orderController');
const publicCtrl = require('../controllers/publicController');
const adminCtrl = require('../controllers/adminController');

const router = express.Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many authentication attempts. Please try again later.' }
});

// CSRF verification on all state-changing API requests
router.use(verifyCsrf);

// Auth
router.get('/auth/me', authCtrl.me);
router.post('/auth/register', authLimiter, authCtrl.register);
router.post('/auth/login', authLimiter, authCtrl.login);
router.post('/auth/logout', authCtrl.logout);
router.put('/auth/profile', requireAuth, authCtrl.updateProfile);
router.put('/auth/password', requireAuth, authCtrl.changePassword);

// Catalog & Reviews
router.get('/categories', shopCtrl.listCategories);
router.get('/products', shopCtrl.listProducts);
router.get('/products/:slug', shopCtrl.getProductBySlug);
router.post('/products/:id/reviews', requireAuth, shopCtrl.submitReview);

// Cart & Coupons
router.get('/cart', cartCtrl.getCart);
router.post('/cart/items', cartCtrl.addToCart);
router.patch('/cart/items/:productId', cartCtrl.updateCartItem);
router.delete('/cart/items/:productId', cartCtrl.removeCartItem);
router.post('/coupons/validate', cartCtrl.validateCoupon);

// Wishlist
router.get('/wishlist', requireAuth, cartCtrl.getWishlist);
router.post('/wishlist/:productId', requireAuth, cartCtrl.addToWishlist);
router.delete('/wishlist/:productId', requireAuth, cartCtrl.removeFromWishlist);

// Orders & Checkout
router.post('/orders/checkout', orderCtrl.checkout);
router.get('/orders', requireAuth, orderCtrl.listMyOrders);
router.get('/orders/track/:orderNumber', orderCtrl.trackOrder);

// Blogs, Newsletter, Contact, Privacy
router.get('/blogs', publicCtrl.listBlogs);
router.get('/blogs/:slug', publicCtrl.getBlogBySlug);
router.post('/newsletter', publicCtrl.subscribeNewsletter);
router.post('/contact', publicCtrl.submitContact);
router.post('/privacy/consent', publicCtrl.saveCookieConsent);
router.post('/privacy/request', publicCtrl.submitPrivacyRequest);
router.get('/privacy/export', requireAuth, publicCtrl.exportMyData);

// Admin API (Role-Based Access Control)
router.get('/admin/analytics', requireAdmin, adminCtrl.getAnalytics);
router.get('/admin/products', requireAdmin, adminCtrl.listProducts);
router.post('/admin/products', requireAdmin, adminCtrl.createProduct);
router.put('/admin/products/:id', requireAdmin, adminCtrl.updateProduct);
router.delete('/admin/products/:id', requireAdmin, adminCtrl.deleteProduct);
router.post('/admin/upload', requireAdmin, uploadImage.single('image'), adminCtrl.uploadAsset);

router.get('/admin/categories', requireAdmin, adminCtrl.listCategories);
router.post('/admin/categories', requireAdmin, adminCtrl.createCategory);
router.delete('/admin/categories/:id', requireAdmin, adminCtrl.deleteCategory);

router.get('/admin/orders', requireAdmin, adminCtrl.listOrders);
router.patch('/admin/orders/:id/status', requireAdmin, adminCtrl.updateOrderStatus);

router.get('/admin/customers', requireAdmin, adminCtrl.listCustomers);
router.patch('/admin/customers/:id/toggle', requireAdmin, adminCtrl.toggleCustomerStatus);

router.get('/admin/reviews', requireAdmin, adminCtrl.listReviews);
router.patch('/admin/reviews/:id', requireAdmin, adminCtrl.toggleReviewApproval);
router.delete('/admin/reviews/:id', requireAdmin, adminCtrl.deleteReview);

router.get('/admin/coupons', requireAdmin, adminCtrl.listCoupons);
router.post('/admin/coupons', requireAdmin, adminCtrl.createCoupon);
router.patch('/admin/coupons/:id', requireAdmin, adminCtrl.toggleCoupon);
router.delete('/admin/coupons/:id', requireAdmin, adminCtrl.deleteCoupon);

router.get('/admin/blogs', requireAdmin, adminCtrl.listBlogs);
router.post('/admin/blogs', requireAdmin, adminCtrl.createBlog);
router.put('/admin/blogs/:id', requireAdmin, adminCtrl.updateBlog);
router.delete('/admin/blogs/:id', requireAdmin, adminCtrl.deleteBlog);

router.get('/admin/seo', requireAdmin, adminCtrl.listSeo);
router.put('/admin/seo/:pageKey', requireAdmin, adminCtrl.updateSeo);

router.get('/admin/privacy-requests', requireAdmin, adminCtrl.listPrivacyRequests);
router.patch('/admin/privacy-requests/:id', requireAdmin, adminCtrl.updatePrivacyRequestStatus);

module.exports = router;
