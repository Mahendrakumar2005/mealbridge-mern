const request = require('supertest');
const { setup, teardown, reset } = require('./testDb');
const app = require('../app');
const User = require('../models/User');
const Restaurant = require('../models/Restaurant');
const MenuItem = require('../models/MenuItem');
const Order = require('../models/Order');
const SurplusListing = require('../models/SurplusListing');
const SurplusReservation = require('../models/SurplusReservation');
const authService = require('../services/authService');

beforeAll(async () => {
  await setup();
});

afterAll(async () => {
  await teardown();
});

beforeEach(async () => {
  await reset();
});

const register = async (email, password, role = 'customer') => {
  const res = await request(app).post('/api/auth/register').send({ name: 'Test User', email, password, role });
  return { status: res.status, body: res.body, token: res.body.data?.token };
};

const createToken = async (email, role) => {
  const user = await User.create({ name: 'Test User', email, passwordHash: 'unused', role });
  return authService.generateToken(user);
};

describe('Authentication', () => {
  test('registers a customer', async () => {
    const res = await request(app).post('/api/auth/register').send({ name: 'A', email: 'a@b.com', password: 'secret1', role: 'customer' });
    expect(res.status).toBe(201);
    expect(res.body.data.user.role).toBe('customer');
    expect(res.body.data.token).toBeDefined();
  });

  test('duplicate registration fails', async () => {
    await request(app).post('/api/auth/register').send({ name: 'A', email: 'dup@b.com', password: 'secret1' });
    const res = await request(app).post('/api/auth/register').send({ name: 'A', email: 'dup@b.com', password: 'secret1' });
    expect(res.status).toBe(409);
  });

  test('invalid login fails', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: 'x@y.com', password: 'wrong' });
    expect(res.status).toBe(401);
  });

  test('admin role cannot self-register', async () => {
    const res = await request(app).post('/api/auth/register').send({ name: 'A', email: 'admin@b.com', password: 'secret1', role: 'admin' });
    expect(res.status).toBe(400);
  });
});

describe('Authorization', () => {
  test('analytics endpoint requires administrator access', async () => {
    const anonymous = await request(app).get('/api/analytics/stats');
    expect(anonymous.status).toBe(401);

    const customer = await register('analytics-customer@b.com', 'secret1');
    const customerRes = await request(app).get('/api/analytics/stats').set('Authorization', `Bearer ${customer.token}`);
    expect(customerRes.status).toBe(403);

    const owner = await register('analytics-owner@b.com', 'secret1', 'owner');
    const ownerRes = await request(app).get('/api/analytics/stats').set('Authorization', `Bearer ${owner.token}`);
    expect(ownerRes.status).toBe(403);

    const admin = await User.create({ name: 'Analytics Admin', email: 'analytics-admin@b.com', passwordHash: await authService.hashPassword('adminpass'), role: 'admin' });
    const login = await request(app).post('/api/auth/login').send({ email: 'analytics-admin@b.com', password: 'adminpass' });
    const adminRes = await request(app).get('/api/analytics/stats').set('Authorization', `Bearer ${login.body.data.token}`);
    expect(adminRes.status).toBe(200);
  });

  test('customer cannot access admin endpoint', async () => {
    const reg = await register('c@b.com', 'secret1');
    const res = await request(app).get('/api/admin/users').set('Authorization', `Bearer ${reg.token}`);
    expect(res.status).toBe(403);
  });

  test('owner cannot create menu item for another restaurant', async () => {
    const owner1 = await register('o1@b.com', 'secret1', 'owner');
    const res1 = await request(app).post('/api/restaurants').set('Authorization', `Bearer ${owner1.token}`).send({ name: 'R1', address: 'A', cuisine: 'Italian' });
    expect(res1.status).toBe(201);
    const restaurant1 = res1.body.data.restaurant;
    const owner2 = await register('o2@b.com', 'secret1', 'owner');
    const res2 = await request(app).post('/api/restaurants').set('Authorization', `Bearer ${owner2.token}`).send({ name: 'R2', address: 'B', cuisine: 'Chinese' });
    const restaurant2 = res2.body.data.restaurant;
    const res = await request(app).post('/api/menu').set('Authorization', `Bearer ${owner1.token}`).send({ restaurantId: restaurant2._id, name: 'X', category: 'Dessert', price: 5 });
    expect(res.status).toBe(403);
  });
});

