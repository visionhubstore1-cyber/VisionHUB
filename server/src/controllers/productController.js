import mongoose from "mongoose";
import Product from "../models/products.js"
import Category from "../models/category.js";
import Offer from "../models/offer.js";
import fs from "fs/promises";
import path from 'path';
import { randomUUID } from 'crypto';
import sharp from 'sharp';
import calculateOfferPrice from "../utils/calculateOfferPrice.js";
import StockAdjustment from "../models/StockAdjustment.js";
import uploadToCloudinary from '../utils/cloudinaryUpload.js';
import cloudinary from '../config/cloudinary.js';

const uploadPath=path.join(process.cwd(),'public','products')


const processImage = async (file) => {
    return await sharp(file.buffer)
        .resize(800, 800, {
            fit: 'cover',
            position: 'centre'
        })
        .webp({ quality: 80 })
        .toBuffer();
}


export const decreaseStock = async (order, session) => {
    for (const item of order.items) {

        if (
            item.itemStatus === "Cancelled" ||
            item.itemStatus === "Returned"
        ) {
            continue;
        }        
        const existingAdjustment = await StockAdjustment.findOne({
            orderId: order._id,
            orderItemId: item._id,
            action: "DECREASE"
        }).session(session);

        if (existingAdjustment) {
            continue;
        }

        const result = await Product.updateOne(
            {
                _id: item.productId,
                variants: {
                    $elemMatch: {
                        _id: item.variantId,
                        stock: { $gte: item.quantity },
                        isActive: true
                    }
                }
            },
            {
                $inc: {
                    "variants.$.stock": -item.quantity
                }
            },
            { session }
        );

        if (result.modifiedCount !== 1) {
            throw new Error(
                `Insufficient stock for ${item.productName}`
            );
        }

        await StockAdjustment.create(
            [{
                orderId: order._id,
                orderItemId: item._id,
                productId: item.productId,
                variantId: item.variantId,
                quantity: item.quantity,
                action: "DECREASE"
            }],
            { session }
        );
    }
};

