
import { useState, useEffect} from "react";
import Cropper from "react-easy-crop";
import AdminHeader from "../components/AdminHeader";
import AdminNavbar from "../components/AdminNavbar";
import "./AdminProducts.css";
import { useNavigate,useSearchParams} from "react-router";

const API_URL = "/api";

const emptyVariant = {
    size: "",
    sku: "",
    originalPrice: "",
    price: "",
    stock: "",
    isActive: true
};

function AdminProducts() {
    const navigate = useNavigate();

    const [searchParams, setSearchParams] = useSearchParams();

    const searchParamsString = searchParams.toString();

    const search = searchParams.get("search") || "";
    const sort = searchParams.get("sort") || "latest";
    const categoryId = searchParams.get("categoryId") || "";

    const page = Math.max(
        Number.parseInt(searchParams.get("page"), 10) || 1,
        1
    );

    
    
    const [refreshKey, setRefreshKey] = useState(0);    
    const [searchInput, setSearchInput] = useState(search);
    const [products, setProducts] = useState([]);
    const [totalProducts, setTotalProducts] = useState(0);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [categories, setCategories] = useState([]);
    const [categoryError, setCategoryError] = useState("");
    const [totalPages, setTotalPages] = useState(1);
    const [showAddForm, setShowAddForm] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [productName, setProductName] = useState("");
    const [productDescription, setProductDescription] = useState("");
    const [productCategory, setProductCategory] = useState("");
    const [variants, setVariants] = useState([{ ...emptyVariant }]);
    const [productImages, setProductImages] = useState([]);
    const [isPublished, setIsPublished] = useState(true);
    const [cropImage, setCropImage] = useState(null);
    const [crop, setCrop] = useState({ x: 0, y: 0 });
    const [zoom, setZoom] = useState(1);
    const [croppedAreaPixels, setCroppedAreaPixels] = useState(null);
    const [showCropper, setShowCropper] = useState(false);
    const [pendingImages, setPendingImages] = useState([]);
    const [currentImageIndex, setCurrentImageIndex] = useState(0);
    const [previewUrls, setPreviewUrls] = useState([]);
    const [validationErrors, setValidationErrors] = useState({});
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [deleteProductId, setDeleteProductId] = useState('');

    const handleClearFilters = () => {
        setSearchInput("");
        setSearchParams(new URLSearchParams(), {
            replace: true
        });
    };    

    useEffect(() => {
        setSearchInput(search);
    }, [search]);

    useEffect(() => {
        const timeoutId = setTimeout(() => {
            const trimmedSearch = searchInput.trim();

            if (trimmedSearch === search) return;

            const params = new URLSearchParams(searchParamsString);

            if (trimmedSearch) {
                params.set("search", trimmedSearch);
            } else {
                params.delete("search");
            }

            params.delete("page");

            setSearchParams(params, {
                replace: true
            });

        }, 500);

        return () => {
            clearTimeout(timeoutId);
        };

    }, [searchInput, search, searchParamsString, setSearchParams]);    

    useEffect(() => {
        const fetchCategories = async () => {
            try {
                setCategoryError("");

                let currentPage = 1;
                let allCategories = [];
                let pages = 1;

                do {
                    const response = await fetch(
                        `${API_URL}/category?page=${currentPage}`,
                        {
                            method: "GET",
                            credentials: "include"
                        }
                    );

                    const data = await response.json();

                    if (!response.ok) {
                        throw new Error(data.message || "Failed to fetch categories");
                    }

                    allCategories = [...allCategories, ...data.categories];
                    pages = data.totalPages;
                    currentPage++;
                } while (currentPage <= pages);

                setCategories(allCategories);
            } catch (error) {
                setCategoryError(error.message);
            }
        };

        fetchCategories();
    }, []);

        useEffect(() => {
            let cancelled = false;

            const fetchProducts = async () => {
                try {
                    setLoading(true);
                    setError("");

                    const params = new URLSearchParams({
                        page: String(page),
                        search: search.trim(),
                        sort
                    });

                    if (categoryId) {
                        params.set("categoryId", categoryId);
                    }

                    const response = await fetch(
                        `${API_URL}/products/admin?${params.toString()}`,
                        {
                            method: "GET",
                            credentials: "include"
                        }
                    );

                    const data = await response.json();

                    if (!response.ok) {
                        throw new Error(
                            data.message || "Failed to fetch products"
                        );
                    }

                    if (cancelled) return;

                    setProducts(data.products || []);
                    setTotalProducts(data.pagination.totalProducts);
                    setTotalPages(data.pagination.totalPages);

                } catch (error) {
                    if (cancelled) return;

                    setError(error.message);
                    setProducts([]);

                } finally {
                    if (!cancelled) {
                        setLoading(false);
                    }
                }
            };

            fetchProducts();

            return () => {
                cancelled = true;
            };

        }, [page, search, sort, categoryId, refreshKey]);

    useEffect(() => {
        const urls = productImages.map(image => URL.createObjectURL(image));

        setPreviewUrls(urls);

        return () => {
            urls.forEach(url => URL.revokeObjectURL(url));
        };
    }, [productImages]);

        const updateListParams = (key, value) => {
            const params = new URLSearchParams(searchParamsString);

            if (value) {
                params.set(key, value);
            } else {
                params.delete(key);
            }

            params.delete("page");

            setSearchParams(params);
        };

        const handleSortChange = (value) => {
            updateListParams("sort", value);
        };

        const handleCategoryChange = (value) => {
            updateListParams("categoryId", value);
        };

        const handlePageChange = (nextPage) => {
            const params = new URLSearchParams(searchParamsString);

            if (nextPage <= 1) {
                params.delete("page");
            } else {
                params.set("page", String(nextPage));
            }

            setSearchParams(params);
        };    

    const handleVariantChange = (index, field, value) => {
        setVariants(previousVariants =>
            previousVariants.map((variant, i) =>
                i === index ? { ...variant, [field]: value } : variant
            )
        );
    };

    const handleAddVariant = () => {
        setVariants(previousVariants => [
            ...previousVariants,
            { ...emptyVariant }
        ]);
    };

    const handleRemoveVariant = (index) => {
        if (variants.length === 1) {
            setError("At least one variant is required");
            return;
        }

        setVariants(previousVariants =>
            previousVariants.filter((_, i) => i !== index)
        );

        setError("");
    };

    const resetAddForm = () => {
        if (cropImage) {
            URL.revokeObjectURL(cropImage);
        }

        setProductName("");
        setProductDescription("");
        setProductCategory("");
        setVariants([{ ...emptyVariant }]);
        setProductImages([]);
        setIsPublished(true);
        setCropImage(null);
        setCrop({ x: 0, y: 0 });
        setZoom(1);
        setCroppedAreaPixels(null);
        setShowCropper(false);
        setPendingImages([]);
        setCurrentImageIndex(0);
        setError("");
    };

    const handleImageSelect = (e) => {
        const files = Array.from(e.target.files);

        if (!files.length) return;

        if (productImages.length + files.length > 4) {
            setError("Maximum 4 images are allowed");
            e.target.value = "";
            return;
        }

        const validFiles = files.filter(file =>
            file.type.startsWith("image/")
        );

        if (validFiles.length !== files.length) {
            setError("Please select only image files");
            e.target.value = "";
            return;
        }

        setError("");
        setPendingImages(validFiles);
        setCurrentImageIndex(0);
        setCropImage(URL.createObjectURL(validFiles[0]));
        setCrop({ x: 0, y: 0 });
        setZoom(1);
        setCroppedAreaPixels(null);
        setShowCropper(true);
        e.target.value = "";
    };

    const onCropComplete = (_, croppedPixels) => {
        setCroppedAreaPixels(croppedPixels);
    };

    const getCroppedImage = async (imageSrc, pixelCrop) => {
        const image = new Image();
        image.src = imageSrc;

        await new Promise((resolve, reject) => {
            image.onload = resolve;
            image.onerror = reject;
        });

        const canvas = document.createElement("canvas");
        const context = canvas.getContext("2d");

        canvas.width = pixelCrop.width;
        canvas.height = pixelCrop.height;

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

        return new Promise((resolve, reject) => {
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
        });
    };

    const handleCropSave = async () => {
        try {
            if (!croppedAreaPixels) {
                setError("Please adjust the crop area");
                return;
            }

            const croppedFile = await getCroppedImage(
                cropImage,
                croppedAreaPixels
            );

            setProductImages(previousImages => [
                ...previousImages,
                croppedFile
            ]);

            URL.revokeObjectURL(cropImage);

            const nextIndex = currentImageIndex + 1;

            if (nextIndex < pendingImages.length) {
                const nextImage = URL.createObjectURL(pendingImages[nextIndex]);

                setCurrentImageIndex(nextIndex);
                setCropImage(nextImage);
                setCrop({ x: 0, y: 0 });
                setZoom(1);
                setCroppedAreaPixels(null);
            } else {
                setShowCropper(false);
                setPendingImages([]);
                setCropImage(null);
                setCroppedAreaPixels(null);
            }

            setError("");
        } catch (error) {
            setError(error.message);
        }
    };


        const handleAddProduct = async () => {
            try {
                setError("");
                setValidationErrors({});

                const errors = {};

                if (!productName.trim()) {
                    errors.productName = "Product name is required.";
                } else if (!/^[A-Za-z0-9 .-]{2,100}$/.test(productName.trim())) {
                    errors.productName = "Enter a valid product name ";
                }
                if (!productDescription.trim()) {
                    errors.productDescription = "Product description is required.";
                } else if (productDescription.trim().length < 5) {
                    errors.productDescription = "Description must be at least 5 characters.";
                } else if (productDescription.trim().length > 1000) {
                    errors.productDescription = "Description cannot exceed 1000 characters.";
                }

                if (!productCategory) {
                    errors.productCategory = "Please select a category.";
                }

                if (variants.length === 0) {
                    errors.variants = "At least one variant is required.";
                }

                if (productImages.length === 0) {
                    errors.productImages = "Please select product images.";
                }

                if (productImages.length > 4) {
                    errors.productImages = "Maximum 4 images are allowed.";
                }

                const sizes = variants.map(variant =>
                    variant.size.trim().toLowerCase()
                );

                const skus = variants.map(variant =>
                    variant.sku.trim().toLowerCase()
                );

                variants.forEach((variant, index) => {
                    if (!variant.size.trim()) {
                        errors[`variant_${index}_size`] = "Size is required.";
                    } else if (!/^[A-Za-z0-9 ]{1,20}$/.test(variant.size.trim())) {
                        errors[`variant_${index}_size`] = "Enter a valid size using letters and numbers only.";
                    }
                    if (!variant.sku.trim()) {
                        errors[`variant_${index}_sku`] = "SKU is required.";
                    } else if (!/^[A-Za-z0-9_-]{3,30}$/.test(variant.sku.trim())) {
                        errors[`variant_${index}_sku`] = "Enter a valid SKU (3-30 letters, numbers, hyphens or underscores).";
                    }

                    if (variant.price === "") {
                        errors[`variant_${index}_price`] = "Selling price is required.";
                    } else if (Number(variant.price) <= 0) {
                        errors[`variant_${index}_price`] = "Selling price must be greater than 0.";
                    }

                    if (variant.originalPrice === "") {
                        errors[`variant_${index}_originalPrice`] = "Original price is required.";
                    } else if (Number(variant.originalPrice) <= 0) {
                        errors[`variant_${index}_originalPrice`] = "Original price must be greater than 0.";
                    }

                    if (variant.stock === "") {
                        errors[`variant_${index}_stock`] = "Stock is required.";
                    } else if (
                        !Number.isInteger(Number(variant.stock)) ||
                        Number(variant.stock) < 0
                    ) {
                        errors[`variant_${index}_stock`] = "Enter a valid whole number for stock.";
                    }

                    if (
                        variant.price !== "" &&
                        variant.originalPrice !== "" &&
                        Number(variant.price) > Number(variant.originalPrice)
                    ) {
                        errors[`variant_${index}_price`] = "Selling price cannot be greater than original price.";
                    }

                    if (
                        variant.size.trim() &&
                        sizes.filter(size => size === variant.size.trim().toLowerCase()).length > 1
                    ) {
                        errors[`variant_${index}_size`] = "Duplicate size is not allowed.";
                    }

                    if (
                        variant.sku.trim() &&
                        skus.filter(sku => sku === variant.sku.trim().toLowerCase()).length > 1
                    ) {
                        errors[`variant_${index}_sku`] = "Duplicate SKU is not allowed.";
                    }
                });

                if (Object.keys(errors).length > 0) {
                    setValidationErrors(errors);
                    return;
                }

                const formData = new FormData();

                formData.append("name", productName.trim());
                formData.append("description", productDescription.trim());
                formData.append("categoryId", productCategory);

                formData.append(
                    "variants",
                    JSON.stringify(
                        variants.map(variant => ({
                            size: variant.size.trim(),
                            sku: variant.sku.trim(),
                            price: Number(variant.price),
                            originalPrice: Number(variant.originalPrice),
                            stock: Number(variant.stock),
                            isActive: variant.isActive
                        }))
                    )
                );

                formData.append("isPublished", String(isPublished));

                productImages.forEach(image => {
                    formData.append("images", image);
                });

                setSubmitting(true);

                const response = await fetch(`${API_URL}/products`, {
                    method: "POST",
                    credentials: "include",
                    body: formData
                });

                const data = await response.json();

                if (!response.ok) {
                    throw new Error(data.message || "Failed to add product");
                }

                resetAddForm();
                setShowAddForm(false);

                const params = new URLSearchParams(searchParamsString);
                params.delete("page");

                setSearchParams(params);
                setRefreshKey(previous => previous + 1);
            } catch (error) {
                setError(error.message);
            } finally {
                setSubmitting(false);
            }
        };


    const handleDeleteProduct = async () => {
        try {
            const response = await fetch(
                `${API_URL}/products/${deleteProductId}`,
                {
                    method: "DELETE",
                    credentials: "include"
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Failed to delete product");
            }

            setShowDeleteModal(false);
            setDeleteProductId('');

            if (products.length === 1 && page > 1) {
                handlePageChange(page - 1);
            } else {
                setRefreshKey(previous => previous + 1);
            }

        } catch (error) {
            setError(error.message);
        }
    };

    return (
        <div className="admin-products-page">
            <AdminNavbar />

            <div className="admin-product-layout">
                <AdminHeader />

                <main className="admin-products-content">
                    <div className="admin-products-heading">
                        <h1>Products</h1>
                    </div>

                    <section className="admin-products-summary">
                        <div className="admin-products-summary-top">
                            <p>TOTAL PRODUCTS</p>
                            <span className="admin-products-summary-icon">▣</span>
                        </div>

                        <h2>{loading ? "..." : totalProducts}</h2>

                        <div className="admin-products-summary-bottom">
                            <p>Across {categories.length} categories</p>

                            <button
                                type="button"
                                className="admin-add-product-btn"
                                onClick={() => {
                                    setError("");
                                    setShowAddForm(true);
                                }}
                            >
                                <span>＋</span>
                                Add New Product
                            </button>
                        </div>
                    </section>

                    {showAddForm && (
                        <div className="admin-add-product-overlay">
                            <section className="admin-add-product-form">
                                <div className="admin-add-product-header">
                                    <h2>Add New Product</h2>

                                    <button
                                        type="button"
                                        onClick={() => {
                                            setShowAddForm(false);
                                            resetAddForm();
                                        }}
                                        disabled={submitting}
                                    >
                                        ×
                                    </button>
                                </div>


                                <div className="admin-product-form-group">
                                    <label>Product Name</label>
                                    <input
                                        type="text"
                                        value={productName}
                                        className={validationErrors.productName ? "input-error" : ""}
                                        onChange={e => {
                                            setProductName(e.target.value);
                                            setValidationErrors(prev => ({
                                                ...prev,
                                                productName: ""
                                            }));
                                        }}
                                        placeholder="Enter product name"
                                    />
                                    {validationErrors.productName && (
                                        <p className="admin-field-error">{validationErrors.productName}</p>
                                    )}
                                </div>

                                <div className="admin-product-form-group">
                                    <label>Description</label>
                                    <textarea
                                        value={productDescription}
                                        className={validationErrors.productDescription ? "input-error" : ""}
                                        onChange={e => {
                                            setProductDescription(e.target.value);
                                            setValidationErrors(prev => ({
                                                ...prev,
                                                productDescription: ""
                                            }));
                                        }}
                                        placeholder="Enter product description"
                                    />
                                    {validationErrors.productDescription && (
                                        <p className="admin-field-error">{validationErrors.productDescription}</p>
                                    )}
                                </div>

                                <div className="admin-product-form-group">
                                    <label>Category</label>
                                    <select
                                        value={productCategory}
                                        className={validationErrors.productCategory ? "input-error" : ""}
                                        onChange={e => {
                                            setProductCategory(e.target.value);
                                            setValidationErrors(prev => ({
                                                ...prev,
                                                productCategory: ""
                                            }));
                                        }}
                                    >
                                        <option value="">Select Category</option>

                                        {categories.map(category => (
                                            <option key={category._id} value={category._id}>
                                                {category.name}
                                            </option>
                                        ))}
                                    </select>
                                    {validationErrors.productCategory && (
                                        <p className="admin-field-error">{validationErrors.productCategory}</p>
                                    )}
                                </div>


                                    <div className="admin-product-variants">
                                        <h3>Product Variants</h3>

                                        {validationErrors.variants && (
                                            <p className="admin-field-error">{validationErrors.variants}</p>
                                        )}

                                        {variants.map((variant, index) => (
                                            <div className="admin-product-variant" key={index}>
                                                <h4>Variant {index + 1}</h4>

                                                <div className="admin-product-form-group">
                                                    <label>Size</label>
                                                    <input
                                                        type="text"
                                                        value={variant.size}
                                                        className={validationErrors[`variant_${index}_size`] ? "input-error" : ""}
                                                        onChange={e => {
                                                            handleVariantChange(index, "size", e.target.value);
                                                            setValidationErrors(prev => ({
                                                                ...prev,
                                                                [`variant_${index}_size`]: ""
                                                            }));
                                                        }}
                                                        placeholder="Enter size"
                                                    />
                                                    {validationErrors[`variant_${index}_size`] && (
                                                        <p className="admin-field-error">
                                                            {validationErrors[`variant_${index}_size`]}
                                                        </p>
                                                    )}
                                                </div>

                                                <div className="admin-product-form-group">
                                                    <label>SKU</label>
                                                    <input
                                                        type="text"
                                                        value={variant.sku}
                                                        className={validationErrors[`variant_${index}_sku`] ? "input-error" : ""}
                                                        onChange={e => {
                                                            handleVariantChange(index, "sku", e.target.value);
                                                            setValidationErrors(prev => ({
                                                                ...prev,
                                                                [`variant_${index}_sku`]: ""
                                                            }));
                                                        }}
                                                        placeholder="Enter unique SKU"
                                                    />
                                                    {validationErrors[`variant_${index}_sku`] && (
                                                        <p className="admin-field-error">
                                                            {validationErrors[`variant_${index}_sku`]}
                                                        </p>
                                                    )}
                                                </div>

                                                <div className="admin-product-form-group">
                                                    <label>Original Price</label>
                                                    <input
                                                        type="number"
                                                        min="0"
                                                        value={variant.originalPrice}
                                                        className={validationErrors[`variant_${index}_originalPrice`] ? "input-error" : ""}
                                                        onChange={e => {
                                                            handleVariantChange(index, "originalPrice", e.target.value);
                                                            setValidationErrors(prev => ({
                                                                ...prev,
                                                                [`variant_${index}_originalPrice`]: ""
                                                            }));
                                                        }}
                                                        placeholder="Enter original price"
                                                    />
                                                    {validationErrors[`variant_${index}_originalPrice`] && (
                                                        <p className="admin-field-error">
                                                            {validationErrors[`variant_${index}_originalPrice`]}
                                                        </p>
                                                    )}
                                                </div>

                                                <div className="admin-product-form-group">
                                                    <label>Selling Price</label>
                                                    <input
                                                        type="number"
                                                        min="0"
                                                        value={variant.price}
                                                        className={validationErrors[`variant_${index}_price`] ? "input-error" : ""}
                                                        onChange={e => {
                                                            handleVariantChange(index, "price", e.target.value);
                                                            setValidationErrors(prev => ({
                                                                ...prev,
                                                                [`variant_${index}_price`]: ""
                                                            }));
                                                        }}
                                                        placeholder="Enter selling price"
                                                    />
                                                    {validationErrors[`variant_${index}_price`] && (
                                                        <p className="admin-field-error">
                                                            {validationErrors[`variant_${index}_price`]}
                                                        </p>
                                                    )}
                                                </div>

                                                <div className="admin-product-form-group">
                                                    <label>Stock</label>
                                                    <input
                                                        type="number"
                                                        min="0"
                                                        step="1"
                                                        value={variant.stock}
                                                        className={validationErrors[`variant_${index}_stock`] ? "input-error" : ""}
                                                        onChange={e => {
                                                            handleVariantChange(index, "stock", e.target.value);
                                                            setValidationErrors(prev => ({
                                                                ...prev,
                                                                [`variant_${index}_stock`]: ""
                                                            }));
                                                        }}
                                                        placeholder="Enter stock quantity"
                                                    />
                                                    {validationErrors[`variant_${index}_stock`] && (
                                                        <p className="admin-field-error">
                                                            {validationErrors[`variant_${index}_stock`]}
                                                        </p>
                                                    )}
                                                </div>

                                                <button
                                                    type="button"
                                                    className="admin-remove-variant-btn"
                                                    onClick={() => handleRemoveVariant(index)}
                                                >
                                                    Remove Variant
                                                </button>
                                            </div>
                                        ))}

                                        <button
                                            type="button"
                                            className="admin-add-variant-btn"
                                            onClick={handleAddVariant}
                                        >
                                            + Add Another Variant
                                        </button>
                                    </div>

                                <div className="admin-product-form-group">
                                    <label>Publish Status</label>
                                    <select
                                        value={isPublished ? "true" : "false"}
                                        onChange={e => setIsPublished(e.target.value === "true")}
                                    >
                                        <option value="true">Published</option>
                                        <option value="false">Unpublished</option>
                                    </select>
                                </div>

                                <div className="admin-product-form-group">
                                    <label>Product Images</label>
                                    <input
                                        type="file"
                                        accept="image/*"
                                        multiple
                                        className={validationErrors.productImages ? "input-error" : ""}
                                        onChange={e => {
                                            handleImageSelect(e);
                                            setValidationErrors(prev => ({
                                                ...prev,
                                                productImages: ""
                                            }));
                                        }}
                                    />

                                    <p>
                                        {productImages.length} image(s) selected.
                                        Maximum 4 images.
                                    </p>

                                    {validationErrors.productImages && (
                                        <p className="admin-field-error">
                                            {validationErrors.productImages}
                                        </p>
                                    )}

                                    <div className="admin-product-image-preview">
                                        {productImages.map((image, index) => (
                                            <div
                                                key={index}
                                                className="admin-product-image-item"
                                            >
                                                <img
                                                    src={previewUrls[index]}
                                                    alt={`Product ${index + 1}`}
                                                />

                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setProductImages(previous =>
                                                            previous.filter((_, i) => i !== index)
                                                        )
                                                    }
                                                >
                                                    Remove
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                {error && (
                                    <p className="admin-products-error">{error}</p>
                                )}

                                <div className="admin-product-form-buttons">
                                    <button
                                        type="button"
                                        onClick={handleAddProduct}
                                        disabled={submitting || showCropper}
                                    >
                                        {submitting ? "Adding..." : "Add Product"}
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => {
                                            setShowAddForm(false);
                                            resetAddForm();
                                        }}
                                        disabled={submitting}
                                    >
                                        Cancel
                                    </button>
                                </div>

                                {showCropper && cropImage && (
                                    <div className="admin-cropper-overlay">
                                        <div className="admin-cropper-modal">
                                            <h3>
                                                Crop Product Image (
                                                {currentImageIndex + 1} of {pendingImages.length})
                                            </h3>

                                            <div className="admin-cropper-container">
                                                <Cropper
                                                    image={cropImage}
                                                    crop={crop}
                                                    zoom={zoom}
                                                    aspect={1}
                                                    onCropChange={setCrop}
                                                    onZoomChange={setZoom}
                                                    onCropComplete={onCropComplete}
                                                />
                                            </div>

                                            <div className="admin-cropper-zoom">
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

                                            <div className="admin-cropper-actions">
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        if (cropImage) {
                                                            URL.revokeObjectURL(cropImage);
                                                        }

                                                        setShowCropper(false);
                                                        setCropImage(null);
                                                        setPendingImages([]);
                                                        setCroppedAreaPixels(null);
                                                    }}
                                                >
                                                    Cancel
                                                </button>

                                                <button
                                                    type="button"
                                                    onClick={handleCropSave}
                                                >
                                                    {currentImageIndex + 1 < pendingImages.length
                                                        ? "Crop & Next"
                                                        : "Crop & Done"}
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </section>
                        </div>
                    )}

                    <div className="admin-products-toolbar">
                        <div className="admin-products-search">
                            <span>⌕</span>
                            <input
                                type="text"
                                placeholder="Search by product"
                                value={searchInput}
                                onChange={e => setSearchInput(e.target.value)}
                            />
                        </div>
                        <button
                            type="button"
                            className="admin-clear-filters-btn"
                            onClick={handleClearFilters}
                        >
                            Clear
                        </button>
                        

                        <select
                            className="admin-category-filter"
                            value={categoryId}
                            onChange={e=>handleCategoryChange(e.target.value)}
                        >
                            <option value="">All Categories</option>

                            {categories.map(category => (
                                <option key={category._id} value={category._id}>
                                    {category.name}
                                </option>
                            ))}
                        </select>

                        <select
                            className="admin-stock-sort"
                            value={sort}
                            onChange={e => handleSortChange(e.target.value)}
                        >
                            <option value="latest">Latest First</option>
                            <option value="oldest">Oldest First</option>
                            <option value="priceLow">Price: Low to High</option>
                            <option value="priceHigh">Price: High to Low</option>
                            <option value="AtoZ">Name: A to Z</option>
                            <option value="ZtoA">Name: Z to A</option>
                        </select>

                    </div>

                    {categoryError && (
                        <p className="admin-products-error">
                            Category Error: {categoryError}
                        </p>
                    )}

                    {error && !showAddForm && (
                        <p className="admin-products-error">{error}</p>
                    )}

                    <section className="admin-products-table-section">
                        <div className="admin-products-table-wrapper">
                            <table className="admin-products-table">
                                <thead>
                                    <tr>
                                        <th>PRODUCT</th>
                                        <th>CATEGORY</th>
                                        <th>PRICE</th>
                                        <th>STOCK</th>
                                        <th>ACTION</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {loading ? (
                                        <tr>
                                            <td colSpan="5" className="admin-products-message">
                                                Loading products...
                                            </td>
                                        </tr>
                                    ) : products.length === 0 ? (
                                        <tr>
                                            <td colSpan="5" className="admin-products-message">
                                                No products found
                                            </td>
                                        </tr>
                                    ) : (
                                        products.map(product => {
                                            const productVariants = product.variants || [];

                                            const prices = productVariants.map(
                                                variant => Number(variant.price)
                                            );

                                            const totalStock = productVariants.reduce(
                                                (total, variant) =>
                                                    total + Number(variant.stock || 0),
                                                0
                                            );

                                            const lowestPrice = prices.length > 0
                                                ? Math.min(...prices)
                                                : 0;

                                            const highestOriginalPrice = productVariants.length > 0
                                                ? Math.max(
                                                    ...productVariants.map(
                                                        variant => Number(variant.originalPrice)
                                                    )
                                                )
                                                : 0;

                                            return (
                                                <tr key={product._id}>
                                                    <td>
                                                        <div className="admin-product-info">
                                                            {product.images?.length > 0 ? (

                                                            <img
                                                                src={product.images[0]}
                                                                alt={product.name}
                                                                className="admin-product-image"
                                                            />

                                                            ) : (
                                                                <div className="admin-product-image-placeholder">
                                                                    No Image
                                                                </div>
                                                            )}

                                                            <span>{product.name}</span>
                                                        </div>
                                                    </td>

                                                    <td>{product.categoryId?.name || "—"}</td>

                                                    <td>
                                                        <div className="admin-product-price">
                                                            <span>
                                                                ₹{lowestPrice.toLocaleString("en-IN")}
                                                            </span>

                                                            {highestOriginalPrice > lowestPrice && (
                                                                <del>
                                                                    ₹{highestOriginalPrice.toLocaleString("en-IN")}
                                                                </del>
                                                            )}
                                                        </div>
                                                    </td>

                                                    <td>
                                                        <span
                                                            className={
                                                                totalStock > 0
                                                                    ? "admin-stock-available"
                                                                    : "admin-stock-out"
                                                            }
                                                        >
                                                            {totalStock > 0
                                                                ? `${totalStock} Available`
                                                                : "Out of Stock"}
                                                        </span>
                                                    </td>

                                                    <td>
                                                        <div className="admin-product-actions">
                                                            <button
                                                                type="button"
                                                                className="admin-product-edit"
                                                                onClick={() => navigate(`/admin/product/${product._id}`)}
                                                            >
                                                                Edit
                                                            </button>

                                                            <button
                                                                type="button"
                                                                className="admin-product-delete"
                                                                onClick={()=>{
                                                                    setDeleteProductId(product._id);
                                                                    setShowDeleteModal(true)
                                                                }}
                                                            >
                                                                Delete
                                                            </button>
                                                        </div>
                                                    </td>
                                                </tr>
                                            );
                                        })
                                    )}
                                </tbody>
                            </table>
                        </div>

                        {!loading && products.length > 0 && (
                            <div className="admin-products-pagination">
                                <p>
                                    Page {page} of {totalPages}
                                </p>

                                <div className="admin-pagination-buttons">
                                    <button
                                        type="button"
                                        disabled={page <= 1}
                                        onClick={() => handlePageChange(page - 1)}
                                    >
                                        Previous
                                    </button>

                                    <button
                                        type="button"
                                        disabled={page >= totalPages}
                                        onClick={() => handlePageChange(page + 1)}
                                    >
                                        Next
                                    </button>
                                </div>
                            </div>
                        )}
                    </section>

                    {showDeleteModal && (
                        <div className="category-modal-overlay">
                            <div className="category-delete-modal">
                                <div className="category-delete-icon">!</div>
                                <h2>Delete Product?</h2>
                                <p>
                                    Are you sure you want to delete this product?
                                    This action cannot be undone.
                                </p>

                                <div className="category-form-actions">
                                    <button
                                        type="button"
                                        onClick={handleDeleteProduct}
                                    >
                                        Yes, Delete
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => {
                                            setShowDeleteModal(false);
                                            setDeleteProductId('');
                                        }}
                                    >
                                        Cancel
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}                  
                </main>
            </div>
        </div>
    );
}

export default AdminProducts;