describe('Menu CRUD', () => {
  test('owner can create, update, delete menu item', async () => {
    const owner = await register('o@b.com', 'secret1', 'owner');
    const res = await request(app).post('/api/restaurants').set('Authorization', `Bearer ${owner.token}`).send({ name: 'R', address: 'A', cuisine: 'Italian' });
    const restaurant = res.body.data.restaurant;
    let res2 = await request(app).post('/api/menu').set('Authorization', `Bearer ${owner.token}`).send({ restaurantId: restaurant._id, name: 'Pizza', category: 'Main', price: 10 });
    expect(res2.status).toBe(201);
    const itemId = res2.body.data.item._id;
    res2 = await request(app).patch(`/api/menu/${itemId}`).set('Authorization', `Bearer ${owner.token}`).send({ price: 12 });
    expect(res2.status).toBe(200);
    expect(res2.body.data.item.price).toBe(12);
    res2 = await request(app).delete(`/api/menu/${itemId}`).set('Authorization', `Bearer ${owner.token}`);
    expect(res2.status).toBe(200);
  });
});

describe('Orders', () => {
  test('customer can place order and owner can process status transitions', async () => {
    const owner = await register('owner@b.com', 'secret1', 'owner');
    const res = await request(app).post('/api/restaurants').set('Authorization', `Bearer ${owner.token}`).send({ name: 'R', address: 'A', cuisine: 'Italian' });
    const restaurant = res.body.data.restaurant;
    await Restaurant.findByIdAndUpdate(restaurant._id, { approvalStatus: 'approved', active: true });
    const itemRes = await request(app).post('/api/menu').set('Authorization', `Bearer ${owner.token}`).send({ restaurantId: restaurant._id, name: 'Pizza', category: 'Main', price: 10 });
    const menuItem = itemRes.body.data.item;
    const customer = await register('cust@b.com', 'secret1');
    const orderRes = await request(app).post('/api/orders').set('Authorization', `Bearer ${customer.token}`).send({ restaurantId: restaurant._id, items: [{ menuItemId: menuItem._id, quantity: 2 }] });
    expect(orderRes.status).toBe(201);
    const order = orderRes.body.data.order;
    expect(order.total).toBe(20);
    let res2 = await request(app).patch(`/api/orders/${order._id}/status`).set('Authorization', `Bearer ${owner.token}`).send({ status: 'accepted' });
    expect(res2.status).toBe(200);
    expect(res2.body.data.order.status).toBe('accepted');
    res2 = await request(app).patch(`/api/orders/${order._id}/status`).set('Authorization', `Bearer ${owner.token}`).send({ status: 'ready' });
    expect(res2.status).toBe(400);
    const cancelRes = await request(app).patch(`/api/orders/${order._id}/cancel`).set('Authorization', `Bearer ${customer.token}`).send({});
    expect(cancelRes.status).toBe(400);
    res2 = await request(app).patch(`/api/orders/${order._id}/status`).set('Authorization', `Bearer ${owner.token}`).send({ status: 'preparing' });
    expect(res2.status).toBe(200);
    res2 = await request(app).patch(`/api/orders/${order._id}/status`).set('Authorization', `Bearer ${owner.token}`).send({ status: 'ready' });
    expect(res2.status).toBe(200);
    res2 = await request(app).patch(`/api/orders/${order._id}/status`).set('Authorization', `Bearer ${owner.token}`).send({ status: 'completed' });
    expect(res2.status).toBe(200);
    expect(res2.body.data.order.status).toBe('completed');
  });

  test('customer cannot order from pending or inactive restaurants', async () => {
    const owner = await register('order-status-owner@b.com', 'secret1', 'owner');
    const restaurant = (await request(app).post('/api/restaurants').set('Authorization', `Bearer ${owner.token}`).send({ name: 'Pending R', address: 'A', cuisine: 'Italian' })).body.data.restaurant;
    const menuItem = (await request(app).post('/api/menu').set('Authorization', `Bearer ${owner.token}`).send({ restaurantId: restaurant._id, name: 'Pizza', category: 'Main', price: 10 })).body.data.item;
    const customer = await register('order-status-customer@b.com', 'secret1');
    const order = () => request(app).post('/api/orders').set('Authorization', `Bearer ${customer.token}`).send({ restaurantId: restaurant._id, items: [{ menuItemId: menuItem._id, quantity: 1 }] });

    expect((await order()).status).toBe(404);
    await Restaurant.findByIdAndUpdate(restaurant._id, { approvalStatus: 'approved', active: false });
    expect((await order()).status).toBe(404);
    await Restaurant.findByIdAndUpdate(restaurant._id, { active: true });
    expect((await order()).status).toBe(201);
  });
});