export const addProduct = async (req, res, next) => {
    let imagePaths = [];
    let imagePublicIds = [];
    try {
        const {
            name,
            description,
            categoryId,
            isPublished
        } = req.body;

        const images = req.files;

        let variants;

        try {
            variants = typeof req.body.variants === 'string'
                ? JSON.parse(req.body.variants)
                : req.body.variants;
        } catch {
            return res.status(400).json({
                message: 'Invalid variants data'
            });
        }

        if (!images || images.length === 0) {
            return res.status(400).json({
                message: 'Please upload at least one product image'
            });
        }

        if (images.length > 4) {
            return res.status(400).json({
                message: 'Maximum 4 images are allowed'
            });
        }

        if (
            !name?.trim() ||
            !description?.trim() ||
            !categoryId ||
            !mongoose.Types.ObjectId.isValid(categoryId) ||
            !Array.isArray(variants) ||
            variants.length === 0
        ) {
            return res.status(400).json({
                message: 'Please provide all required fields'
            });
        }

        if (!/^[A-Za-z0-9 .-]{2,100}$/.test(name.trim())) {
            return res.status(400).json({
                message: 'Enter a valid product name'
            });
        }

        if (
            description.trim().length < 5 ||
            description.trim().length > 1000
        ) {
            return res.status(400).json({
                message: 'Description must be between 5 and 1000 characters'
            });
        }       

        if (
            isPublished !== undefined &&
            !['true', 'false', true, false].includes(isPublished)
        ) {
            return res.status(400).json({
                message: 'Invalid publish status'
            });
        }

        if (
            variants.some(variant =>
                variant.isActive !== undefined &&
                typeof variant.isActive !== 'boolean'
            )
        ) {
            return res.status(400).json({
                message: 'Invalid variant status'
            });
        }        

        const variantSizes = variants.map(variant =>
            variant.size?.trim().toLowerCase()
        );

        const variantSkus = variants.map(variant =>
            variant.sku?.trim().toLowerCase()
        );

        if (
            variants.some(variant =>
                !/^[A-Za-z0-9 ]{1,20}$/.test(variant.size?.trim() || '') ||
                !/^[A-Za-z0-9_-]{3,30}$/.test(variant.sku?.trim() || '') ||
                !Number.isFinite(Number(variant.price)) ||
                Number(variant.price) <= 0 ||
                !Number.isFinite(Number(variant.originalPrice)) ||
                Number(variant.originalPrice) <= 0 ||
                !Number.isInteger(Number(variant.stock)) ||
                Number(variant.stock) < 0
            )
        ) {
            return res.status(400).json({
                message: 'Please provide valid details for every variant'
            });
        }

        if (
            variants.some(variant =>
                Number(variant.price) > Number(variant.originalPrice)
            )
        ) {
            return res.status(400).json({
                message: 'Selling price cannot be greater than original price'
            });
        }

        if (
            new Set(variantSizes).size !== variantSizes.length ||
            new Set(variantSkus).size !== variantSkus.length
        ) {
            return res.status(400).json({
                message: 'Duplicate variant size or SKU is not allowed'
            });
        }

        const existingCategory = await Category.findOne({
            _id: categoryId,
            isDeleted: false
        });

        if (!existingCategory) {
            return res.status(404).json({
                message: 'Category not found'
            });
        }

        const existingProduct = await Product.findOne({
            categoryId,
            name: name.trim(),
            isDeleted: false
        });

        if (existingProduct) {
            return res.status(409).json({
                message: 'This product already exists'
            });
        }

        const processedImages = await Promise.all(
            images.map(file => processImage(file))
        );

        for (const buffer of processedImages) {
            const uploadedImage = await uploadToCloudinary(buffer);

            imagePaths.push(uploadedImage.url);
            imagePublicIds.push(uploadedImage.publicId);
        }

        const product = await Product.create({
            name: name.trim(),
            description: description.trim(),
            categoryId,
            variants: variants.map(variant => ({
                size: variant.size.trim(),
                sku: variant.sku.trim(),
                price: Number(variant.price),
                originalPrice: Number(variant.originalPrice),
                stock: Number(variant.stock),
                isActive: variant.isActive ?? true
            })),
            images: imagePaths,
            imagePublicIds,
            isPublished: isPublished === true || isPublished === 'true'
        });

        return res.status(201).json({
            message: 'Product added successfully',
            product
        });

        } catch (error) {
            await Promise.allSettled(
                imagePublicIds.map(publicId =>
                    cloudinary.uploader.destroy(publicId)
                )
            );

            next(error);
        }
};
  
