import mongoose from "mongoose";
const categorySchema=new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      unique: true
    },

    description: {
    type: String,
    trim: true,
    default: ''
},

    slug: {
      type: String,
      required: true,
      unique: true
    },


    status: {
      type: String,
      enum: ['Active', 'Inactive'],
      default: 'Active'
    },

    isDeleted: {
      type: Boolean,
      default: false
    }
  },
  { timestamps: true }
);

categorySchema.pre('validate', function (next) {
  if (this.name) {
    this.slug = this.name
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
  }


});

export default mongoose.model("category",categorySchema)