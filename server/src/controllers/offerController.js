import Offer from "../models/offer.js";
import Product from "../models/products.js";
import category from "../models/category.js";
import mongoose from "mongoose";

export const createOffer = async (req, res, next) => {
    try {
        const {
            name,
            description,
            offerType,
            products,
            categories,
            discountPercentage,
            startDate,
            endDate
        } = req.body;

        if (!name || !name.trim()) {
            return res.status(400).json({
                message: "Offer name is required"
            });
        }

        if (!["Product", "Category"].includes(offerType)) {
            return res.status(400).json({
                message: "Invalid offer type"
            });
        }

        if (
            typeof discountPercentage !== "number" ||
            !Number.isFinite(discountPercentage) ||
            discountPercentage < 1 ||
            discountPercentage > 100
        ) {
            return res.status(400).json({
                message: "Discount must be between 1 and 100"
            });
        }

        const start = new Date(startDate);
        const end = new Date(endDate);

        if (
            !startDate ||
            !endDate ||
            isNaN(start.getTime()) ||
            isNaN(end.getTime())
        ) {
            return res.status(400).json({
                message: "Valid start date and end date are required"
            });
        }

        if (end <= start) {
            return res.status(400).json({
                message: "End date must be after start date"
            });
        }        



        let selectedItems;

        if (offerType === "Product") {
            if (
                !Array.isArray(products) ||
                products.length === 0
            ) {
                return res.status(400).json({
                    message: "Select at least one product"
                });
            }

            if (categories?.length > 0) {
                return res.status(400).json({
                    message: "Category selection is not allowed for product offers"
                });
            }

            selectedItems = products;
        } else {
            if (
                !Array.isArray(categories) ||
                categories.length === 0
            ) {
                return res.status(400).json({
                    message: "Select at least one category"
                });
            }

            if (products?.length > 0) {
                return res.status(400).json({
                    message: "Product selection is not allowed for category offers"
                });
            }

            selectedItems = categories;
        }

        if (
            selectedItems.some(id => !mongoose.Types.ObjectId.isValid(id))
        ) {
            return res.status(400).json({
                message: "Invalid product or category ID"
            });
        }

        if (new Set(selectedItems.map(id => id.toString())).size !== selectedItems.length) {
            return res.status(400).json({
                message: "Duplicate products or categories are not allowed"
            });
        }   
        
        
        if (offerType === "Product") {
            const validProducts = await Product.find({
                _id: { $in: selectedItems },
                isDeleted: false,
                isPublished: true
            }).select("_id");

            if (validProducts.length !== selectedItems.length) {
                return res.status(400).json({
                    message: "Some selected products are invalid or unavailable"
                });
            }
        } else {
            const validCategories = await category.find({
                _id: { $in: selectedItems },
                isDeleted: false,
                status: "Active"
            }).select("_id");

            if (validCategories.length !== selectedItems.length) {
                return res.status(400).json({
                    message: "Some selected categories are invalid or inactive"
                });
            }
        }   
        
        const newOffer = new Offer({
            name: name.trim(),
            description,
            offerType,
            products: offerType === "Product" ? selectedItems : [],
            categories: offerType === "Category" ? selectedItems : [],
            discountPercentage,
            startDate: start,
            endDate: end,
            status: "Active"
        });

        await newOffer.save();

        return res.status(201).json({
            message: "Offer created successfully",
            offer: newOffer
        });  
        
        


        

    } catch (error) {
        next(error);
    }
};



export const getOffers = async (req, res, next) => {
    try {
        const { search, offerType, status } = req.query;

        const filter = {};

        if (offerType && !["All", "Product", "Category"].includes(offerType)) {
            return res.status(400).json({
                message: "Invalid offer type"
            });
        }        
        if (status && !["All", "Active", "Inactive"].includes(status)) {
            return res.status(400).json({
                message: "Invalid offer status"
            });
        }
        if (search) {
            filter.name = {
                $regex: search,
                $options: "i"
            };
        }

        if (offerType && offerType !== "All") {
            filter.offerType = offerType;
        }

        if (status && status !== "All") {
            filter.status = status;
        }

        const offers = await Offer.find(filter)
            .populate("products", "name")
            .populate("categories", "name")
            .sort({ createdAt: -1 });

        return res.status(200).json({
            offers
        });
    } catch (error) {
        next(error);
    }
};