export const getProducts = async (req, res, next) => {
    try {
        const page = Math.max(Number.parseInt(req.query.page, 10) || 1, 1);
        const limit = Math.max(Number.parseInt(req.query.limit,10)|| 6,1)
        console.log("Page:", page, "Limit:", limit);

        const search = req.query.search?.trim() || '';
        const sort = req.query.sort || 'latest';
        const categoryId = req.query.categoryId || '';

        const minPrice = Number(req.query.minPrice);
        const maxPrice = Number(req.query.maxPrice);

        const filter = { isDeleted: false ,}; 

        const isCustomer = !req.user || req.user.role === "user";
      ;

        let sortOption = { createdAt: -1 };

        if (
            req.query.minPrice !== undefined &&
            (!Number.isFinite(minPrice) || minPrice < 0)
        ) {
            return res.status(400).json({
                message: 'The minimum price is not valid'
            });
        }

        if (
            req.query.maxPrice !== undefined &&
            (
                !Number.isFinite(maxPrice) ||
                maxPrice < 0 ||
                (req.query.minPrice !== undefined && maxPrice < minPrice)
            )
        ) {
            return res.status(400).json({
                message: 'The maximum price is not valid'
            });
        }

        if (categoryId && !mongoose.Types.ObjectId.isValid(categoryId)) {
            return res.status(400).json({
                message: 'The categoryId is not valid'
            });
        }

        if (categoryId) {
            filter.categoryId = categoryId;
        }

        const variantFilter = {};

        if (req.query.minPrice !== undefined) {
            variantFilter.price = {
                ...variantFilter.price,
                $gte: minPrice
            };
        }

        if (req.query.maxPrice !== undefined) {
            variantFilter.price = {
                ...variantFilter.price,
                $lte: maxPrice
            };
        }

        if (isCustomer) {
            filter.isPublished = true;
            filter.categoryId={
                ...(categoryId?{$eq:categoryId}:{}),
                $in: await Category.find({
                    status:'Active',
                    isDeleted:false
                }).distinct('_id')
            }
            variantFilter.isActive = true;
            variantFilter.stock = { $gte: 0 };
        }

        if (Object.keys(variantFilter).length > 0) {
            filter.variants = {
                $elemMatch: variantFilter
            };
        }

        if (sort === 'priceLow') {
            sortOption = { 'variants.price': 1 };
        }

        if (sort === 'priceHigh') {
            sortOption = { 'variants.price': -1 };
        }

        if (sort === 'oldest') {
            sortOption = { createdAt: 1 };
        }

        if (sort === 'AtoZ') {
            sortOption = { name: 1 };
        }

        if (sort === 'ZtoA') {
            sortOption = { name: -1 };
        }

        const safeSearch = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

        if (search) {
            filter.name = {
                $regex: safeSearch,
                $options: 'i'
            };
        }

        const [products, totalProducts] = await Promise.all([
            Product.find(filter)
                .select('name description categoryId variants images isPublished')
                .sort(sortOption)
                .skip((page - 1) * limit)
                .limit(limit)
                .populate('categoryId', 'name')
                .lean(),

            Product.countDocuments(filter)
        ]);


        const productIds = products.map(product => product._id);

        const categoryIds = [
            ...new Set(
                products.map(product => product.categoryId._id.toString())
            )
        ];

        let offers = [];

        if (products.length > 0) {
            offers = await Offer.find({
                status: "Active",
                startDate: { $lte: new Date() },
                endDate: { $gte: new Date() },
                $or: [
                    {
                        offerType: "Product",
                        products: { $in: productIds }
                    },
                    {
                        offerType: "Category",
                        categories: { $in: categoryIds }
                    }
                ]
            }).lean();


        }        

        const productsWithOffers = products.map(product => {
            const applicableOffers = offers.filter(offer => {
                const productMatch =
                    offer.offerType === "Product" &&
                    offer.products.some(
                        id => id.toString() === product._id.toString()
                    );

                const categoryMatch =
                    offer.offerType === "Category" &&
                    offer.categories.some(
                        id => id.toString() === product.categoryId._id.toString()
                    );

                return productMatch || categoryMatch;
            });

            return {
                ...product,
                applicableOffers
            };
        });        

        const finalProducts = productsWithOffers.map(product => {
            const updatedVariants = product.variants.map(variant => {
                const priceDetails = calculateOfferPrice(
                    variant.price,
                    product.applicableOffers
                );

                return {
                    ...variant,
                    ...priceDetails
                };
            });

            return {
                ...product,
                variants: updatedVariants
            };
        });       

        res.status(200).json({
            success: true,
            products:finalProducts,
            pagination: {
                page,
                limit,
                totalProducts,
                totalPages: Math.ceil(totalProducts / limit)
            }
        });

    } catch (error) {
        next(error);
    }
};

