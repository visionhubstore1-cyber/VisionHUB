
import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router";
import Cropper from "react-easy-crop";
import AdminHeader from "../components/AdminHeader";
import AdminNavbar from "../components/AdminNavbar";
import "./AdminProductEdit.css";

const API_URL = "/api";

const emptyVariant = {
    size: "",
    sku: "",
    originalPrice: "",
    price: "",
    stock: "",
    isActive: true
};

const getCroppedImage = (imageSrc, pixelCrop) => {
    return new Promise((resolve, reject) => {
        const image = new Image();

        image.onload = () => {
            const canvas = document.createElement("canvas");
            canvas.width = pixelCrop.width;
            canvas.height = pixelCrop.height;

            const context = canvas.getContext("2d");

            context.drawImage(
                image,
                pixelCrop.x,
                pixelCrop.y,
                pixelCrop.width,
                pixelCrop.height,
                0,
                0,
                pixelCrop.width,
                pixelCrop.height
            );

            canvas.toBlob(
                blob => {
                    if (!blob) {
                        reject(new Error("Image cropping failed"));
                        return;
                    }

                    resolve(
                        new File(
                            [blob],
                            `product-${Date.now()}.jpg`,
                            { type: "image/jpeg" }
                        )
                    );
                },
                "image/jpeg",
                0.9
            );
        };

        image.onerror = () => reject(new Error("Unable to load image"));
        image.src = imageSrc;
    });
};

