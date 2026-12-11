// controllers/admin.controller.ts
import { Request, Response } from 'express';
import mongoose from 'mongoose';
import { Admin, IAdmin } from '../models/admin.model';
import { Product } from '../models/product.model';
import { generateToken } from '../utils/jwt.utils';
import { AppError } from '../utils/error.utils';
import { asyncHandler } from '../utils/asyncHandler.utils';

const toAdminResponse = (admin: IAdmin) => ({
  _id: admin._id.toString(),
  username: admin.username,
  fullName: admin.fullName || admin.username,
  email: admin.email,
  role: admin.role,
  status: admin.status,
  createdAt: admin.createdAt,
});

// POST /api/admin/login  body: { username | email, password }. "username" may hold either.
export const adminLogin = asyncHandler(async (req: Request, res: Response) => {
  const login = String(req.body.email || req.body.username || '').trim();
  const password = String(req.body.password || '');

  if (!login || !password) {
    throw new AppError('Please provide your email and password', 400, 'BAD_REQUEST');
  }

  const admin = (await Admin.findOne({
    $or: [{ email: login.toLowerCase() }, { username: login }],
  }).select('+password')) as IAdmin | null;

  if (!admin || !(await admin.correctPassword(password, admin.password))) {
    throw new AppError('Incorrect email or password', 401, 'UNAUTHORIZED');
  }

  if (admin.status !== 'active') {
    throw new AppError('Your account is not active', 403, 'FORBIDDEN');
  }

  const token = generateToken({ userId: admin._id.toString() });

  res.status(200).json({
    status: 'success',
    token,
    data: { user: toAdminResponse(admin) },
  });
});

// GET /api/admin/me: validates a stored session and returns the current admin.
export const getCurrentAdmin = asyncHandler(async (req: Request, res: Response) => {
  const admin = (await Admin.findById(req.user?.userId)) as IAdmin | null;
  if (!admin) throw new AppError('Admin not found', 404, 'NOT_FOUND');
  res.status(200).json({ status: 'success', data: { user: toAdminResponse(admin) } });
});

type AnyDoc = Record<string, any>;

// Orders in the database come in two shapes (current and an older import), so read both.
const orderTotal = (o: AnyDoc): number => Number(o.totalAmount ?? o.subtotal ?? 0) || 0;
const isCancelled = (o: AnyDoc) => String(o.status || '').toLowerCase().includes('cancel');

// GET /api/admin/stats: real figures for the dashboard, straight from the database.
export const getDashboardStats = asyncHandler(async (_req: Request, res: Response) => {
  const db = mongoose.connection.db;
  if (!db) throw new AppError('Database not connected', 503, 'DB_UNAVAILABLE');

  const ordersCol = db.collection('orders');
  const usersCol = db.collection('users');

  const [
    totalProducts,
    inStock,
    featured,
    byCategory,
    recentProducts,
    totalUsers,
    allOrders,
    totalReviews,
  ] = await Promise.all([
    Product.countDocuments(),
    Product.countDocuments({ inStock: true }),
    Product.countDocuments({ featured: true }),
    Product.aggregate([
      { $group: { _id: '$category', count: { $sum: 1 }, value: { $sum: '$price' } } },
      { $sort: { count: -1 } },
    ]),
    Product.find().sort({ createdAt: -1 }).limit(5).select('id name price images category inStock createdAt'),
    usersCol.countDocuments(),
    ordersCol.find({}).sort({ createdAt: -1 }).toArray(),
    db.collection('reviews').countDocuments(),
  ]);

  const activeOrders = allOrders.filter((o) => !isCancelled(o));
  const revenue = activeOrders.reduce((sum, o) => sum + orderTotal(o), 0);

  const statusCounts: Record<string, number> = {};
  for (const o of allOrders) {
    const status = String(o.status || 'unknown');
    statusCounts[status] = (statusCounts[status] || 0) + 1;
  }

  // Resolve customer names for the latest orders.
  const recent = allOrders.slice(0, 5);
  const userIds = recent.map((o) => o.userId).filter(Boolean);
  const users = userIds.length
    ? await usersCol.find({ _id: { $in: userIds } }, { projection: { fullName: 1, name: 1, email: 1 } }).toArray()
    : [];
  const userName = new Map(users.map((u) => [String(u._id), u.fullName || u.name || u.email || 'Customer']));

  const recentOrders = recent.map((o) => {
    const addr = o.shippingAddress || {};
    const shipName = [addr.firstName, addr.lastName].filter(Boolean).join(' ');
    return {
      _id: String(o._id),
      customer: shipName || userName.get(String(o.userId)) || 'Customer',
      amount: orderTotal(o),
      status: String(o.status || 'unknown'),
      itemCount: (o.items || o.products || []).reduce((n: number, i: AnyDoc) => n + (Number(i.quantity) || 1), 0),
      date: o.createdAt || o.orderDate,
    };
  });

  res.status(200).json({
    status: 'success',
    data: {
      products: {
        total: totalProducts,
        inStock,
        outOfStock: totalProducts - inStock,
        featured,
        byCategory: byCategory.map((c) => ({ category: c._id || 'Uncategorised', count: c.count, value: c.value })),
        recent: recentProducts,
      },
      orders: {
        total: allOrders.length,
        active: activeOrders.length,
        cancelled: allOrders.length - activeOrders.length,
        revenue,
        statusCounts,
        recent: recentOrders,
      },
      users: { total: totalUsers },
      reviews: { total: totalReviews },
      generatedAt: new Date().toISOString(),
    },
  });
});

// Get all admins (additional controller for admin management)
export const getAllAdmins = asyncHandler(async (req: Request, res: Response) => {
  const admins = await Admin.find().select('-password');
  
  res.status(200).json({
    status: 'success',
    results: admins.length,
    data: {
      admins
    }
  });
});

// Create new admin
export const createAdmin = asyncHandler(async (req: Request, res: Response) => {
  const { username, email, password, role } = req.body;

  // Check if admin already exists
  const existingAdmin = await Admin.findOne({
    $or: [{ username }, { email }]
  });

  if (existingAdmin) {
    throw new AppError('Admin with this username or email already exists', 400, 'BAD_REQUEST');
  }

  // Create new admin
  const newAdmin = await Admin.create({
    username,
    email,
    password,
    role: role || 'admin',
    status: 'active'
  });

  // Remove password from response
  const adminResponse = {
    _id: newAdmin._id.toString(),
    username: newAdmin.username,
    email: newAdmin.email,
    role: newAdmin.role,
    status: newAdmin.status,
    createdAt: newAdmin.createdAt
  };

  res.status(201).json({
    status: 'success',
    data: {
      admin: adminResponse
    }
  });
});

// Update admin
export const updateAdmin = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const { username, email, role, status } = req.body;

  const admin = await Admin.findByIdAndUpdate(
    id,
    { username, email, role, status },
    { new: true, runValidators: true }
  ).select('-password');

  if (!admin) {
    throw new AppError('Admin not found', 404, 'NOT_FOUND');
  }

  res.status(200).json({
    status: 'success',
    data: {
      admin
    }
  });
});

// Delete admin
export const deleteAdmin = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;

  const admin = await Admin.findByIdAndDelete(id);

  if (!admin) {
    throw new AppError('Admin not found', 404, 'NOT_FOUND');
  }

  res.status(204).json({
    status: 'success',
    data: null
  });
});