export const getProductById = async (req, res, next) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({
                message: 'invalid product ID'
            });
        }

        const id = req.params.id;
        const isCustomer = !req.user || req.user.role === "user";

        const filter = {
            _id: id,
            isDeleted: false
        };

        if (isCustomer) {
            filter.isPublished = true;
        }

        const product = await Product.findOne(filter);

        if (!product) {
            return res.status(404).json({
                message: 'product not found'
            });
        }

        const currentDate = new Date();

        const applicableOffers = await Offer.find({
            status: "Active",
            startDate: { $lte: currentDate },
            endDate: { $gte: currentDate },
            $or: [
                {
                    offerType: "Product",
                    products: product._id
                },
                {
                    offerType: "Category",
                    categories: product.categoryId
                }
            ]
        }).lean();

        let variants = product.toObject().variants;

        if (isCustomer) {
            variants = variants.filter(
                variant => variant.isActive
            );
        }

        const updatedVariants = variants.map(variant => {
            const priceDetails = calculateOfferPrice(
                variant.price,
                applicableOffers
            );

            return {
                ...variant,
                ...priceDetails
            };
        });

        const productData = product.toObject();

        productData.variants = updatedVariants;

        return res.status(200).json({
            success: true,
            product: productData
        });

    } catch (error) {
        next(error);
    }
};

