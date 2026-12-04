
import mongoose from "mongoose";
import Category from "../models/category.js";
import Product from "../models/products.js";


export const addCategory = async (req, res, next) => {
    try {
        const { name, description, status } = req.body;

        if (!name || !name.trim()) {
            return res.status(400).json({
                message: "Category name is required"
            });
        }

        const existingCategory = await Category.findOne({
            name: name.trim(),
            isDeleted: false
        });

        if (existingCategory) {
            return res.status(409).json({
                message: 'Category already exists'
            });
        }

        const category = await Category.create({
            name: name.trim(),
            description: description || '',
            status: status || 'Active'
        });

        return res.status(201).json({
            message: "Category added successfully",
            category
        });

    } catch (error) {
        return next(error);
    }
};

export const getAllCategories = async (req, res, next) => {
  try {
    const search = req.query.search || '';
    const status = req.query.status || '';

    const page = Number(req.query.page) || 1;
    const limit = 5;
    const skip = (page - 1) * limit;

    const filter = {
      isDeleted: false
    };

    if (search) {
      filter.name = { $regex: search, $options: 'i' };
    }


    if (status && !['Active', 'Inactive'].includes(status)) {
            return res.status(400).json({
            message: 'Invalid category status'
        });
    }

    if (status) {
      filter.status = status;
    }

    const categories = await Category.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const totalCategories = await Category.countDocuments(filter);

    return res.status(200).json({
      message: 'Categories fetched successfully',
      categories,
      currentPage: page,
      totalPages: Math.ceil(totalCategories / limit),
      totalCategories
    });

  } catch (error) {
    return next(error);
  }
};

export const getSingleCategory=async (req,res,next)=>{
    try{
    const {id}=req.params

    const category=await Category.findone({_id:id,isDeleted:false})

    if(!category){
       return  res.status(404).json({
            messege:"category not fond"
        })
    }
      
    return res.status(200).json({
        messege:'category successfully fetched',
        category
    })
}catch(error){
    return next(error)
}

};


export const updateCategory = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { name, description, status } = req.body;

        const category = await Category.findOne({
            _id: id,
            isDeleted: false
        });

        if (!category) {
            return res.status(404).json({
                message: 'Category not found'
            });
        }

       
        if (name !== undefined) {
            if (!name.trim()) {
                return res.status(400).json({
                    message: 'Category name cannot be empty'
                });
            }

            const existingCategory = await Category.findOne({
                name: name.trim(),
                isDeleted: false,
                _id: { $ne: id }
            });

            if (existingCategory) {
                return res.status(409).json({
                    message: 'This category name already exists'
                });
            }

            category.name = name.trim();
        }

       
        if (description !== undefined) {
            category.description = description;
        }

       
        if (
            status !== undefined &&
            !['Active', 'Inactive'].includes(status)
        ) {
            return res.status(400).json({
                message: 'Invalid category status'
            });
        }

        
        if (status !== undefined) {
            category.status = status;
        }

        await category.save();

        return res.status(200).json({
            message: 'Category updated successfully',
            category
        });

    } catch (error) {
        return next(error);
    }
};

export const deleteCategory = async (req, res, next) => {
    const session = await mongoose.startSession();

    try {
        session.startTransaction();

        const { id } = req.params;

        const category = await Category.findOne({
            _id: id,
            isDeleted: false
        }).session(session);

        if (!category) {
            await session.abortTransaction();

            return res.status(404).json({
                message: "Category not found"
            });
        }

        await Product.updateMany(
            {
                categoryId: id,
                isDeleted: false
            },
            {
                $set: { isDeleted: true }
            },
            { session }
        );

        await Category.updateOne(
            { _id: id },
            { $set: { isDeleted: true } },
            { session }
        );

        await session.commitTransaction();

        return res.status(200).json({
            message: 'Category and its products soft deleted successfully'
        });

    } catch (error) {
        await session.abortTransaction();
        return next(error);

    } finally {
        await session.endSession();
    }
};