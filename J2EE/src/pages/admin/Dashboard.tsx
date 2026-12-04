import { useEffect, useState } from "react";

const API_BASE = "https://j2ee-backend-2.onrender.com/api/v1";

interface DashboardStats {
    totalProducts: number;
    totalUsers: number;
    totalOrders: number;
}

const readTotalElements = (payload: unknown): number => {
    if (!payload || typeof payload !== "object") {
        return 0;
    }
    const obj = payload as Record<string, unknown>;
    const container =
        obj.data && typeof obj.data === "object"
            ? (obj.data as Record<string, unknown>)
            : obj;

    const total =
        container.total_elements ??
        container.totalElements ??
        (Array.isArray(container.content) ? container.content.length : 0);

    return Number(total) || 0;
};

export default function Dashboard() {
    const [stats, setStats] = useState<DashboardStats>({
        totalProducts: 0,
        totalUsers: 0,
        totalOrders: 0,
    });
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        const controller = new AbortController();

        const fetchStats = async () => {
            try {
                setLoading(true);
                setError("");

                const token = localStorage.getItem("adminToken");
                const tokenType =
                    localStorage.getItem("adminTokenType") || "Bearer";
                const headers: HeadersInit = {
                    "Content-Type": "application/json",
                    ...(token ? { Authorization: `${tokenType} ${token}` } : {}),
                };

                const [productsRes, usersRes, ordersRes] = await Promise.all([
                    fetch(`${API_BASE}/products?page=0&size=1`, {
                        headers,
                        signal: controller.signal,
                    }),
                    fetch(`${API_BASE}/users?page=0&size=1`, {
                        headers,
                        signal: controller.signal,
                    }),
                    fetch(`${API_BASE}/orders?page=0&size=1`, {
                        headers,
                        signal: controller.signal,
                    }),
                ]);

                const [productsJson, usersJson, ordersJson] = await Promise.all(
                    [
                        productsRes.ok ? productsRes.json() : null,
                        usersRes.ok ? usersRes.json() : null,
                        ordersRes.ok ? ordersRes.json() : null,
                    ]
                );

                if (!controller.signal.aborted) {
                    setStats({
                        totalProducts: readTotalElements(productsJson),
                        totalUsers: readTotalElements(usersJson),
                        totalOrders: readTotalElements(ordersJson),
                    });
                }
            } catch (err) {
                if (!controller.signal.aborted) {
                    console.error("Lỗi tải thống kê Dashboard:", err);
                    setError("Không thể tải số liệu thống kê từ máy chủ.");
                }
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            }
        };

        fetchStats();
        return () => controller.abort();
    }, []);

    return (
        <div>
            <h1>Dashboard</h1>

            <p>Chào mừng bạn đến trang quản trị.</p>

            {error && <p style={{ color: "#dc2626" }}>{error}</p>}

            <div className="dashboard-cards">
                <div>
                    <h3>Sản phẩm</h3>
                    <p>{loading ? "..." : stats.totalProducts}</p>
                </div>

                <div>
                    <h3>Người dùng</h3>
                    <p>{loading ? "..." : stats.totalUsers}</p>
                </div>

                <div>
                    <h3>Đơn hàng</h3>
                    <p>{loading ? "..." : stats.totalOrders}</p>
                </div>
            </div>
        </div>
    );
}