export const updateProduct = async (req, res, next) => {
    let imagePaths = [];
    let imagePublicIds = [];
    let uploadedImagePublicIds = [];

    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({
                message: 'invalid product id'
            });
        }

        const id = req.params.id;

        const {
            name,
            description,
            categoryId,
            variants,
            isPublished,
            existingImages,
        } = req.body;

        const newImages = req.files;

        const product = await Product.findOne({
            _id: id,
            isDeleted: false
        });

        if (!product) {
            return res.status(404).json({
                message: 'product not found'
            });
        }

        let retainedImages = [...product.images];

        if (existingImages !== undefined) {
            let parsedImages;

            try {
                parsedImages = typeof existingImages === "string"
                    ? JSON.parse(existingImages)
                    : existingImages;
            } catch {
                return res.status(400).json({
                    message: "Invalid existing images data"
                });
            }

            if (
                !Array.isArray(parsedImages) ||
                parsedImages.some(image =>
                    typeof image !== "string" ||
                    !product.images.includes(image)
                ) ||
                new Set(parsedImages).size !== parsedImages.length
            ) {
                return res.status(400).json({
                    message: "Invalid existing images"
                });
            }

            retainedImages = parsedImages;
        }

        imagePaths = [...retainedImages];

        if (imagePaths.length + (newImages?.length || 0) > 4) {
            return res.status(400).json({
                message: "Maximum 4 images are allowed"
            });
        }

        const removedImages = product.images.filter(
            image => !retainedImages.includes(image)
        );

        const retainedImagePublicIds = retainedImages.map(image => {
            const index = product.images.indexOf(image);

            return product.imagePublicIds?.[index] || null;
        });

        const removedImagePublicIds = product.images.reduce(
            (ids, image, index) => {
                if (!retainedImages.includes(image)) {
                    const publicId = product.imagePublicIds?.[index];

                    if (publicId) {
                        ids.push(publicId);
                    }
                }

                return ids;
            },
            []
        );

        imagePublicIds = [...retainedImagePublicIds];        

        if (name !== undefined) {
            if (typeof name !== 'string') {
                return res.status(400).json({
                    message: 'name must be a string'
                });
            }

            if (!name.trim()) {
                return res.status(400).json({
                    message: 'product name cannot be empty'
                });
            }
            if (!/^[A-Za-z0-9 .-]{2,100}$/.test(name.trim())) {
                return res.status(400).json({
                    message: 'Enter a valid product name'
                });
            }            

            const existingProduct = await Product.findOne({
                _id: { $ne: id },
                categoryId: categoryId || product.categoryId,
                name: name.trim(),
                isDeleted: false
            });

            if (existingProduct) {
                return res.status(409).json({
                    message: 'the product name is already exist in this category'
                });
            }

            product.name = name.trim();
        }

        if (description !== undefined) {
            if (typeof description !== 'string') {
                return res.status(400).json({
                    message: 'description must be a string'
                });
            }

            if (!description.trim()) {
                return res.status(400).json({
                    message: 'description cannot be empty'
                });
            }

            if (
                description.trim().length < 5 ||
                description.trim().length > 1000
            ) {
                return res.status(400).json({
                    message: 'Description must be between 5 and 1000 characters'
                });
            }            

            product.description = description.trim();
        }

        if (categoryId !== undefined) {
            if (
                typeof categoryId !== 'string' ||
                !mongoose.Types.ObjectId.isValid(categoryId)
            ) {
                return res.status(400).json({
                    message: 'invalid category id'
                });
            }

            const category = await Category.findOne({
                _id: categoryId,
                isDeleted: false
            });

            if (!category) {
                return res.status(404).json({
                    message: 'category not found'
                });
            }

            if (name === undefined) {
                const existingProduct = await Product.findOne({
                    _id: { $ne: id },
                    categoryId,
                    name: product.name,
                    isDeleted: false
                });

                if (existingProduct) {
                    return res.status(409).json({
                        message: 'product name already exists in this category'
                    });
                }
            }

            product.categoryId = categoryId;
        }

        if (variants !== undefined) {
            let parsedVariants;

            try {
                parsedVariants = typeof variants === 'string'
                    ? JSON.parse(variants)
                    : variants;
            } catch {
                return res.status(400).json({
                    message: 'Invalid variants data'
                });
            }

            if (!Array.isArray(parsedVariants) || parsedVariants.length === 0) {
                return res.status(400).json({
                    message: 'At least one variant is required'
                });
            }

                if (
                    parsedVariants.some(variant =>
                        !variant ||
                        typeof variant.size !== 'string' ||
                        !/^[A-Za-z0-9 ]{1,20}$/.test(variant.size.trim()) ||
                        typeof variant.sku !== 'string' ||
                        !/^[A-Za-z0-9_-]{3,30}$/.test(variant.sku.trim()) ||
                        !Number.isFinite(Number(variant.price)) ||
                        Number(variant.price) <= 0 ||
                        !Number.isFinite(Number(variant.originalPrice)) ||
                        Number(variant.originalPrice) <= 0 ||
                        !Number.isInteger(Number(variant.stock)) ||
                        Number(variant.stock) < 0 ||
                        (
                            variant.isActive !== undefined &&
                            typeof variant.isActive !== 'boolean'
                        )
                    )
                ) {
                    return res.status(400).json({
                        message: 'Please provide valid variant details'
                    });
                }

            if (
                parsedVariants.some(variant =>
                    Number(variant.price) > Number(variant.originalPrice)
                )
            ) {
                return res.status(400).json({
                    message: 'Selling price cannot be greater than original price'
                });
            }

            const sizes = parsedVariants.map(variant =>
                variant.size.trim().toLowerCase()
            );

            const skus = parsedVariants.map(variant =>
                variant.sku.trim().toLowerCase()
            );

            if (
                new Set(sizes).size !== sizes.length ||
                new Set(skus).size !== skus.length
            ) {
                return res.status(400).json({
                    message: 'Duplicate variant size or SKU is not allowed'
                });
            }

            const existingSkus = await Product.find({
                _id: { $ne: id },
                isDeleted: false,
                'variants.sku': {
                    $in: parsedVariants.map(variant => variant.sku.trim())
                }
            }).select('variants.sku');

            const usedSkus = existingSkus.flatMap(item =>
                item.variants.map(variant => variant.sku.toLowerCase())
            );

            if (skus.some(sku => usedSkus.includes(sku))) {
                return res.status(409).json({
                    message: 'One or more SKU codes already exist'
                });
            }

            product.variants = parsedVariants.map(variant => ({
                ...(variant._id ? { _id: variant._id } : {}),
                size: variant.size.trim(),
                sku: variant.sku.trim(),
                price: Number(variant.price),
                originalPrice: Number(variant.originalPrice),
                stock: Number(variant.stock),
                isActive: variant.isActive ?? true
            }));
        }

        if (isPublished !== undefined) {
            const publishedValue = isPublished === 'true'
                ? true
                : isPublished === 'false'
                    ? false
                    : isPublished;

            if (typeof publishedValue !== 'boolean') {
                return res.status(400).json({
                    message: 'isPublished must be a boolean'
                });
            }

            product.isPublished = publishedValue;
        }

        if (newImages && newImages.length > 0) {
            const processedImages = await Promise.all(
                newImages.map(file => processImage(file))
            );

            for (const buffer of processedImages) {
                const uploadedImage = await uploadToCloudinary(buffer);

                imagePaths.push(uploadedImage.url);
                imagePublicIds.push(uploadedImage.publicId);
                uploadedImagePublicIds.push(uploadedImage.publicId);
            }
        }

        product.images = imagePaths;
        product.imagePublicIds = imagePublicIds;

        await product.save();

        await Promise.allSettled(
            removedImagePublicIds.map(publicId =>
                cloudinary.uploader.destroy(publicId)
            )
        );        

        await Promise.all(
            removedImages.map(async image => {
                    const filename = path.basename(image);

                    await fs.unlink(
                    path.join(uploadPath, filename)
                ).catch(() => {});
            })
        );

        return res.status(200).json({
            success: true,
            message: 'product updated successfully',
            product
        });

        } catch (error) {
            await Promise.allSettled(
                uploadedImagePublicIds.map(publicId =>
                    cloudinary.uploader.destroy(publicId)
                )
            );

            next(error);
        }
};