function AdminProductEdit() {
    const { id } = useParams();
    const navigate = useNavigate();
    const [validationErrors, setValidationErrors] = useState({});

    const [product, setProduct] = useState(null);
    const [categories, setCategories] = useState([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    const [name, setName] = useState("");
    const [description, setDescription] = useState("");
    const [categoryId, setCategoryId] = useState("");
    const [variants, setVariants] = useState([]);
    const [existingImages, setExistingImages] = useState([]);
    const [newImages, setNewImages] = useState([]);
    const [newImagePreviews, setNewImagePreviews] = useState([]);
    const [isPublished, setIsPublished] = useState(false);

    const [cropImage, setCropImage] = useState(null);
    const [pendingImages, setPendingImages] = useState([]);
    const [currentImageIndex, setCurrentImageIndex] = useState(0);
    const [showCropper, setShowCropper] = useState(false);
    const [crop, setCrop] = useState({ x: 0, y: 0 });
    const [zoom, setZoom] = useState(1);
    const [croppedAreaPixels, setCroppedAreaPixels] = useState(null);

    const [showVariantDeleteModal, setShowVariantDeleteModal] = useState(false);
    const [deleteVariantIndex, setDeleteVariantIndex] = useState(null);
    

    useEffect(() => {
        const fetchProduct = async () => {
            try {
                const response = await fetch(`${API_URL}/products/admin/${id}`, {
                    credentials: "include"
                });

                const data = await response.json();

                if (!response.ok) {
                    throw new Error(data.message || "Failed to fetch product");
                }

                setProduct(data.product);
            } catch (error) {
                setError(error.message);
            } finally {
                setLoading(false);
            }
        };

        fetchProduct();
    }, [id]);

    useEffect(() => {
        const fetchCategories = async () => {
            try {
                const response = await fetch(`${API_URL}/category`, {
                    credentials: "include"
                });

                const data = await response.json();

                if (!response.ok) {
                    throw new Error(data.message || "Failed to fetch categories");
                }

                setCategories(data.categories || []);
            } catch (error) {
                setError(error.message);
            }
        };

        fetchCategories();
    }, []);

    useEffect(() => {
        if (product) {
            setName(product.name || "");
            setDescription(product.description || "");
            setCategoryId(product.categoryId?._id || product.categoryId || "");
            setVariants(product.variants || []);
            setExistingImages(product.images || []);
            setIsPublished(product.isPublished || false);
        }
    }, [product]);

    useEffect(() => {
        const previews = newImages.map(image =>
            URL.createObjectURL(image)
        );

        setNewImagePreviews(previews);

        return () => {
            previews.forEach(url => URL.revokeObjectURL(url));
        };
    }, [newImages]);

    useEffect(() => {
        return () => {
            if (cropImage) {
                URL.revokeObjectURL(cropImage);
            }
        };
    }, [cropImage]);

    const handleImageSelect = (event) => {
        const selectedFiles = Array.from(event.target.files);

        event.target.value = "";

        if (existingImages.length + newImages.length + selectedFiles.length > 4) {
            setError("Maximum 4 product images are allowed.");
            return;
        }

        if (selectedFiles.some(file => !file.type.startsWith("image/"))) {
            setError("Please select valid image files.");
            return;
        }

        if (selectedFiles.length === 0) return;

        setError("");
        setPendingImages(selectedFiles);
        setCurrentImageIndex(0);
        setCrop({ x: 0, y: 0 });
        setZoom(1);
        setCropImage(URL.createObjectURL(selectedFiles[0]));
        setShowCropper(true);
    };

    const handleCropComplete = (_, croppedPixels) => {
        setCroppedAreaPixels(croppedPixels);
    };

    const handleCropSave = async () => {
        try {
            if (!croppedAreaPixels || !cropImage) {
                setError("Please crop the image before saving.");
                return;
            }

            const croppedFile = await getCroppedImage(
                cropImage,
                croppedAreaPixels
            );

            setNewImages(previous => [...previous, croppedFile]);

            const nextIndex = currentImageIndex + 1;

            if (nextIndex < pendingImages.length) {
                setCurrentImageIndex(nextIndex);
                setCrop({ x: 0, y: 0 });
                setZoom(1);
                setCroppedAreaPixels(null);
                setCropImage(URL.createObjectURL(pendingImages[nextIndex]));
            } else {
                setShowCropper(false);
                setPendingImages([]);
                setCurrentImageIndex(0);
                setCropImage(null);
                setCroppedAreaPixels(null);
            }
        } catch (error) {
            setError(error.message || "Image cropping failed");
        }
    };

    const handleCropCancel = () => {
        setShowCropper(false);
        setPendingImages([]);
        setCurrentImageIndex(0);
        setCropImage(null);
        setCroppedAreaPixels(null);
    };

    const removeExistingImage = (index) => {
        setExistingImages(previous =>
            previous.filter((_, i) => i !== index)
        );
    };

    const setPrimaryImage = (index) => {
        setExistingImages(previous => {
            const updatedImages = [...previous];
            const [selectedImage] = updatedImages.splice(index, 1);
            updatedImages.unshift(selectedImage);
            return updatedImages;
        });
    };

    const removeNewImage = (index) => {
        setNewImages(previous =>
            previous.filter((_, i) => i !== index)
        );
    };

    const handleVariantChange = (index, field, value) => {
        setVariants(previous =>
            previous.map((variant, i) =>
                i === index
                    ? { ...variant, [field]: value }
                    : variant
            )
        );
    };

    const addVariant = () => {
        setVariants(previous => [
            ...previous,
            { ...emptyVariant }
        ]);
    };

    const removeVariant = (index) => {
        setVariants(previous =>
            previous.filter((_, i) => i !== index)
        );
    };

    const handleDeleteVariant = () => {
        removeVariant(deleteVariantIndex);
        setShowVariantDeleteModal(false);
        setDeleteVariantIndex(null);
    };  

    const handleSubmit = async (event) => {
        event.preventDefault();
        setError("");

        if (!name.trim()) {
            setValidationErrors({
                productName: "Product name is required."
            });
            return;
        }
        if (!description.trim()) {
            setError("Product description is required.");
            return;
        }      

        if (!description.trim()) {
            setError("Product description is required.");
            return;
        }
        if (
            description.trim().length < 5 ||
            description.trim().length > 1000
        ) {
            setValidationErrors({
                description: "Description must be between 5 and 1000 characters."
            });
            return;
        }        

        if (!categoryId) {
            setValidationErrors({
                category: "Please select a category."
            });
            return;
        }

        if (existingImages.length + newImages.length === 0) {
            setValidationErrors({
                productImages: "At least one product image is required."
            });
            return;
        }
        if (existingImages.length + newImages.length > 4) {
            setError("Maximum 4 product images are allowed.");
            return;
        }

        if (variants.length === 0) {
            setValidationErrors({
                variants: "At least one product variant is required."
            });
            return;
        }

        for (const variant of variants) {
            if (
                !variant.size?.trim() ||
                !variant.sku?.trim() ||
                variant.price === "" ||
                variant.originalPrice === "" ||
                variant.stock === ""
            ) {
                setError("Please complete all variant fields.");
                return;
            }

            if (
                Number(variant.price) <= 0 ||
                Number(variant.originalPrice) <= 0 ||
                Number(variant.stock) < 0 ||
                Number(variant.price) > Number(variant.originalPrice) ||
                !Number.isInteger(Number(variant.stock))
            ) {
                setError("Please enter valid variant prices and stock.");
                return;
            }
        }

        const formData = new FormData();

        formData.append("name", name.trim());
        formData.append("description", description.trim());
        formData.append("categoryId", categoryId);
        formData.append("variants", JSON.stringify(variants));
        formData.append("isPublished", String(isPublished));
        formData.append("existingImages", JSON.stringify(existingImages));

        newImages.forEach(image => {
            formData.append("images", image);
        });

        try {
            setSaving(true);

            const response = await fetch(`${API_URL}/products/${id}`, {
                method: "PUT",
                credentials: "include",
                body: formData
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Failed to update product");
            }

            navigate("/admin/products");
        } catch (error) {
            setError(error.message);
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return <div>Loading product...</div>;
    }

    if (!product) {
        return <div>{error || "Product not found"}</div>;
    }
     console.log("AdminProductEdit component loaded");
    return (
        <div className="admin-product-edit-page">
            <AdminNavbar />

            <div className="admin-product-edit-layout">
                <AdminHeader />

                <div className="admin-product-edit-content">
                    <div className="admin-product-edit-heading">
                        <div>
                            <h2>Edit Product</h2>
                            <p>Update your product details</p>
                        </div>

                        <button
                            type="button"
                            className="admin-edit-cancel-btn"
                            onClick={() => navigate("/admin/products")}
                        >
                            Cancel
                        </button>
                    </div>

                    <form
                        className="admin-product-edit-form"
                        onSubmit={handleSubmit}
                    >
                        <div className="admin-edit-section">
                            <h3>Basic Information</h3>

                            <div className="admin-edit-form-group">
                                <label>Product Name</label>

                                    <input
                                        type="text"
                                        className={validationErrors.productName ? "input-error" : ""}
                                        value={name}
                                        onChange={e => {
                                            setName(e.target.value);
                                            setValidationErrors({});
                                        }}
                                        placeholder="Enter product name"
                                    />

                                    {validationErrors.productName && (
                                        <p className="admin-field-error">
                                            {validationErrors.productName}
                                        </p>
                                    )}
                            </div>

                            <div className="admin-edit-form-group">
                                <label>Description</label>

                                <textarea
                                    className={validationErrors.description ? "input-error" : ""}
                                    value={description}
                                    onChange={e => {
                                        setDescription(e.target.value);
                                        setValidationErrors({});
                                    }}
                                    placeholder="Enter product description"
                                    rows="5"
                                />

                                {validationErrors.description && (
                                    <p className="admin-field-error">
                                        {validationErrors.description}
                                    </p>
                                )}
                            </div>

                            <div className="admin-edit-form-group">
                                <label>Category</label>

                                <select
                                    className={validationErrors.category ? "input-error" : ""}
                                    value={categoryId}
                                    onChange={e => {
                                        setCategoryId(e.target.value);
                                        setValidationErrors({});
                                    }}
                                >
                                    <option value="">Select Category</option>

                                    {categories.map(category => (
                                        <option
                                            key={category._id}
                                            value={category._id}
                                        >
                                            {category.name}
                                        </option>
                                    ))}
                                </select>

                                {validationErrors.category && (
                                    <p className="admin-field-error">
                                        {validationErrors.category}
                                    </p>
                                )}
                            </div>
                        </div>

                        <div className="admin-edit-section">
                            <h3>Product Images</h3>

                            <div className="admin-edit-images">
                                {existingImages.map((image, index) => (
                                    <div
                                        className="admin-edit-image"
                                        key={image}
                                        >
                                        <img
                                            src={image.startsWith("http")
                                                ? image
                                                : `http://localhost:5000${image}`}
                                            alt={`Product ${index + 1}`}
                                        />

                                        {index === 0 ? (
                                            <span className="admin-primary-image-label">
                                                 Primary Image
                                            </span>
                                        ) : (
                                        <button
                                           type="button"
                                            className="admin-set-primary-btn"
                                            onClick={() => setPrimaryImage(index)}
                                        >
                                        Set as Primary
                                        </button>
                                         )}

                                        <button
                                            type="button"
                                            onClick={() => removeExistingImage(index)}
                                        >
                                            Remove
                                        </button>

                                        <span>Existing</span>
                                    </div>
                                ))}

                                {newImagePreviews.map((preview, index) => (
                                    <div
                                        className="admin-edit-image"
                                        key={`${newImages[index].name}-${index}`}
                                    >
                                        <img
                                            src={preview}
                                            alt={`New product ${index + 1}`}
                                        />

                                        <button
                                            type="button"
                                            onClick={() => removeNewImage(index)}
                                        >
                                            Remove
                                        </button>

                                        <span>New Image</span>
                                    </div>
                                ))}
                            </div>

                            <p className="admin-edit-image-count">
                                {existingImages.length + newImages.length} / 4 images
                            </p>
                            {validationErrors.productImages && (
                                <p className="admin-field-error">
                                    {validationErrors.productImages}
                                </p>
                            )}                            

                            {existingImages.length + newImages.length < 4 && (
                                <label className="admin-edit-upload-btn">
                                    Add Images
                                    <input
                                        type="file"
                                        accept="image/*"
                                        multiple
                                        onChange={handleImageSelect}
                                    />
                                </label>
                            )}
                        </div>

                        <div className="admin-edit-section">
                            <div className="admin-edit-section-heading">
                                <h3>Product Variants</h3>
                                {validationErrors.variants && (
                                    <p className="admin-field-error">
                                        {validationErrors.variants}
                                    </p>
                                )}
                                <button
                                    type="button"
                                    className="admin-edit-add-variant-btn"
                                    onClick={addVariant}
                                >
                                    + Add Variant
                                </button>
                            </div>

                            {variants.map((variant, index) => (
                                <div
                                    className="admin-edit-variant-card"
                                    key={variant._id || index}
                                >
                                    <div className="admin-edit-variant-heading">
                                        <h4>Variant {index + 1}</h4>
                                        <button
                                            type="button"
                                            className="admin-edit-remove-variant"
                                            onClick={() => {
                                                setDeleteVariantIndex(index);
                                                setShowVariantDeleteModal(true);
                                            }}
                                        >
                                            Delete
                                        </button>
                                    </div>

                                    <div className="admin-edit-variant-grid">
                                        <div className="admin-edit-form-group">
                                            <label>Size</label>

                                            <input
                                                type="text"
                                                value={variant.size}
                                                onChange={e =>
                                                    handleVariantChange(
                                                        index,
                                                        "size",
                                                        e.target.value
                                                    )
                                                }
                                                placeholder="Enter size"
                                            />
                                        </div>

                                        <div className="admin-edit-form-group">
                                            <label>SKU</label>

                                            <input
                                                type="text"
                                                value={variant.sku}
                                                onChange={e =>
                                                    handleVariantChange(
                                                        index,
                                                        "sku",
                                                        e.target.value
                                                    )
                                                }
                                                placeholder="Enter SKU"
                                            />
                                        </div>

                                        <div className="admin-edit-form-group">
                                            <label>Original Price</label>

                                            <input
                                                type="number"
                                                min="0"
                                                value={variant.originalPrice}
                                                onChange={e =>
                                                    handleVariantChange(
                                                        index,
                                                        "originalPrice",
                                                        e.target.value
                                                    )
                                                }
                                                placeholder="Original price"
                                            />
                                        </div>

                                        <div className="admin-edit-form-group">
                                            <label>Selling Price</label>

                                            <input
                                                type="number"
                                                min="0"
                                                value={variant.price}
                                                onChange={e =>
                                                    handleVariantChange(
                                                        index,
                                                        "price",
                                                        e.target.value
                                                    )
                                                }
                                                placeholder="Selling price"
                                            />
                                        </div>

                                        <div className="admin-edit-form-group">
                                            <label>Stock</label>

                                            <input
                                                type="number"
                                                min="0"
                                                step="1"
                                                value={variant.stock}
                                                onChange={e =>
                                                    handleVariantChange(
                                                        index,
                                                        "stock",
                                                        e.target.value
                                                    )
                                                }
                                                placeholder="Enter stock"
                                            />
                                        </div>

                                        <div className="admin-edit-form-group admin-edit-variant-status">
                                            <label>
                                                <input
                                                    type="checkbox"
                                                    checked={variant.isActive}
                                                    onChange={e =>
                                                        handleVariantChange(
                                                            index,
                                                            "isActive",
                                                            e.target.checked
                                                        )
                                                    }
                                                />
                                                Active
                                            </label>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>

                        <div className="admin-edit-section">
                            <h3>Publication Status</h3>

                            <label className="admin-edit-publish-toggle">
                                <input
                                    type="checkbox"
                                    checked={isPublished}
                                    onChange={e => setIsPublished(e.target.checked)}
                                />
                                Publish this product
                            </label>
                        </div>

                        {error && (
                            <p className="admin-product-edit-error">
                                {error}
                            </p>
                        )}

                        <div className="admin-edit-actions">
                            <button
                                type="button"
                                className="admin-edit-cancel-btn"
                                onClick={() => navigate("/admin/products")}
                            >
                                Cancel
                            </button>

                            <button
                                type="submit"
                                className="admin-edit-save-btn"
                                disabled={saving}
                            >
                                {saving ? "Saving..." : "Save Changes"}
                            </button>
                        </div>
                    </form>
                </div>
            </div>

            {showCropper && cropImage && (
                <div className="admin-edit-crop-modal">
                    <div className="admin-edit-crop-container">
                        <h3>
                            Crop Image {currentImageIndex + 1} of {pendingImages.length}
                        </h3>

                        <div className="admin-edit-crop-area">
                            <Cropper
                                image={cropImage}
                                crop={crop}
                                zoom={zoom}
                                aspect={1}
                                onCropChange={setCrop}
                                onZoomChange={setZoom}
                                onCropComplete={handleCropComplete}
                            />
                        </div>

                        <div className="admin-edit-zoom">
                            <label>Zoom</label>

                            <input
                                type="range"
                                min="1"
                                max="3"
                                step="0.1"
                                value={zoom}
                                onChange={e => setZoom(Number(e.target.value))}
                            />
                        </div>

                        <div className="admin-edit-crop-actions">
                            <button
                                type="button"
                                onClick={handleCropCancel}
                            >
                                Cancel
                            </button>

                            <button
                                type="button"
                                onClick={handleCropSave}
                            >
                                {currentImageIndex + 1 === pendingImages.length
                                    ? "Finish Cropping"
                                    : "Next Image"}
                            </button>
                        </div>
                    </div>
                </div>
            )}
                {showVariantDeleteModal && (
                    <div className="variant-modal-overlay">
                        <div className="variant-delete-modal">
                            <div className="variant-delete-icon">!</div>

                            <h2>Delete Variant?</h2>

                            <p>
                                Are you sure you want to delete this variant?
                                This action cannot be undone.
                            </p>

                            <div className="variant-form-actions">
                                <button
                                    type="button"
                                    onClick={handleDeleteVariant}
                                >
                                    Yes, Delete
                                </button>

                                <button
                                    type="button"
                                    onClick={() => {
                                        setShowVariantDeleteModal(false);
                                        setDeleteVariantIndex(null);
                                    }}
                                >
                                    Cancel
                                </button>
                            </div>
                        </div>
                    </div>
                )}            
        </div>
    );
}

export default AdminProductEdit;