describe('Surplus', () => {
  test('listing creation, reservation, cancellation, collection', async () => {
    const owner = await register('owner2@b.com', 'secret1', 'owner');
    const res = await request(app).post('/api/restaurants').set('Authorization', `Bearer ${owner.token}`).send({ name: 'R', address: 'A', cuisine: 'Italian' });
    const restaurant = res.body.data.restaurant;
    const now = Date.now();
    const pickupStart = new Date(now + 3600000).toISOString();
    const pickupEnd = new Date(now + 7200000).toISOString();
    const listingRes = await request(app).post('/api/surplus').set('Authorization', `Bearer ${owner.token}`).send({ restaurantId: restaurant._id, title: 'Surplus Pizza', description: 'Discounted', originalPrice: 10, discountedPrice: 5, availableQuantity: 5, pickupStart, pickupEnd });
    expect(listingRes.status).toBe(201);
    const listing = listingRes.body.data.listing;
    expect(listing.discountPercentage).toBe(50);
    const badRes = await request(app).post('/api/surplus').set('Authorization', `Bearer ${owner.token}`).send({ restaurantId: restaurant._id, title: 'X', originalPrice: 5, discountedPrice: 10, availableQuantity: 1, pickupStart, pickupEnd });
    expect(badRes.status).toBe(400);
    const customer = await register('cust2@b.com', 'secret1');
    const ownerAliasReserve = await request(app).post('/api/surplus/reserve').set('Authorization', `Bearer ${owner.token}`).send({ listingId: listing._id, quantity: 1 });
    expect(ownerAliasReserve.status).toBe(403);
    const ownerCanonicalReserve = await request(app).post('/api/reservations/reserve').set('Authorization', `Bearer ${owner.token}`).send({ listingId: listing._id, quantity: 1 });
    expect(ownerCanonicalReserve.status).toBe(403);
    const invalidCanonicalReserve = await request(app).post('/api/reservations/reserve').set('Authorization', `Bearer ${customer.token}`).send({ listingId: 'bad-id', quantity: 1 });
    expect(invalidCanonicalReserve.status).toBe(400);
    const reserveRes = await request(app).post('/api/surplus/reserve').set('Authorization', `Bearer ${customer.token}`).send({ listingId: listing._id, quantity: 2 });
    expect(reserveRes.status).toBe(201);
    const reservation = reserveRes.body.data.reservation;
    const overRes = await request(app).post('/api/surplus/reserve').set('Authorization', `Bearer ${customer.token}`).send({ listingId: listing._id, quantity: 4 });
    expect(overRes.status).toBe(400);
    const cancelRes = await request(app).patch(`/api/reservations/${reservation._id}/cancel`).set('Authorization', `Bearer ${customer.token}`).send({});
    expect(cancelRes.status).toBe(200);
    const updatedListing = await SurplusListing.findById(listing._id);
    expect(updatedListing.reservedQuantity).toBe(0);
    const reserve2 = await request(app).post('/api/reservations/reserve').set('Authorization', `Bearer ${customer.token}`).send({ listingId: listing._id, quantity: 2 });
    const reservation2 = reserve2.body.data.reservation;
    const collectRes = await request(app).patch(`/api/reservations/${reservation2._id}/collect`).set('Authorization', `Bearer ${owner.token}`).send({});
    expect(collectRes.status).toBe(200);
    const finalListing = await SurplusListing.findById(listing._id);
    expect(finalListing.collectedQuantity).toBe(2);
    expect(finalListing.reservedQuantity).toBe(0);

    const aliasCancel = await request(app).patch(`/api/surplus/${reservation._id}/cancel`).set('Authorization', `Bearer ${customer.token}`).send({});
    expect(aliasCancel.status).toBe(404);
    const aliasCollect = await request(app).patch(`/api/surplus/${reservation2._id}/collect`).set('Authorization', `Bearer ${owner.token}`).send({});
    expect(aliasCollect.status).toBe(404);
  });
});