export const deleteProduct =async(req,res,next)=>{
    try{
    if(!mongoose.Types.ObjectId.isValid(req.params.id)){
        return res.status(400).json({
            message:'object id is not valid'
        })
    }

    const id=req.params.id;

    const product=await Product.findOne({
        _id:id,
        isDeleted:false
    })

    if(!product){
        return res.status(404).json({
            message:"product not found"
        })
    }

    product.isDeleted=true;

   await product.save();

   return res.status(200).json({
    success:true,
    message:"product deleted successfully"
   })

    }catch(error){
        next(error)
    }
}

export const getAdminProductById = async (req, res, next) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({
                message: 'invalid product ID'
            });
        }

        const product = await Product.findOne({
            _id: req.params.id,
            isDeleted: false
        });

        if (!product) {
            return res.status(404).json({
                message: 'product not found'
            });
        }

        const currentDate = new Date();

        const applicableOffers = await Offer.find({
            status: "Active",
            startDate: { $lte: currentDate },
            endDate: { $gte: currentDate },
            $or: [
                {
                    offerType: "Product",
                    products: product._id
                },
                {
                    offerType: "Category",
                    categories: product.categoryId
                }
            ]
        }).lean();

        const productData = product.toObject();

        productData.variants = productData.variants.map(variant => {
            const priceDetails = calculateOfferPrice(
                variant.price,
                applicableOffers
            );

            return {
                ...variant,
                ...priceDetails
            };
        });

        return res.status(200).json({
            success: true,
            product: productData
        });

    } catch (error) {
        next(error);
    }
};

