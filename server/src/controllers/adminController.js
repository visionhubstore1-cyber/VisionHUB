import User from '../models/user.js';
import Order from '../models/order.js';
import Product from '../models/products.js';
import fs from 'node:fs/promises';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import sharp from 'sharp';
import uploadToCloudinary from '../utils/cloudinaryUpload.js';
import cloudinary from '../config/cloudinary.js';

export const getAdminProfile = async (req, res, next) => {
  try {
    const admin = req.user;

    return res.status(200).json({
      success: true,
      admin: {
        id: admin._id,
        name: admin.name,
        email: admin.email,
        phone: admin.phone,
        profileImage: admin.profileImage,
        role: admin.role,
      },
    });
  } catch (error) {
    return next(error);
  }
};


export const updateAdminProfile = async (req, res, next) => {
  try {
    const admin = req.user;
    const { name, phone } = req.body;

    if (!name?.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Admin name is required.',
      });
    }

    admin.name = name.trim();
    admin.phone = phone?.trim() || '';

    await admin.save();

    return res.status(200).json({
      success: true,
      message: 'Admin profile updated successfully.',
      admin: {
        id: admin._id,
        name: admin.name,
        email: admin.email,
        phone: admin.phone,
        profileImage: admin.profileImage,
        role: admin.role,
      },
    });
  } catch (error) {
    return next(error);
  }
};


export const uploadAdminProfileImage = async (req, res, next) => {
    let uploadedPublicId = '';

    try {
        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: 'Please select a profile image.',
            });
        }

        const processedImage = await sharp(req.file.buffer)
            .resize(400, 400, {
                fit: 'cover',
                position: 'centre',
            })
            .webp({ quality: 80 })
            .toBuffer();

        const result = await uploadToCloudinary(
            processedImage,
            'visionhub/admins'
        );

        uploadedPublicId = result.publicId;

        const admin = req.user;
        const oldPublicId = admin.profileImagePublicId;

        admin.profileImage = result.url;
        admin.profileImagePublicId = result.publicId;

        await admin.save();

        if (oldPublicId) {
            await cloudinary.uploader.destroy(oldPublicId);
        }

        return res.status(200).json({
            success: true,
            message: 'Profile image updated successfully.',
            profileImage: admin.profileImage,
        });
    } catch (error) {
        if (uploadedPublicId) {
            await cloudinary.uploader.destroy(uploadedPublicId).catch(() => {});
        }

        return next(error);
    }
};


export const getUsers = async (req, res, next) => {
  try {
    const page = Math.max(Number.parseInt(req.query.page, 10) || 1, 1);
    const limit = 8;
    const search = String(req.query.search || '').trim();

    const filter = { role: 'user' };

    if (search) {
      const safeSearch = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

      filter.$or = [
        { name: { $regex: safeSearch, $options: 'i' } },
        { email: { $regex: safeSearch, $options: 'i' } },
        { phone: { $regex: safeSearch, $options: 'i' } },
      ];
    }

    const [users, totalUsers, totalCustomers, blockedCustomers] =
      await Promise.all([
        User.find(filter)
          .select('name email phone profileImage isBlocked isEmailVerified createdAt addresses')
          .sort({ createdAt: -1, _id: -1 })
          .skip((page - 1) * limit)
          .limit(limit)
          .lean(),

        User.countDocuments(filter),

        User.countDocuments({ role: 'user' }),

        User.countDocuments({
          role: 'user',
          isBlocked: true,
        }),
      ]);

    return res.status(200).json({
      success: true,
      users,
      summary: {
        totalCustomers,
        blockedCustomers,
      },
      pagination: {
        page,
        limit,
        totalUsers,
        totalPages: Math.ceil(totalUsers / limit),
      },
    });
  } catch (error) {
    return next(error);
  }
};

export const toggleUserBlock = async (req, res, next) => {
  try {
    const user = await User.findOne({
      _id: req.params.userId,
      role: 'user',
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Customer not found.',
      });
    }

    user.isBlocked = !user.isBlocked;
    await user.save();

    return res.status(200).json({
      success: true,
      message: user.isBlocked
        ? 'Customer blocked successfully.'
        : 'Customer unblocked successfully.',
      isBlocked: user.isBlocked,
    });
  } catch (error) {
    return next(error);
  }
};


