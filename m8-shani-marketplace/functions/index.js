const { onCall, HttpsError } = require('firebase-functions/v2/https');
const { setGlobalOptions } = require('firebase-functions/v2');
const { initializeApp } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');
const { getFirestore, FieldValue } = require('firebase-admin/firestore');
initializeApp();
setGlobalOptions({ region: 'asia-south1', maxInstances: 5 });
const db = getFirestore();
function requireAdmin(request) {
  if (!request.auth || request.auth.token.admin !== true) throw new HttpsError('permission-denied', 'Administrator access required.');
}
exports.approveSeller = onCall(async request => {
  requireAdmin(request);
  const uid = String(request.data.uid || '');
  if (!uid) throw new HttpsError('invalid-argument', 'Seller UID is required.');
  const application = db.collection('sellerApplications').doc(uid);
  const snap = await application.get();
  if (!snap.exists || snap.data().status !== 'pending') throw new HttpsError('failed-precondition', 'No pending seller application found.');
  const user = await getAuth().getUser(uid);
  await getAuth().setCustomUserClaims(uid, { ...(user.customClaims || {}), seller: true });
  await db.collection('users').doc(uid).set({ role: 'seller', accountStatus: 'active', updatedAt: FieldValue.serverTimestamp() }, { merge: true });
  await application.update({ status: 'approved', reviewedBy: request.auth.uid, reviewedAt: FieldValue.serverTimestamp() });
  return { success: true };
});
exports.approveProduct = onCall(async request => {
  requireAdmin(request);
  const productId = String(request.data.productId || '');
  if (!productId) throw new HttpsError('invalid-argument', 'Product ID is required.');
  const ref = db.collection('products').doc(productId);
  const snap = await ref.get();
  if (!snap.exists || snap.data().status !== 'pending') throw new HttpsError('failed-precondition', 'Product is not pending approval.');
  await ref.update({ status: 'approved', approvedBy: request.auth.uid, approvedAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp() });
  return { success: true };
});
exports.createOrder = onCall(async request => {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Please sign in before placing an order.');
  const customer = request.data.customer || {};
  const rawItems = request.data.items;
  if (!Array.isArray(rawItems) || rawItems.length < 1 || rawItems.length > 20) throw new HttpsError('invalid-argument', 'Order must contain 1–20 products.');
  if (!customer.name || !customer.phone || !customer.address) throw new HttpsError('invalid-argument', 'Name, phone and delivery address are required.');
  const normalized = [];
  let subtotal = 0;
  for (const item of rawItems) {
    const productId = String(item.productId || '');
    const quantity = Number(item.quantity || 0);
    if (!productId || !Number.isInteger(quantity) || quantity < 1 || quantity > 50) throw new HttpsError('invalid-argument', 'Invalid product or quantity.');
    const snap = await db.collection('products').doc(productId).get();
    if (!snap.exists) throw new HttpsError('not-found', 'A selected product no longer exists.');
    const p = snap.data();
    if (p.status !== 'approved' || Number(p.stock) < quantity) throw new HttpsError('failed-precondition', `${p.name} is unavailable or has insufficient stock.`);
    const unitPrice = Number(p.price);
    subtotal += unitPrice * quantity;
    normalized.push({ productId, productName: p.name, quantity, unitPrice, sellerId: p.sellerId || null });
  }
  const orderRef = db.collection('orders').doc();
  await orderRef.set({ customerUid: request.auth.uid, customerName: String(customer.name).slice(0,100), customerPhone: String(customer.phone).slice(0,30), deliveryAddress: String(customer.address).slice(0,500), items: normalized, subtotal, deliveryFee: 0, total: subtotal, paymentMethod: 'cash_on_delivery', paymentStatus: 'unpaid', orderStatus: 'pending', deliveryStatus: 'not_dispatched', createdAt: FieldValue.serverTimestamp() });
  return { orderId: orderRef.id, total: subtotal };
});
exports.updateOrderStatus = onCall(async request => {
  requireAdmin(request);
  const orderId = String(request.data.orderId || '');
  const status = String(request.data.status || '');
  const allowed = ['pending', 'confirmed', 'processing', 'ready_for_dispatch', 'dispatched', 'delivered', 'cancelled'];
  if (!orderId || !allowed.includes(status)) throw new HttpsError('invalid-argument', 'Invalid order or status.');
  const ref = db.collection('orders').doc(orderId);
  const snap = await ref.get();
  if (!snap.exists) throw new HttpsError('not-found', 'Order not found.');
  await ref.update({ orderStatus: status, deliveryStatus: status, updatedAt: FieldValue.serverTimestamp(), updatedBy: request.auth.uid });
  return { success: true };
});
