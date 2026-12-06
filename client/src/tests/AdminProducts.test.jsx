
import { vi, describe, it, expect, beforeEach, afterEach } from "vitest";
import {
    render,
    screen,
    fireEvent,
    waitFor,
    cleanup
} from "@testing-library/react";
import AdminProducts from "../pages/AdminProducts";

const { mockNavigate } = vi.hoisted(() => ({
    mockNavigate: vi.fn()
}));

vi.mock("react-router", async () => {
    const React = await import("react");

    return {
        useNavigate: () => mockNavigate,

        useSearchParams: () => {
            const [params, setParams] = React.useState(
                () => new URLSearchParams(window.location.search)
            );

            const updateParams = (nextParams) => {
                const updatedParams = new URLSearchParams(nextParams);

                setParams(updatedParams);

                const query = updatedParams.toString();

                window.history.replaceState(
                    {},
                    "",
                    query ? `/?${query}` : "/"
                );
            };

            return [params, updateParams];
        }
    };
});

vi.mock("../components/AdminNavbar", () => ({
    default: () => <div>Admin Navbar</div>
}));

vi.mock("../components/AdminHeader", () => ({
    default: () => <div>Admin Header</div>
}));

vi.mock("react-easy-crop", () => ({
    default: () => <div>Image Cropper</div>
}));

const mockCategory = {
    _id: "category1",
    name: "Sunglass"
};

const mockProduct = {
    _id: "product1",
    name: "Classic Sunglasses",
    categoryId: {
        _id: "category1",
        name: "Sunglass"
    },
    images: ["sunglass.jpg"],
    variants: [
        {
            size: "Medium",
            sku: "SUN001",
            price: 1000,
            originalPrice: 1500,
            stock: 5
        },
        {
            size: "Large",
            sku: "SUN002",
            price: 1200,
            originalPrice: 1600,
            stock: 3
        }
    ]
};

const createResponse = (data, ok = true) => ({
    ok,
    json: vi.fn().mockResolvedValue(data)
});

const renderPage = () => render(<AdminProducts />);

