import type { OrderRequest } from "./orderApi";

const API_URL = "https://j2ee-backend-2.onrender.com/api/v1/payments";

const getAuthHeaders = () => {
    const token = localStorage.getItem("token");

    return {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };
};

export type PaymentMethodType = "COD" | "VIETQR" | "VNPAY" | "MOMO";
export type OnlinePaymentMethodType = Exclude<PaymentMethodType, "COD">;
export type PaymentProviderType = "VIETQR" | "VNPAY" | "MOMO";
export type PaymentStatus =
    | "PENDING"
    | "SUCCESS"
    | "FAILED"
    | "EXPIRED"
    | "CANCELLED";

export interface PaymentQrResponse {
    paymentId: number;
    orderId: number;
    transactionReference: string;
    providerTransactionReference?: string | null;
    providerTransactionNo?: string | null;
    amount: number;
    status: PaymentStatus;
    expiresAt: string;
    qrData?: string | null;
    qrImageUrl?: string | null;
    paymentUrl?: string | null;
    provider: PaymentProviderType | string;
}

export interface VnpayIpnResponse {
    RspCode: string;
    Message: string;
}

const parseErrorMessage = async (
    response: Response,
    fallback: string
): Promise<string> => {
    const body = await response.json().catch(() => null);
    return body?.message || fallback;
};

// POST /api/v1/payments/orders/{orderId}/vietqr
export const createVietQrPaymentApi = async (
    orderId: number
): Promise<PaymentQrResponse> => {
    const response = await fetch(`${API_URL}/orders/${orderId}/vietqr`, {
        method: "POST",
        headers: getAuthHeaders(),
    });

    if (!response.ok) {
        throw new Error(
            await parseErrorMessage(response, "Không thể tạo thanh toán VietQR")
        );
    }

    return response.json();
};

// GET /api/v1/payments/orders/{orderId}/vietqr
export const getVietQrPaymentApi = async (
    orderId: number
): Promise<PaymentQrResponse> => {
    const response = await fetch(`${API_URL}/orders/${orderId}/vietqr`, {
        method: "GET",
        headers: getAuthHeaders(),
    });

    if (!response.ok) {
        throw new Error(
            await parseErrorMessage(response, "Không thể kiểm tra trạng thái VietQR")
        );
    }

    return response.json();
};

// POST /api/v1/payments/orders/{orderId}/vnpay
export const createVnpayPaymentApi = async (
    orderId: number
): Promise<PaymentQrResponse> => {
    const response = await fetch(`${API_URL}/orders/${orderId}/vnpay`, {
        method: "POST",
        headers: getAuthHeaders(),
    });

    if (!response.ok) {
        throw new Error(
            await parseErrorMessage(response, "Không thể khởi tạo thanh toán VNPay")
        );
    }

    return response.json();
};

// POST /api/v1/payments/orders/{orderId}/momo
export const createMomoPaymentApi = async (
    orderId: number
): Promise<PaymentQrResponse> => {
    const response = await fetch(`${API_URL}/orders/${orderId}/momo`, {
        method: "POST",
        headers: getAuthHeaders(),
    });

    if (!response.ok) {
        throw new Error(
            await parseErrorMessage(response, "Không thể khởi tạo thanh toán MoMo")
        );
    }

    return response.json();
};

// POST /api/v1/payments/vnpay/initiate (chưa tạo Order trong DB, chưa xóa giỏ hàng)
export const initiateVnpayCheckoutApi = async (
    data: OrderRequest
): Promise<PaymentQrResponse> => {
    const response = await fetch(`${API_URL}/vnpay/initiate`, {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify(data),
    });

    if (!response.ok) {
        throw new Error(
            await parseErrorMessage(response, "Không thể khởi tạo thanh toán VNPay")
        );
    }

    return response.json();
};

// POST /api/v1/payments/checkout/confirm (tạo đơn + thanh toán + đối soát trong 1 transaction)
export const checkoutAndConfirmPaymentApi = async (
    data: OrderRequest
): Promise<PaymentQrResponse> => {
    const response = await fetch(`${API_URL}/checkout/confirm`, {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify(data),
    });

    if (!response.ok) {
        throw new Error(
            await parseErrorMessage(response, "Thanh toán thất bại. Vui lòng thử lại.")
        );
    }

    return response.json();
};

// POST /api/v1/payments/orders/{orderId}/confirm
export const confirmPaymentApi = async (
    orderId: number
): Promise<PaymentQrResponse> => {
    const response = await fetch(`${API_URL}/orders/${orderId}/confirm`, {
        method: "POST",
        headers: getAuthHeaders(),
    });

    if (!response.ok) {
        throw new Error(
            await parseErrorMessage(response, "Không thể xác nhận và đối soát thanh toán")
        );
    }

    return response.json();
};

// GET /api/v1/payments/webhooks/vnpay
export const verifyVnpayReturnApi = async (
    queryString: string
): Promise<VnpayIpnResponse> => {
    const cleanQuery = queryString.startsWith("?")
        ? queryString.slice(1)
        : queryString;

    const response = await fetch(`${API_URL}/webhooks/vnpay?${cleanQuery}`, {
        method: "GET",
    });

    if (!response.ok) {
        throw new Error(
            await parseErrorMessage(response, "Không thể xác thực giao dịch VNPay")
        );
    }

    return response.json();
};
