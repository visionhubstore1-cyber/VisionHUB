
import mongoose from 'mongoose';

const variantSchema = new mongoose.Schema({
  size: {
    type: String,
    required: true,
    trim: true
  },

  sku: {
    type: String,
    required: true,
    trim: true
  },

  price: {
    type: Number,
    required: true,
    min: 0
  },

  originalPrice: {
    type: Number,
    required: true,
    min: 0
  },

  stock: {
    type: Number,
    required: true,
    min: 0,
    default: 0
  },

  isActive: {
    type: Boolean,
    default: true
  }
});

const productSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },

  description: {
    type: String,
    required: true,
    trim: true
  },

  categoryId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'category',
    required: true
  },

  variants: {
    type: [variantSchema],
    required: true,
    validate: {
      validator: function (variants) {
        return variants.length > 0;
      },
      message: 'At least one variant is required'
    }
  },

  images: {
    type: [String],
    default: []
  },

  imagePublicIds: {
    type: [String],
    default: []
  },

  isPublished: {
    type: Boolean,
    default: false
  },

  isDeleted: {
    type: Boolean,
    default: false
  }

}, {
  timestamps: true
});

const Product = mongoose.model('Product', productSchema);

export default Product;