export const updateOffer = async (req, res, next) => {
    try {
        const { id } = req.params;

        const {
            name,
            description,
            offerType,
            products,
            categories,
            discountPercentage,
            startDate,
            endDate,
            status
        } = req.body;        


        if (name !== undefined && (!name.trim())) {
            return res.status(400).json({
                message: "Offer name cannot be empty"
            });
        }

        if (
            offerType !== undefined &&
            !["Product", "Category"].includes(offerType)
        ) {
            return res.status(400).json({
                message: "Invalid offer type"
            });
        }

        if (
            discountPercentage !== undefined &&
            (
                typeof discountPercentage !== "number" ||
                !Number.isFinite(discountPercentage) ||
                discountPercentage < 1 ||
                discountPercentage > 100
            )
        ) {
            return res.status(400).json({
                message: "Discount must be between 1 and 100"
            });
        }   

        const start = startDate !== undefined
            ? new Date(startDate)
            : offer.startDate;

        const end = endDate !== undefined
            ? new Date(endDate)
            : offer.endDate;

        if (
            (startDate !== undefined && isNaN(start.getTime())) ||
            (endDate !== undefined && isNaN(end.getTime()))
        ) {
            return res.status(400).json({
                message: "Invalid start date or end date"
            });
        }

        if (end <= start) {
            return res.status(400).json({
                message: "End date must be after start date"
            });
        }


        const updatedOfferType = offerType || offer.offerType;

        let selectedItems;

        if (updatedOfferType === "Product") {
            selectedItems = products !== undefined
                ? products
                : offer.products;

            if (!Array.isArray(selectedItems) || selectedItems.length === 0) {
                return res.status(400).json({
                    message: "Select at least one product"
                });
            }

            if (categories?.length > 0) {
                return res.status(400).json({
                    message: "Category selection is not allowed for product offers"
                });
            }
        } else {
            selectedItems = categories !== undefined
                ? categories
                : offer.categories;

            if (!Array.isArray(selectedItems) || selectedItems.length === 0) {
                return res.status(400).json({
                    message: "Select at least one category"
                });
            }

            if (products?.length > 0) {
                return res.status(400).json({
                    message: "Product selection is not allowed for category offers"
                });
            }
        }

        if (
            selectedItems.some(id => !mongoose.Types.ObjectId.isValid(id))
        ) {
            return res.status(400).json({
                message: "Invalid product or category ID"
            });
        }

        if (
            new Set(selectedItems.map(id => id.toString())).size !== selectedItems.length
        ) {
            return res.status(400).json({
                message: "Duplicate products or categories are not allowed"
            });
        }

        if (updatedOfferType === "Product") {
            const validProducts = await Product.find({
                _id: { $in: selectedItems },
                isDeleted: false,
                isPublished: true
            }).select("_id");

            if (validProducts.length !== selectedItems.length) {
                return res.status(400).json({
                    message: "Some selected products are invalid or unavailable"
                });
            }
        } else {
            const validCategories = await category.find({
                _id: { $in: selectedItems },
                isDeleted: false,
                status: "Active"
            }).select("_id");

            if (validCategories.length !== selectedItems.length) {
                return res.status(400).json({
                    message: "Some selected categories are invalid or inactive"
                });
            }
        }

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                message: "Invalid offer ID"
            });
        }

        const offer = await Offer.findById(id);

        if (!offer) {
            return res.status(404).json({
                message: "Offer not found"
            });
        }



        if (
            status !== undefined &&
            !["Active", "Inactive"].includes(status)
        ) {
            return res.status(400).json({
                message: "Invalid offer status"
            });
        }

        offer.name = name !== undefined ? name.trim() : offer.name;
        offer.description = description !== undefined ? description : offer.description;
        offer.offerType = updatedOfferType;

        offer.products = updatedOfferType === "Product" ? selectedItems : [];
        offer.categories = updatedOfferType === "Category" ? selectedItems : [];

        offer.discountPercentage = discountPercentage !== undefined
            ? discountPercentage
            : offer.discountPercentage;

        offer.startDate = start;
        offer.endDate = end;

        offer.status = status !== undefined ? status : offer.status;

        await offer.save();

        return res.status(200).json({
            message: "Offer updated successfully",
            offer
        });        

    } catch (error) {
        next(error);
    }
};


export const deleteOffer = async (req, res, next) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                message: "Invalid offer ID"
            });
        }

        const offer = await Offer.findById(id);

        if (!offer) {
            return res.status(404).json({
                message: "Offer not found"
            });
        }

        await Offer.findByIdAndDelete(id);

        return res.status(200).json({
            message: "Offer deleted successfully"
        });

    } catch (error) {
        next(error);
    }
};


export const getSingleOffer = async (req, res, next) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                message: "Invalid offer ID"
            });
        }

        const offer = await Offer.findById(id)
            .populate("products", "name")
            .populate("categories", "name");

        if (!offer) {
            return res.status(404).json({
                message: "Offer not found"
            });
        }

        return res.status(200).json({
            offer
        });

    } catch (error) {
        next(error);
    }
};  