describe('Visibility', () => {
  test('owner can see orders for their restaurants', async () => {
    const owner = await register('owner3@b.com', 'secret1', 'owner');
    const res = await request(app).post('/api/restaurants').set('Authorization', `Bearer ${owner.token}`).send({ name: 'R', address: 'A', cuisine: 'Italian' });
    const restaurant = res.body.data.restaurant;
    await Restaurant.findByIdAndUpdate(restaurant._id, { approvalStatus: 'approved', active: true });
    const itemRes = await request(app).post('/api/menu').set('Authorization', `Bearer ${owner.token}`).send({ restaurantId: restaurant._id, name: 'Pizza', category: 'Main', price: 10 });
    const menuItem = itemRes.body.data.item;
    const customer = await register('cust3@b.com', 'secret1');
    const orderRes = await request(app).post('/api/orders').set('Authorization', `Bearer ${customer.token}`).send({ restaurantId: restaurant._id, items: [{ menuItemId: menuItem._id, quantity: 1 }] });
    expect(orderRes.status).toBe(201);
    const orderId = orderRes.body.data.order._id;
    const ordersRes = await request(app).get('/api/orders').set('Authorization', `Bearer ${owner.token}`);
    expect(ordersRes.status).toBe(200);
    expect(ordersRes.body.data.orders.some((o) => o._id === orderId)).toBe(true);
  });

  test('customer and owner can see reservations for their accessible set', async () => {
    const owner = await register('owner4@b.com', 'secret1', 'owner');
    const res = await request(app).post('/api/restaurants').set('Authorization', `Bearer ${owner.token}`).send({ name: 'R', address: 'A', cuisine: 'Italian' });
    const restaurant = res.body.data.restaurant;
    const now = Date.now();
    const pickupStart = new Date(now + 3600000).toISOString();
    const pickupEnd = new Date(now + 7200000).toISOString();
    const listingRes = await request(app).post('/api/surplus').set('Authorization', `Bearer ${owner.token}`).send({ restaurantId: restaurant._id, title: 'S', originalPrice: 10, discountedPrice: 5, availableQuantity: 5, pickupStart, pickupEnd });
    const listing = listingRes.body.data.listing;
    const customer = await register('cust4@b.com', 'secret1');
    const reserveRes = await request(app).post('/api/surplus/reserve').set('Authorization', `Bearer ${customer.token}`).send({ listingId: listing._id, quantity: 1 });
    expect(reserveRes.status).toBe(201);
    const customerRes = await request(app).get('/api/reservations').set('Authorization', `Bearer ${customer.token}`);
    expect(customerRes.status).toBe(200);
    expect(customerRes.body.data.reservations.length).toBe(1);
    const ownerRes = await request(app).get('/api/reservations').set('Authorization', `Bearer ${owner.token}`);
    expect(ownerRes.status).toBe(200);
    expect(ownerRes.body.data.reservations.length).toBe(1);
  });
});

describe('Admin', () => {
  test('admin can list users', async () => {
    const admin = await User.create({ name: 'Admin', email: 'admin@b.com', passwordHash: await authService.hashPassword('adminpass'), role: 'admin' });
    const loginRes = await request(app).post('/api/auth/login').send({ email: 'admin@b.com', password: 'adminpass' });
    expect(loginRes.status).toBe(200);
    const adminToken = loginRes.body.data.token;
    const reg = await register('c@b.com', 'secret1');
    const res = await request(app).get('/api/admin/users').set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data.users.length).toBeGreaterThanOrEqual(1);
  });
});