export const getAdminProducts = async (req, res, next) => {
    try {
        const page = Math.max(Number.parseInt(req.query.page, 10) || 1, 1);
        const limit = Math.max(Number.parseInt(req.query.limit,10)|| 6,1)
        console.log("Page:", page, "Limit:", limit);

        const search = req.query.search?.trim() || '';
        const sort = req.query.sort || 'latest';
        const categoryId = req.query.categoryId || '';

        const minPrice = Number(req.query.minPrice);
        const maxPrice = Number(req.query.maxPrice);

        const filter = { isDeleted: false }; 

        let sortOption = { createdAt: -1 };

        if (
            req.query.minPrice !== undefined &&
            (!Number.isFinite(minPrice) || minPrice < 0)
        ) {
            return res.status(400).json({
                message: 'The minimum price is not valid'
            });
        }

        if (
            req.query.maxPrice !== undefined &&
            (
                !Number.isFinite(maxPrice) ||
                maxPrice < 0 ||
                (req.query.minPrice !== undefined && maxPrice < minPrice)
            )
        ) {
            return res.status(400).json({
                message: 'The maximum price is not valid'
            });
        }

        if (categoryId && !mongoose.Types.ObjectId.isValid(categoryId)) {
            return res.status(400).json({
                message: 'The categoryId is not valid'
            });
        }

        if (categoryId) {
            filter.categoryId = categoryId;
        }

        const variantFilter = {};

        if (req.query.minPrice !== undefined) {
            variantFilter.price = {
                ...variantFilter.price,
                $gte: minPrice
            };
        }

        if (req.query.maxPrice !== undefined) {
            variantFilter.price = {
                ...variantFilter.price,
                $lte: maxPrice
            };
        }



        if (Object.keys(variantFilter).length > 0) {
            filter.variants = {
                $elemMatch: variantFilter
            };
        }

        if (sort === 'priceLow') {
            sortOption = { 'variants.price': 1 };
        }

        if (sort === 'priceHigh') {
            sortOption = { 'variants.price': -1 };
        }

        if (sort === 'oldest') {
            sortOption = { createdAt: 1 };
        }

        if (sort === 'AtoZ') {
            sortOption = { name: 1 };
        }

        if (sort === 'ZtoA') {
            sortOption = { name: -1 };
        }

        const safeSearch = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

        if (search) {
            filter.name = {
                $regex: safeSearch,
                $options: 'i'
            };
        }

        const [products, totalProducts] = await Promise.all([
            Product.find(filter)
                .select('name description categoryId variants images isPublished')
                .sort(sortOption)
                .skip((page - 1) * limit)
                .limit(limit)
                .populate('categoryId', 'name')
                .lean(),

            Product.countDocuments(filter)
        ]);


        const productIds = products.map(product => product._id);

        const categoryIds = [
            ...new Set(
                products
                    .filter(product => product.categoryId)
                    .map(product => product.categoryId._id.toString())
            )
        ];
        let offers = [];

        if (products.length > 0) {
            offers = await Offer.find({
                status: "Active",
                startDate: { $lte: new Date() },
                endDate: { $gte: new Date() },
                $or: [
                    {
                        offerType: "Product",
                        products: { $in: productIds }
                    },
                    {
                        offerType: "Category",
                        categories: { $in: categoryIds }
                    }
                ]
            }).lean();


        }        

        const productsWithOffers = products.map(product => {
            const applicableOffers = offers.filter(offer => {
                const productMatch =
                    offer.offerType === "Product" &&
                    offer.products.some(
                        id => id.toString() === product._id.toString()
                    );

            const categoryMatch =
                product.categoryId &&
                offer.offerType === "Category" &&
                offer.categories.some(
                    id => id.toString() === product.categoryId._id.toString()
                );

                return productMatch || categoryMatch;
            });

            return {
                ...product,
                applicableOffers
            };
        });        

        const finalProducts = productsWithOffers.map(product => {
            const updatedVariants = product.variants.map(variant => {
                const priceDetails = calculateOfferPrice(
                    variant.price,
                    product.applicableOffers
                );

                return {
                    ...variant,
                    ...priceDetails
                };
            });

            return {
                ...product,
                variants: updatedVariants
            };
        });       

        res.status(200).json({
            success: true,
            products:finalProducts,
            pagination: {
                page,
                limit,
                totalProducts,
                totalPages: Math.ceil(totalProducts / limit)
            }
        });

    } catch (error) {
        next(error);
    }
};