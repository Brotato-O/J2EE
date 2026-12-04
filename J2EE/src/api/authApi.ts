export interface AdminLoginRequest {
    email: string;
    password: string;
}

export interface RegisterUserRequest {
    name: string;
    email: string;
    password: string;
    phone?: string;
    address?: string;
}

export interface AuthTokenData {
    token: string;
    tokenType: string;
    userId: number;
    name: string;
    email: string;
    roleId: number;
    roleName: string;
}

export interface AdminLoginResponse {
    code: number;
    message: string;
    data: AuthTokenData;
}

export interface ApiMessageResponse {
    code: number;
    message: string;
    data?: null;
}

export interface ResetPasswordPayload {
    token?: string;
    email?: string;
    otp?: string;
    newPassword: string;
    confirmPassword: string;
}

const resolveApiBaseUrl = (): string => {
    const envUrl = (import.meta.env.VITE_API_URL as string | undefined)?.trim();
    if (envUrl) {
        return envUrl.replace(/\/+$/, "");
    }
    if (
        typeof window !== "undefined" &&
        (window.location.hostname === "localhost" ||
            window.location.hostname === "127.0.0.1")
    ) {
        return "http://localhost:8080";
    }
    return "https://j2ee-backend-2.onrender.com";
};

export const API_URL = resolveApiBaseUrl();
export const GOOGLE_OAUTH2_AUTH_URL = `${API_URL}/oauth2/authorization/google`;

export const loginAdmin = async (
    data: AdminLoginRequest
): Promise<AdminLoginResponse> => {
    const response = await fetch(`${API_URL}/api/v1/auth/login`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
    });

    const result = await response.json();

    if (!response.ok) {
        throw new Error(result.message || "Đăng nhập thất bại");
    }

    return result;
};

export const registerUserApi = async (
    data: RegisterUserRequest
): Promise<AdminLoginResponse> => {
    const response = await fetch(`${API_URL}/api/v1/auth/register`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
    });

    const result = await response.json().catch(() => ({}));

    if (!response.ok) {
        const fieldErrors =
            result?.data && typeof result.data === "object"
                ? Object.values(result.data).join(", ")
                : "";
        throw new Error(
            fieldErrors || result.message || "Đăng ký thất bại. Vui lòng thử lại."
        );
    }

    return result;
};

export const loginWithGoogleCredentialApi = async (
    credential: string
): Promise<AdminLoginResponse> => {
    const response = await fetch(`${API_URL}/api/v1/auth/google`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify({ credential }),
    });

    const result = await response.json();

    if (!response.ok) {
        throw new Error(result.message || "Đăng nhập Google thất bại");
    }

    return result;
};

export const forgotPasswordApi = async (
    email: string
): Promise<ApiMessageResponse> => {
    const response = await fetch(`${API_URL}/api/v1/auth/forgot-password`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify({ email }),
    });

    const result = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(result.message || "Không thể gửi email đặt lại mật khẩu");
    }

    return result;
};

export const resetPasswordApi = async (
    payload: ResetPasswordPayload
): Promise<ApiMessageResponse> => {
    const response = await fetch(`${API_URL}/api/v1/auth/reset-password`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
    });

    const result = await response.json().catch(() => ({}));

    if (!response.ok) {
        const fieldErrors =
            result?.data && typeof result.data === "object"
                ? Object.values(result.data).join(", ")
                : "";
        throw new Error(
            fieldErrors || result.message || "Đặt lại mật khẩu thất bại"
        );
    }

    return result;
};
