
import 'dotenv/config';
import path from 'path';
import fs from 'fs/promises';
import mongoose from 'mongoose';
import Product from '../src/models/products.js';
import connectDB from '../src/config/db.js';
import uploadToCloudinary from '../src/utils/cloudinaryUpload.js';

const uploadPath = path.join(process.cwd(), 'public', 'products');

const migrateProductImages = async () => {
    try {
        await connectDB();

        const products = await Product.find({
            images: { $exists: true, $ne: [] }
        });

        let migratedCount = 0;
        let skippedCount = 0;

        for (const product of products) {
            const updatedImages = [...product.images];
            const updatedPublicIds = [...(product.imagePublicIds || [])];

            let changed = false;

            for (let index = 0; index < product.images.length; index++) {
                const imagePath = product.images[index];

                if (!imagePath.startsWith('/products/')) {
                    if (!updatedPublicIds[index]) {
                        updatedPublicIds[index] = null;
                    }
                    continue;
                }

                const filename = path.basename(imagePath);
                const localPath = path.join(uploadPath, filename);

                try {
                    const buffer = await fs.readFile(localPath);
                    const uploadedImage = await uploadToCloudinary(buffer);

                    updatedImages[index] = uploadedImage.url;
                    updatedPublicIds[index] = uploadedImage.publicId;

                    changed = true;

                    console.log(`Migrated: ${filename}`);
                } catch (error) {
                    console.error(`Failed: ${filename}`, error.message);
                    throw error;
                }
            }

            if (changed) {
                product.images = updatedImages;
                product.imagePublicIds = updatedPublicIds;

                await product.save();
                migratedCount++;
            } else {
                skippedCount++;
            }
        }

        console.log('Image migration completed');
        console.log(`Products migrated: ${migratedCount}`);
        console.log(`Products skipped: ${skippedCount}`);

    } catch (error) {
        console.error('Image migration failed:', error.message);
        process.exitCode = 1;
    } finally {
        await mongoose.disconnect();
    }
};

migrateProductImages();
