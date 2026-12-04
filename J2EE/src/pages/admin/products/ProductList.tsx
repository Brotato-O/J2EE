import {
    useEffect,
    useMemo,
    useState,
    type ChangeEvent,
} from "react";
import { useNavigate } from "react-router-dom";

interface ProductVariant {
    id: number;
    colorId: number;
    colorName: string;
    sizeId: number;
    sizeName: string;
    price: number | null;
    stockQuantity: number;
    sku: string | null;
}

interface Product {
    id: number;
    name: string;
    image: string;
    price: number;
    description: string;
    brandId: number;
    brandName: string;
    categoryId: number;
    categoryName: string;
    supplierId: number;
    supplierName: string;
    stock: number;
    status: number;
    viewer: number;
    variants: ProductVariant[];
}

interface ProductApiResponse {
    code: number;
    message: string;
    data: {
        content: Product[];
        page_no: number;
        page_size: number;
        total_elements: number;
        total_pages: number;
        is_last: boolean;
    };
}

const getTotalStock = (product: Product): number => {
    if (product.variants && product.variants.length > 0) {
        return product.variants.reduce(
            (sum, v) => sum + (Number(v.stockQuantity) || 0),
            0
        );
    }
    return product.stock ?? 0;
};

export default function ProductList() {
    const navigate = useNavigate();

    const [allProducts, setAllProducts] = useState<Product[]>([]);
    const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
    const [searchTerm, setSearchTerm] = useState("");

    // Trang hiện tại (0-based)
    const [currentPage, setCurrentPage] = useState(0);

    // Số sản phẩm / trang
    const [pageSize, setPageSize] = useState(10);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    // =========================
    // LẤY TOÀN BỘ DANH SÁCH SẢN PHẨM (HỖ TRỢ TÌM KIẾM XUYÊN TRANG)
    // =========================

    const fetchProducts = async () => {
        try {
            setLoading(true);
            setError("");

            const token = localStorage.getItem("adminToken");
            const tokenType =
                localStorage.getItem("adminTokenType") || "Bearer";

            const headers: HeadersInit = {
                "Content-Type": "application/json",
            };

            if (token) {
                headers.Authorization = `${tokenType} ${token}`;
            }

            const response = await fetch(
                `https://j2ee-backend-2.onrender.com/api/v1/products?page=0&size=1000&sort=id,desc`,
                {
                    headers,
                }
            );

            if (!response.ok) {
                const errorText = await response.text();
                throw new Error(`HTTP ${response.status}: ${errorText}`);
            }

            const result: ProductApiResponse =
                await response.json();

            if (result.code !== 200) {
                throw new Error(
                    result.message ||
                    "Lấy danh sách sản phẩm thất bại"
                );
            }

            setAllProducts(result.data.content || []);
        } catch (err) {
            console.error(
                "Lỗi lấy sản phẩm:",
                err
            );

            setError(
                err instanceof Error
                    ? err.message
                    : "Có lỗi xảy ra khi lấy sản phẩm"
            );
        } finally {
            setLoading(false);
        }
    };

    // =========================
    // LỌC THEO TÊN HOẶC ID & PHÂN TRANG TRÊN KẾT QUẢ LỌC
    // =========================

    const filteredProducts = useMemo(() => {
        const keyword = searchTerm.trim().toLowerCase();
        if (!keyword) return allProducts;

        return allProducts.filter(
            (p) =>
                p.name.toLowerCase().includes(keyword) ||
                String(p.id).includes(keyword)
        );
    }, [allProducts, searchTerm]);

    const totalElements = filteredProducts.length;
    const totalPages = Math.ceil(totalElements / pageSize);
    const safePage =
        totalPages > 0 ? Math.min(currentPage, totalPages - 1) : 0;

    const products = useMemo(() => {
        const start = safePage * pageSize;
        return filteredProducts.slice(start, start + pageSize);
    }, [filteredProducts, safePage, pageSize]);

    useEffect(() => {
        if (currentPage !== safePage) {
            setCurrentPage(safePage);
        }
    }, [currentPage, safePage]);

    // =========================
    // LOAD TRANG ĐẦU
    // =========================

    useEffect(() => {
        fetchProducts();
    }, []);

    // =========================
    // CHUYỂN TRANG
    // =========================

    const handlePageChange = (page: number) => {
        if (
            page < 0 ||
            page >= totalPages ||
            page === currentPage
        ) {
            return;
        }

        setCurrentPage(page);
    };

    // =========================
    // ĐỔI SỐ SẢN PHẨM / TRANG
    // =========================

    const handlePageSizeChange = (
        e: ChangeEvent<HTMLSelectElement>
    ) => {
        const newSize = Number(e.target.value);

        setPageSize(newSize);

        // Đổi số lượng -> về trang đầu
        setCurrentPage(0);
    };

    // =========================
    // XÓA SẢN PHẨM
    // =========================

    const handleDelete = async (id: number) => {
        const product = allProducts.find(
            (p) => p.id === id
        );

        if (!product) return;

        const confirmed = window.confirm(
            `Bạn có chắc muốn xóa sản phẩm "${product.name}"?`
        );

        if (!confirmed) return;

        try {
            const token =
                localStorage.getItem("adminToken");

            const tokenType =
                localStorage.getItem(
                    "adminTokenType"
                ) || "Bearer";

            const headers: HeadersInit = {};

            if (token) {
                headers.Authorization = `${tokenType} ${token}`;
            }

            const response = await fetch(
                `https://j2ee-backend-2.onrender.com/api/v1/products/${id}`,
                {
                    method: "DELETE",
                    headers,
                }
            );

            if (!response.ok) {
                throw new Error(
                    `Xóa sản phẩm thất bại. HTTP ${response.status}`
                );
            }

            alert("Xóa sản phẩm thành công!");
            await fetchProducts();
        } catch (err) {
            console.error(
                "Lỗi xóa sản phẩm:",
                err
            );

            alert(
                err instanceof Error
                    ? err.message
                    : "Có lỗi xảy ra khi xóa sản phẩm"
            );
        }
    };

    // =========================
    // TẠO CÁC NÚT PHÂN TRANG
    // =========================

    const getPaginationPages = () => {
        const pages: (number | string)[] = [];

        // Ít trang -> hiển thị toàn bộ
        if (totalPages <= 7) {
            for (let i = 0; i < totalPages; i++) {
                pages.push(i);
            }

            return pages;
        }

        // Trang đầu
        pages.push(0);

        // Đang ở gần đầu
        if (currentPage <= 3) {
            pages.push(1);
            pages.push(2);
            pages.push(3);
            pages.push(4);
            pages.push("...");
            pages.push(totalPages - 1);

            return pages;
        }

        // Đang ở gần cuối
        if (currentPage >= totalPages - 4) {
            pages.push("...");

            pages.push(totalPages - 5);
            pages.push(totalPages - 4);
            pages.push(totalPages - 3);
            pages.push(totalPages - 2);
            pages.push(totalPages - 1);

            return pages;
        }

        // Đang ở giữa
        pages.push("...");

        pages.push(currentPage - 1);
        pages.push(currentPage);
        pages.push(currentPage + 1);

        pages.push("...");
        pages.push(totalPages - 1);

        return pages;
    };

    // =========================
    // PAGINATION
    // =========================

    const renderPagination = () => {
        if (totalPages <= 1) {
            return null;
        }

        const pages = getPaginationPages();

        return (
            <div
                style={{
                    display: "flex",
                    justifyContent: "center",
                    alignItems: "center",
                    gap: "6px",
                    marginTop: "20px",
                    marginBottom: "20px",
                }}
            >
                {/* TRANG TRƯỚC */}
                <button
                    disabled={currentPage === 0}
                    onClick={() =>
                        handlePageChange(
                            currentPage - 1
                        )
                    }
                    style={{
                        minWidth: "40px",
                        height: "38px",
                        border: "1px solid #ddd",
                        borderRadius: "6px",
                        background:
                            currentPage === 0
                                ? "#f5f5f5"
                                : "#fff",
                        color:
                            currentPage === 0
                                ? "#aaa"
                                : "#333",
                        cursor:
                            currentPage === 0
                                ? "not-allowed"
                                : "pointer",
                        fontSize: "18px",
                    }}
                >
                    ‹
                </button>

                {/* CÁC TRANG */}
                {pages.map((page, index) => {
                    // Dấu ...
                    if (page === "...") {
                        return (
                            <span
                                key={`dots-${index}`}
                                style={{
                                    minWidth: "30px",
                                    textAlign: "center",
                                    color: "#666",
                                }}
                            >
                                ...
                            </span>
                        );
                    }

                    return (
                        <button
                            key={page}
                            onClick={() =>
                                handlePageChange(
                                    page as number
                                )
                            }
                            style={{
                                minWidth: "40px",
                                height: "38px",
                                padding: "0 10px",
                                border: "1px solid #ddd",
                                borderRadius: "6px",
                                cursor:
                                    currentPage === page
                                        ? "default"
                                        : "pointer",
                                background:
                                    currentPage === page
                                        ? "#007bff"
                                        : "#fff",
                                color:
                                    currentPage === page
                                        ? "#fff"
                                        : "#333",
                                fontWeight:
                                    currentPage === page
                                        ? "bold"
                                        : "normal",
                            }}
                        >
                            {(page as number) + 1}
                        </button>
                    );
                })}

                {/* TRANG SAU */}
                <button
                    disabled={
                        currentPage ===
                        totalPages - 1
                    }
                    onClick={() =>
                        handlePageChange(
                            currentPage + 1
                        )
                    }
                    style={{
                        minWidth: "40px",
                        height: "38px",
                        border: "1px solid #ddd",
                        borderRadius: "6px",
                        background:
                            currentPage ===
                                totalPages - 1
                                ? "#f5f5f5"
                                : "#fff",
                        color:
                            currentPage ===
                                totalPages - 1
                                ? "#aaa"
                                : "#333",
                        cursor:
                            currentPage ===
                                totalPages - 1
                                ? "not-allowed"
                                : "pointer",
                        fontSize: "18px",
                    }}
                >
                    ›
                </button>
            </div>
        );
    };

    // =========================
    // LOADING
    // =========================

    if (loading) {
        return (
            <div>
                <div className="page-header">
                    <h1>Quản lý sản phẩm</h1>
                </div>

                <div className="admin-table-wrapper">
                    <p
                        style={{
                            padding: "30px",
                            textAlign: "center",
                        }}
                    >
                        Đang tải danh sách sản phẩm...
                    </p>
                </div>
            </div>
        );
    }

    // =========================
    // ERROR
    // =========================

    if (error) {
        return (
            <div>
                <div className="page-header">
                    <h1>Quản lý sản phẩm</h1>
                </div>

                <div className="admin-table-wrapper">
                    <div
                        style={{
                            padding: "30px",
                            textAlign: "center",
                            color: "red",
                        }}
                    >
                        <p>{error}</p>

                        <button
                            className="btn-add"
                            onClick={() => fetchProducts()}
                        >
                            Thử lại
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    // =========================
    // GIAO DIỆN
    // =========================

    return (
        <div>
            {/* HEADER */}
            <div className="page-header">
                <h1>Quản lý sản phẩm</h1>

                <button
                    className="btn-add"
                    onClick={() =>
                        navigate(
                            "/admin/products/add"
                        )
                    }
                >
                    + Thêm sản phẩm
                </button>
            </div>

            {/* THANH TÌM KIẾM & THÔNG TIN PHÂN TRANG */}
            <div
                style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    flexWrap: "wrap",
                    gap: "12px",
                    marginBottom: "15px",
                }}
            >
                <div
                    style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "14px",
                        flexWrap: "wrap",
                        flex: 1,
                    }}
                >
                    <div
                        style={{
                            position: "relative",
                            flex: "1",
                            minWidth: "240px",
                            maxWidth: "380px",
                        }}
                    >
                        <input
                            type="text"
                            placeholder="🔍 Tìm sản phẩm theo tên hoặc ID..."
                            value={searchTerm}
                            onChange={(e) => {
                                setSearchTerm(e.target.value);
                                setCurrentPage(0);
                            }}
                            style={{
                                width: "100%",
                                padding: "8px 34px 8px 12px",
                                borderRadius: "6px",
                                border: "1px solid #d1d5db",
                                fontSize: "14px",
                                boxSizing: "border-box",
                            }}
                        />
                        {searchTerm && (
                            <button
                                type="button"
                                onClick={() => {
                                    setSearchTerm("");
                                    setCurrentPage(0);
                                }}
                                title="Xóa từ khóa"
                                style={{
                                    position: "absolute",
                                    right: "8px",
                                    top: "50%",
                                    transform: "translateY(-50%)",
                                    border: "none",
                                    background: "transparent",
                                    color: "#6b7280",
                                    cursor: "pointer",
                                    fontSize: "16px",
                                    lineHeight: 1,
                                }}
                            >
                                ×
                            </button>
                        )}
                    </div>

                    <div style={{ fontSize: "14px", color: "#374151" }}>
                        {searchTerm.trim() ? (
                            <>
                                Tìm thấy <strong>{totalElements}</strong> /{" "}
                                {allProducts.length} sản phẩm
                            </>
                        ) : (
                            <>
                                Tổng số sản phẩm:{" "}
                                <strong>{totalElements}</strong>
                            </>
                        )}
                    </div>
                </div>

                <div
                    style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "8px",
                    }}
                >
                    <span>Hiển thị:</span>

                    <select
                        value={pageSize}
                        onChange={
                            handlePageSizeChange
                        }
                        style={{
                            padding: "6px 10px",
                            borderRadius: "5px",
                            border: "1px solid #ddd",
                        }}
                    >
                        <option value={5}>
                            5
                        </option>

                        <option value={10}>
                            10
                        </option>

                        <option value={20}>
                            20
                        </option>

                        <option value={50}>
                            50
                        </option>
                    </select>

                    <span>
                        sản phẩm / trang
                    </span>
                </div>
            </div>

            {/* TABLE */}
            <div className="admin-table-wrapper">
                <table className="admin-table">
                    <thead>
                        <tr>
                            <th>ID</th>
                            <th>Hình ảnh</th>
                            <th>Tên sản phẩm</th>
                            <th>Thương hiệu</th>
                            <th>Danh mục</th>
                            <th>Giá</th>
                            <th>Tồn kho</th>
                            <th>Trạng thái</th>
                            <th>Thao tác</th>
                        </tr>
                    </thead>

                    <tbody>
                        {products.length === 0 ? (
                            <tr>
                                <td
                                    colSpan={9}
                                    style={{
                                        textAlign:
                                            "center",
                                        padding: "30px",
                                    }}
                                >
                                    {searchTerm.trim()
                                        ? `Không tìm thấy sản phẩm khớp với "${searchTerm.trim()}"`
                                        : "Chưa có sản phẩm"}
                                </td>
                            </tr>
                        ) : (
                            products.map(
                                (product) => (
                                    <tr
                                        key={
                                            product.id
                                        }
                                    >
                                        <td>
                                            {
                                                product.id
                                            }
                                        </td>

                                        {/* Hình ảnh */}
                                        <td>
                                            {product.image ? (
                                                <img
                                                    src={
                                                        product.image.startsWith(
                                                            "http"
                                                        )
                                                            ? product.image
                                                            : `https://j2ee-backend-2.onrender.com/${product.image}`
                                                    }
                                                    alt={
                                                        product.name
                                                    }
                                                    style={{
                                                        width: "70px",
                                                        height: "70px",
                                                        objectFit:
                                                            "cover",
                                                        borderRadius:
                                                            "8px",
                                                    }}
                                                    onError={(
                                                        e
                                                    ) => {
                                                        e.currentTarget.style.display =
                                                            "none";
                                                    }}
                                                />
                                            ) : (
                                                <span>
                                                    Không
                                                    có
                                                    ảnh
                                                </span>
                                            )}
                                        </td>

                                        {/* Tên */}
                                        <td>
                                            <strong>
                                                {
                                                    product.name
                                                }
                                            </strong>
                                        </td>

                                        {/* Brand */}
                                        <td>
                                            {
                                                product.brandName
                                            }
                                        </td>

                                        {/* Category */}
                                        <td>
                                            {
                                                product.categoryName
                                            }
                                        </td>

                                        {/* Price */}
                                        <td>
                                            {product.price.toLocaleString(
                                                "vi-VN"
                                            )}{" "}
                                            đ
                                        </td>

                                        {/* Stock */}
                                        <td>
                                            {getTotalStock(product)}
                                        </td>

                                        {/* Status */}
                                        <td>
                                            {product.status ===
                                                0 ? (
                                                <span
                                                    style={{
                                                        color: "green",
                                                    }}
                                                >
                                                    Đang
                                                    bán
                                                </span>
                                            ) : (
                                                <span
                                                    style={{
                                                        color: "red",
                                                    }}
                                                >
                                                    Ngừng
                                                    bán
                                                </span>
                                            )}
                                        </td>

                                        {/* Actions */}
                                        <td>
                                            <button
                                                className="btn-view"
                                                onClick={() =>
                                                    setSelectedProduct(product)
                                                }
                                                title="Xem chi tiết sản phẩm và biến thể"
                                                style={{ marginRight: "6px" }}
                                            >
                                                Xem
                                            </button>

                                            <button
                                                className="btn-edit"
                                                onClick={() =>
                                                    navigate(
                                                        `/admin/products/${product.id}/edit`
                                                    )
                                                }
                                            >
                                                Sửa
                                            </button>

                                            <button
                                                className="btn-delete"
                                                onClick={() =>
                                                    handleDelete(
                                                        product.id
                                                    )
                                                }
                                            >
                                                Xóa
                                            </button>
                                        </td>
                                    </tr>
                                )
                            )
                        )}
                    </tbody>
                </table>
            </div>

            {/* PAGINATION */}
            {renderPagination()}

            {/* PRODUCT DETAIL MODAL */}
            {selectedProduct && (
                <div
                    className="admin-modal-overlay"
                    onClick={() => setSelectedProduct(null)}
                >
                    <div
                        className="admin-modal"
                        style={{ maxWidth: "750px", width: "95%" }}
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="admin-modal-header">
                            <h2>Chi tiết sản phẩm #{selectedProduct.id}</h2>
                            <button onClick={() => setSelectedProduct(null)}>×</button>
                        </div>

                        {/* Thông tin cơ bản */}
                        <div
                            style={{
                                display: "flex",
                                gap: "20px",
                                marginBottom: "20px",
                                alignItems: "flex-start",
                            }}
                        >
                            <img
                                src={
                                    selectedProduct.image
                                        ? selectedProduct.image.startsWith("http")
                                            ? selectedProduct.image
                                            : `https://j2ee-backend-2.onrender.com/uploads/${selectedProduct.image}`
                                        : "https://placehold.co/120x120?text=No+Image"
                                }
                                alt={selectedProduct.name}
                                style={{
                                    width: "120px",
                                    height: "120px",
                                    objectFit: "cover",
                                    borderRadius: "8px",
                                    border: "1px solid #e5e7eb",
                                    flexShrink: 0,
                                }}
                            />
                            <div style={{ flex: 1, lineHeight: "1.8" }}>
                                <h3
                                    style={{
                                        margin: "0 0 8px 0",
                                        fontSize: "18px",
                                        fontWeight: 600,
                                        color: "#111827",
                                    }}
                                >
                                    {selectedProduct.name}
                                </h3>
                                <div
                                    style={{
                                        display: "grid",
                                        gridTemplateColumns: "1fr 1fr",
                                        gap: "6px 16px",
                                        fontSize: "14px",
                                    }}
                                >
                                    <div>
                                        <strong>Danh mục:</strong> {selectedProduct.categoryName || "Chưa có"}
                                    </div>
                                    <div>
                                        <strong>Thương hiệu:</strong> {selectedProduct.brandName || "Chưa có"}
                                    </div>
                                    <div>
                                        <strong>Nhà cung cấp:</strong> {selectedProduct.supplierName || "Chưa có"}
                                    </div>
                                    <div>
                                        <strong>Giá niêm yết:</strong>{" "}
                                        <span style={{ color: "#ef4444", fontWeight: 600 }}>
                                            {selectedProduct.price.toLocaleString("vi-VN")} đ
                                        </span>
                                    </div>
                                    <div>
                                        <strong>Tổng tồn kho:</strong> {getTotalStock(selectedProduct)}
                                    </div>
                                    <div>
                                        <strong>Trạng thái:</strong>{" "}
                                        {selectedProduct.status === 0 ? (
                                            <span style={{ color: "green", fontWeight: 500 }}>Đang bán</span>
                                        ) : (
                                            <span style={{ color: "red", fontWeight: 500 }}>Ngừng bán</span>
                                        )}
                                    </div>
                                    <div>
                                        <strong>Lượt xem:</strong> {selectedProduct.viewer || 0}
                                    </div>
                                </div>
                            </div>
                        </div>

                        {selectedProduct.description && (
                            <div
                                style={{
                                    background: "#f9fafb",
                                    padding: "12px 16px",
                                    borderRadius: "8px",
                                    marginBottom: "20px",
                                    fontSize: "14px",
                                    color: "#4b5563",
                                }}
                            >
                                <strong style={{ color: "#1f2937" }}>Mô tả sản phẩm:</strong>
                                <p style={{ margin: "4px 0 0 0", whiteSpace: "pre-line" }}>
                                    {selectedProduct.description}
                                </p>
                            </div>
                        )}

                        {/* Danh sách biến thể (SKU) */}
                        <div style={{ marginTop: "10px" }}>
                            <h4
                                style={{
                                    fontSize: "15px",
                                    fontWeight: 600,
                                    marginBottom: "10px",
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "space-between",
                                }}
                            >
                                <span>Danh sách biến thể (SKU)</span>
                                <span
                                    style={{
                                        fontSize: "13px",
                                        fontWeight: 400,
                                        color: "#6b7280",
                                    }}
                                >
                                    Tổng số: {selectedProduct.variants?.length || 0} biến thể
                                </span>
                            </h4>

                            {selectedProduct.variants && selectedProduct.variants.length > 0 ? (
                                <div style={{ overflowX: "auto" }}>
                                    <table
                                        className="admin-table"
                                        style={{ width: "100%", fontSize: "13px", margin: 0 }}
                                    >
                                        <thead>
                                            <tr>
                                                <th>Mã SKU</th>
                                                <th>Màu sắc</th>
                                                <th>Kích thước</th>
                                                <th>Giá biến thể</th>
                                                <th>Tồn kho</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {selectedProduct.variants.map((v) => (
                                                <tr key={v.id}>
                                                    <td style={{ fontFamily: "monospace", fontWeight: 600 }}>
                                                        {v.sku || `SKU-${v.id}`}
                                                    </td>
                                                    <td>{v.colorName || "Mặc định"}</td>
                                                    <td>{v.sizeName || "Mặc định"}</td>
                                                    <td style={{ fontWeight: 500 }}>
                                                        {v.price != null
                                                            ? `${v.price.toLocaleString("vi-VN")} đ`
                                                            : `${selectedProduct.price.toLocaleString("vi-VN")} đ`}
                                                    </td>
                                                    <td>
                                                        <span
                                                            style={{
                                                                color: v.stockQuantity > 0 ? "#16a34a" : "#dc2626",
                                                                fontWeight: 600,
                                                            }}
                                                        >
                                                            {v.stockQuantity}
                                                        </span>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            ) : (
                                <div
                                    style={{
                                        padding: "16px",
                                        background: "#f9fafb",
                                        textAlign: "center",
                                        borderRadius: "6px",
                                        color: "#6b7280",
                                        fontSize: "14px",
                                    }}
                                >
                                    Sản phẩm này chưa được thiết lập biến thể màu sắc / kích thước.
                                </div>
                            )}
                        </div>

                        {/* Modal Footer */}
                        <div className="admin-modal-footer" style={{ marginTop: "24px" }}>
                            <button
                                type="button"
                                className="btn-edit"
                                onClick={() => {
                                    const id = selectedProduct.id;
                                    setSelectedProduct(null);
                                    navigate(`/admin/products/${id}/edit`);
                                }}
                            >
                                Chỉnh sửa sản phẩm
                            </button>
                            <button
                                type="button"
                                className="btn-view"
                                onClick={() => setSelectedProduct(null)}
                            >
                                Đóng
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}