describe("AdminProducts", () => {
    beforeEach(() => {
        window.history.replaceState({}, "", "/");

        mockNavigate.mockClear();

        vi.stubGlobal(
            "fetch",
            vi.fn((url) => {
                if (url.includes("/category")) {
                    return Promise.resolve(
                        createResponse({
                            categories: [mockCategory],
                            totalPages: 1
                        })
                    );
                }

                if (url.includes("/products/admin?")) {
                    return Promise.resolve(
                        createResponse({
                            products: [mockProduct],
                            pagination: {
                                totalProducts: 1,
                                totalPages: 2
                            }
                        })
                    );
                }

                return Promise.resolve(createResponse({}));
            })
        );

        vi.spyOn(window, "confirm").mockReturnValue(true);

        vi.stubGlobal(
            "URL",
            Object.assign(URL, {
                createObjectURL: vi.fn(() => "blob:test-image"),
                revokeObjectURL: vi.fn()
            })
        );
    });

    afterEach(() => {
        cleanup();
        vi.restoreAllMocks();
        vi.unstubAllGlobals();
    });

    it("should render the Admin Products page", async () => {
        renderPage();

        expect(screen.getByText("Products")).toBeTruthy();
        expect(screen.getByText("Admin Navbar")).toBeTruthy();
        expect(screen.getByText("Admin Header")).toBeTruthy();

        expect(
            await screen.findByText("Classic Sunglasses")
        ).toBeTruthy();
    });

    it("should fetch and display products", async () => {
        renderPage();

        expect(
            await screen.findByText("Classic Sunglasses")
        ).toBeTruthy();

        expect(fetch).toHaveBeenCalledWith(
            expect.stringContaining("/api/products/admin?"),
            expect.objectContaining({
                method: "GET",
                credentials: "include"
            })
        );
    });

    it("should display the total product count", async () => {
        renderPage();

        await waitFor(() => {
            expect(screen.getByText("1")).toBeTruthy();
        });
    });

    it("should display product category and stock", async () => {
        renderPage();

        const productRow = await screen.findByRole("row", {
            name: /Classic Sunglasses/
        });

        expect(productRow.textContent).toContain("Sunglass");
        expect(productRow.textContent).toContain("8 Available");
    });

    it("should display the empty state when no products are found", async () => {
        fetch.mockImplementation((url) => {
            if (url.includes("/category")) {
                return Promise.resolve(
                    createResponse({
                        categories: [mockCategory],
                        totalPages: 1
                    })
                );
            }

            return Promise.resolve(
                createResponse({
                    products: [],
                    pagination: {
                        totalProducts: 0,
                        totalPages: 1
                    }
                })
            );
        });

        renderPage();

        expect(
            await screen.findByText("No products found")
        ).toBeTruthy();
    });

    it("should display an error when product fetching fails", async () => {
        fetch.mockImplementation((url) => {
            if (url.includes("/category")) {
                return Promise.resolve(
                    createResponse({
                        categories: [],
                        totalPages: 1
                    })
                );
            }

            return Promise.resolve(
                createResponse(
                    { message: "Failed to fetch products" },
                    false
                )
            );
        });

        renderPage();

        expect(
            await screen.findByText("Failed to fetch products")
        ).toBeTruthy();
    });

    it("should fetch categories and display them in the filter", async () => {
        renderPage();

        expect(
            await screen.findByRole("option", { name: "Sunglass" })
        ).toBeTruthy();
    });

    it("should update the URL when category filter changes", async () => {
        renderPage();

        await screen.findByText("Classic Sunglasses");

        fireEvent.change(
            screen.getByDisplayValue("All Categories"),
            {
                target: { value: "category1" }
            }
        );

        await waitFor(() => {
            expect(window.location.search).toContain(
                "categoryId=category1"
            );
        });
    });

    it("should update the URL when sort option changes", async () => {
        renderPage();

        await screen.findByText("Classic Sunglasses");

        fireEvent.change(
            screen.getByDisplayValue("Latest First"),
            {
                target: { value: "priceLow" }
            }
        );

        await waitFor(() => {
            expect(window.location.search).toContain("sort=priceLow");
        });
    });

    it("should remove filters when Clear is clicked", async () => {
        window.history.replaceState(
            {},
            "",
            "/?search=sunglass&categoryId=category1&page=2"
        );

        renderPage();

        await screen.findByText("Classic Sunglasses");

        fireEvent.click(screen.getByRole("button", { name: "Clear" }));

        await waitFor(() => {
            expect(window.location.search).toBe("");
        });
    });

    it("should navigate to the next page", async () => {
        renderPage();

        await screen.findByText("Classic Sunglasses");

        fireEvent.click(screen.getByRole("button", { name: "Next" }));

        await waitFor(() => {
            expect(window.location.search).toContain("page=2");
        });
    });

    it("should navigate to the previous page", async () => {
        window.history.replaceState({}, "", "/?page=2");

        renderPage();

        await screen.findByText("Classic Sunglasses");

        fireEvent.click(
            screen.getByRole("button", { name: "Previous" })
        );

        await waitFor(() => {
            expect(window.location.search).toBe("");
        });
    });

    it("should navigate to the product edit page", async () => {
        renderPage();

        await screen.findByText("Classic Sunglasses");

        fireEvent.click(screen.getByRole("button", { name: "Edit" }));

        expect(mockNavigate).toHaveBeenCalledWith(
            "/admin/product/product1"
        );
    });

    it("should open the add product form", async () => {
        renderPage();

        fireEvent.click(
            screen.getByRole("button", { name: /Add New Product/ })
        );

        expect(
            screen.getByRole("heading", { name: "Add New Product" })
        ).toBeTruthy();

        expect(screen.getByText("Product Variants")).toBeTruthy();
    });

    it("should display required validation errors when submitting an empty form", async () => {
        renderPage();

        fireEvent.click(
            screen.getByRole("button", { name: /Add New Product/ })
        );

        fireEvent.click(
            screen.getByRole("button", { name: "Add Product" })
        );

        expect(
            await screen.findByText("Product name is required.")
        ).toBeTruthy();

        expect(
            screen.getByText("Product description is required.")
        ).toBeTruthy();

        expect(
            screen.getByText("Please select a category.")
        ).toBeTruthy();

        expect(
            screen.getByText("Please select product images.")
        ).toBeTruthy();

        expect(fetch).not.toHaveBeenCalledWith(
            "http://localhost:5000/api/products",
            expect.objectContaining({ method: "POST" })
        );
    });

    it("should add another product variant", async () => {
        renderPage();

        fireEvent.click(
            screen.getByRole("button", { name: /Add New Product/ })
        );

        fireEvent.click(
            screen.getByRole("button", { name: "+ Add Another Variant" })
        );

        expect(screen.getByText("Variant 1")).toBeTruthy();
        expect(screen.getByText("Variant 2")).toBeTruthy();
    });

    it("should not remove the last remaining variant", async () => {
        renderPage();

        fireEvent.click(
            screen.getByRole("button", { name: /Add New Product/ })
        );

        fireEvent.click(
            screen.getByRole("button", { name: "Remove Variant" })
        );

        expect(
            await screen.findByText("At least one variant is required")
        ).toBeTruthy();

        expect(screen.getByText("Variant 1")).toBeTruthy();
    });

    it("should remove a variant when more than one variant exists", async () => {
        renderPage();

        fireEvent.click(
            screen.getByRole("button", { name: /Add New Product/ })
        );

        fireEvent.click(
            screen.getByRole("button", { name: "+ Add Another Variant" })
        );

        const removeButtons = screen.getAllByRole("button", {
            name: "Remove Variant"
        });

        fireEvent.click(removeButtons[1]);

        expect(screen.getByText("Variant 1")).toBeTruthy();
        expect(screen.queryByText("Variant 2")).toBeNull();
    });

    it("should close the add product form when Cancel is clicked", async () => {
        renderPage();

        fireEvent.click(
            screen.getByRole("button", { name: /Add New Product/ })
        );

        fireEvent.click(screen.getByRole("button", { name: "Cancel" }));

        expect(
            screen.queryByRole("heading", { name: "Add New Product" })
        ).toBeNull();
    });

    it("should ask for confirmation before deleting a product", async () => {
        renderPage();

        await screen.findByText("Classic Sunglasses");

        fireEvent.click(screen.getByRole("button", { name: "Delete" }));

        expect(window.confirm).toHaveBeenCalledWith(
            "Are you sure you want to delete this product?"
        );

        expect(fetch).toHaveBeenCalledWith(
            "http://localhost:5000/api/products/product1",
            expect.objectContaining({
                method: "DELETE",
                credentials: "include"
            })
        );
    });

    it("should not delete a product when confirmation is cancelled", async () => {
        window.confirm.mockReturnValue(false);

        renderPage();

        await screen.findByText("Classic Sunglasses");

        fireEvent.click(screen.getByRole("button", { name: "Delete" }));

        expect(fetch).not.toHaveBeenCalledWith(
            "http://localhost:5000/api/products/product1",
            expect.anything()
        );
    });

    it("should display an error when product deletion fails", async () => {
        fetch.mockImplementation((url) => {
            if (url.includes("/category")) {
                return Promise.resolve(
                    createResponse({
                        categories: [mockCategory],
                        totalPages: 1
                    })
                );
            }

            if (url.includes("/products/admin?")) {
                return Promise.resolve(
                    createResponse({
                        products: [mockProduct],
                        pagination: {
                            totalProducts: 1,
                            totalPages: 1
                        }
                    })
                );
            }

            return Promise.resolve(
                createResponse(
                    { message: "Failed to delete product" },
                    false
                )
            );
        });

        renderPage();

        await screen.findByText("Classic Sunglasses");

        fireEvent.click(screen.getByRole("button", { name: "Delete" }));

        expect(
            await screen.findByText("Failed to delete product")
        ).toBeTruthy();
    });
});