describe('Hardening and integration fixes', () => {
  test('menu query filters by restaurantId', async () => {
    const owner = await register('menuowner@b.com', 'secret1', 'owner');
    const r1 = (await request(app).post('/api/restaurants').set('Authorization', `Bearer ${owner.token}`).send({ name: 'R1', address: 'A', cuisine: 'Italian' })).body.data.restaurant;
    const r2 = (await request(app).post('/api/restaurants').set('Authorization', `Bearer ${owner.token}`).send({ name: 'R2', address: 'B', cuisine: 'Asian' })).body.data.restaurant;
    await Restaurant.updateMany({ _id: { $in: [r1._id, r2._id] } }, { approvalStatus: 'approved', active: true });
    await request(app).post('/api/menu').set('Authorization', `Bearer ${owner.token}`).send({ restaurantId: r1._id, name: 'Pasta', category: 'Main', price: 9 });
    await request(app).post('/api/menu').set('Authorization', `Bearer ${owner.token}`).send({ restaurantId: r2._id, name: 'Noodles', category: 'Main', price: 8 });
    const res = await request(app).get('/api/menu').query({ restaurantId: r1._id });
    expect(res.status).toBe(200);
    expect(res.body.data.items).toHaveLength(1);
    expect(res.body.data.items[0].name).toBe('Pasta');
  });

  test('menu visibility follows restaurant status and requester role', async () => {
    const ownerToken = await createToken('visibility-owner@b.com', 'owner');
    const otherOwnerToken = await createToken('visibility-other@b.com', 'owner');
    const customerToken = await createToken('visibility-customer@b.com', 'customer');
    const adminToken = await createToken('visibility-admin@b.com', 'admin');

    const pendingRes = await request(app).post('/api/restaurants').set('Authorization', `Bearer ${ownerToken}`).send({ name: 'Pending Menu', address: 'A', cuisine: 'Italian' });
    const pending = pendingRes.body.data.restaurant;
    await request(app).post('/api/menu').set('Authorization', `Bearer ${ownerToken}`).send({ restaurantId: pending._id, name: 'Pending Pizza', category: 'Main', price: 10 });

    const inactiveRes = await request(app).post('/api/restaurants').set('Authorization', `Bearer ${ownerToken}`).send({ name: 'Inactive Menu', address: 'B', cuisine: 'Asian' });
    const inactive = inactiveRes.body.data.restaurant;
    await Restaurant.findByIdAndUpdate(inactive._id, { approvalStatus: 'approved', active: false });
    await request(app).post('/api/menu').set('Authorization', `Bearer ${ownerToken}`).send({ restaurantId: inactive._id, name: 'Inactive Soup', category: 'Main', price: 8 });

    const approvedRes = await request(app).post('/api/restaurants').set('Authorization', `Bearer ${ownerToken}`).send({ name: 'Approved Menu', address: 'C', cuisine: 'Mexican' });
    const approved = approvedRes.body.data.restaurant;
    await Restaurant.findByIdAndUpdate(approved._id, { approvalStatus: 'approved', active: true });
    await request(app).post('/api/menu').set('Authorization', `Bearer ${ownerToken}`).send({ restaurantId: approved._id, name: 'Approved Tacos', category: 'Main', price: 12 });

    expect((await request(app).get(`/api/menu?restaurantId=${pending._id}`)).status).toBe(404);
    expect((await request(app).get(`/api/menu?restaurantId=${pending._id}`).set('Authorization', `Bearer ${customerToken}`)).status).toBe(404);
    expect((await request(app).get(`/api/menu?restaurantId=${pending._id}`).set('Authorization', `Bearer ${ownerToken}`)).status).toBe(200);
    expect((await request(app).get(`/api/menu?restaurantId=${pending._id}`).set('Authorization', `Bearer ${otherOwnerToken}`)).status).toBe(403);
    expect((await request(app).get(`/api/menu?restaurantId=${pending._id}`).set('Authorization', `Bearer ${adminToken}`)).status).toBe(200);

    expect((await request(app).get(`/api/menu?restaurantId=${inactive._id}`).set('Authorization', `Bearer ${customerToken}`)).status).toBe(404);
    expect((await request(app).get(`/api/menu?restaurantId=${inactive._id}`).set('Authorization', `Bearer ${ownerToken}`)).status).toBe(200);

    const publicList = await request(app).get('/api/menu');
    expect(publicList.body.data.items.some((item) => item.name === 'Approved Tacos')).toBe(true);
    expect(publicList.body.data.items.some((item) => item.name === 'Pending Pizza')).toBe(false);
    expect(publicList.body.data.items.some((item) => item.name === 'Inactive Soup')).toBe(false);

    const ownerList = await request(app).get('/api/menu').set('Authorization', `Bearer ${ownerToken}`);
    expect(ownerList.body.data.items.map((item) => item.name).sort()).toEqual(['Approved Tacos', 'Inactive Soup', 'Pending Pizza']);

    const adminList = await request(app).get('/api/menu').set('Authorization', `Bearer ${adminToken}`);
    expect(adminList.body.data.items).toHaveLength(3);
  });

  test('profile update cannot escalate role or status', async () => {
    const customer = await register('profile@b.com', 'secret1');
    const res = await request(app).patch('/api/users/me').set('Authorization', `Bearer ${customer.token}`).send({ role: 'admin', status: 'suspended', name: 'Updated' });
    expect(res.status).toBe(200);
    expect(res.body.data.user.role).toBe('customer');
    expect(res.body.data.user.status).toBe('active');
    expect(res.body.data.user.name).toBe('Updated');
    expect(res.body.data.user.passwordHash).toBeUndefined();
  });

  test('owner sees their own pending restaurant', async () => {
    const owner = await register('pendingowner@b.com', 'secret1', 'owner');
    const created = await request(app).post('/api/restaurants').set('Authorization', `Bearer ${owner.token}`).send({ name: 'Pending Place', address: 'A', cuisine: 'Italian' });
    expect(created.status).toBe(201);
    const ownerList = await request(app).get('/api/restaurants').set('Authorization', `Bearer ${owner.token}`);
    expect(ownerList.body.data.restaurants.some((r) => r._id === created.body.data.restaurant._id)).toBe(true);
    const publicList = await request(app).get('/api/restaurants');
    expect(publicList.body.data.restaurants.some((r) => r._id === created.body.data.restaurant._id)).toBe(false);
  });

  test('admin can approve and reject restaurants', async () => {
    const admin = await User.create({ name: 'Admin', email: 'admin2@b.com', passwordHash: await authService.hashPassword('adminpass'), role: 'admin' });
    const adminToken = (await request(app).post('/api/auth/login').send({ email: 'admin2@b.com', password: 'adminpass' })).body.data.token;
    const owner = await register('approveowner@b.com', 'secret1', 'owner');
    const created = (await request(app).post('/api/restaurants').set('Authorization', `Bearer ${owner.token}`).send({ name: 'Approve Me', address: 'A', cuisine: 'Italian' })).body.data.restaurant;
    const approved = await request(app).patch(`/api/restaurants/${created._id}/approve`).set('Authorization', `Bearer ${adminToken}`);
    expect(approved.status).toBe(200);
    expect(approved.body.data.restaurant.approvalStatus).toBe('approved');
    const rejected = await request(app).patch(`/api/restaurants/${created._id}/reject`).set('Authorization', `Bearer ${adminToken}`);
    expect(rejected.body.data.restaurant.approvalStatus).toBe('rejected');
  });

  test('malformed identifiers return 400 instead of 500', async () => {
    const customer = await register('cast-customer@b.com', 'secret1');
    const res = await request(app)
      .patch('/api/orders/not-an-object-id/status')
      .set('Authorization', `Bearer ${customer.token}`)
      .send({ status: 'accepted' });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toBe('Invalid request data');
  });
});