export const getDashboardSummary = async (req, res, next) => {
    try {
        const [
            totalOrders,
            totalProducts,
            totalCustomers,
            revenueData
        ] = await Promise.all([
            Order.countDocuments(),

            Product.countDocuments({
                isDeleted: false
            }),

            User.countDocuments({
                role: 'user'
            }),

            Order.aggregate([
                {
                    $match: {
                        paymentStatus: 'Paid'
                    }
                },
                {
                    $project: {
                        netRevenue: {
                            $subtract: [
                                '$totalAmount',
                                {
                                    $add: [
                                        {
                                            $sum: '$items.cancellation.refundAmount'
                                        },
                                        {
                                            $sum: '$items.returnRequest.refundAmount'
                                        }
                                    ]
                                }
                            ]
                        }
                    }
                },
                {
                    $group: {
                        _id: null,
                        totalRevenue: {
                            $sum: '$netRevenue'
                        }
                    }
                }
            ])
        ]);

        return res.status(200).json({
            success: true,
            summary: {
                totalOrders,
                totalProducts,
                totalCustomers,
                totalRevenue: revenueData[0]?.totalRevenue || 0
            }
        });

    } catch (error) {
        next(error);
    }
};


export const getDashboardSales = async (req, res, next) => {
    try {
        const period = req.query.period || 'daily';

        const now = new Date();
        let startDate;
        let groupFormat;

        if (period === 'weekly') {
            startDate = new Date(now);
            startDate.setHours(0, 0, 0, 0);

            const day = startDate.getDay();
            const difference = day === 0 ? 6 : day - 1;

            startDate.setDate(startDate.getDate() - difference);
            startDate.setDate(startDate.getDate() - 21);

            groupFormat = '%G-W%V';
        } else {
            startDate = new Date(now);
            startDate.setHours(0, 0, 0, 0);
            startDate.setDate(startDate.getDate() - 6);

            groupFormat = '%Y-%m-%d';
        }

        const sales = await Order.aggregate([
            {
                $match: {
                    paymentStatus: 'Paid',
                    createdAt: {
                        $gte: startDate,
                        $lte: now
                    }
                }
            },
            {
                $project: {
                    createdAt: 1,
                    netRevenue: {
                        $subtract: [
                            '$totalAmount',
                            {
                                $add: [
                                    {
                                        $sum: '$items.cancellation.refundAmount'
                                    },
                                    {
                                        $sum: '$items.returnRequest.refundAmount'
                                    }
                                ]
                            }
                        ]
                    }
                }
            },
            {
                $group: {
                    _id: {
                        $dateToString: {
                            format: groupFormat,
                            date: '$createdAt',
                            timezone: 'Asia/Kolkata'
                        }
                    },
                    totalSales: {
                        $sum: '$netRevenue'
                    }
                }
            },
            {
                $sort: {
                    _id: 1
                }
            }
        ]);

        return res.status(200).json({
            success: true,
            period,
            sales
        });

    } catch (error) {
        next(error);
    }
};


export const getRecentOrders = async (req, res, next) => {
    try {
        const orders = await Order.find()
            .sort({ createdAt: -1 })
            .limit(5)
            .select('items totalAmount orderStatus paymentStatus createdAt userId')
            .populate('userId', 'name email')
            .lean();

        return res.status(200).json({
            success: true,
            orders
        });

    } catch (error) {
        next(error);
    }
};


export const getDashboardLowStock = async (req, res, next) => {
    try {
        const products = await Product.find({
            isDeleted: false,
            isPublished: true,
            'variants.isActive': true,
            'variants.stock': { $lt: 3 }
        })
            .select('name variants')
            .lean();

        const lowStockItems = products.flatMap(product =>
            product.variants
                .filter(variant =>
                    variant.isActive && variant.stock < 3
                )
                .map(variant => ({
                    productId: product._id,
                    productName: product.name,
                    variantId: variant._id,
                    size: variant.size,
                    sku: variant.sku,
                    stock: variant.stock,
                    status: variant.stock === 0
                        ? 'Out of Stock'
                        : 'Low Stock'
                }))
        );

        return res.status(200).json({
            success: true,
            totalItems: lowStockItems.length,
            lowStockItems
        });

    } catch (error) {
        next(error);
    }
};
