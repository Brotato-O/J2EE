import type {
    OnlinePaymentMethodType,
    PaymentMethodType,
    PaymentQrResponse,
} from "../api/paymentApi";
import type { OrderResponse } from "../api/orderApi";

export interface MockBankOption {
    code: string;
    shortName: string;
    name: string;
}

export type CardTypeOption = "ATM" | "INTERNATIONAL";
export type MomoSourceOption = "MOMO_WALLET" | "MOMO_LINKED_BANK";

export interface PendingPaymentCheckoutState {
    provider: OnlinePaymentMethodType;
    amount: number;
    shippingInfo: {
        address: string;
        recipientProvince: string;
        recipientDistrict: string;
        recipientWard: string;
    };
}

export interface MockPaymentPreset {
    provider: OnlinePaymentMethodType;
    displayName: string;
    accountLabel: string;
    accountValue: string;
    internationalCardNumber?: string;
    accountHolder: string;
    defaultBankCode: string;
    defaultExpiry: string;
    defaultCvv: string;
    sampleOtp: string;
    banks?: MockBankOption[];
}

export interface PaymentResultState {
    success: boolean;
    paymentMethod: PaymentMethodType;
    amount: number;
    transactionReference?: string;
    providerTransactionNo?: string;
    bankOrWallet?: string;
    paidAt: string;
    message: string;
    dbUpdated: boolean;
    order?: OrderResponse;
    backendPayment?: PaymentQrResponse | null;
}

export const MOCK_BANKS: MockBankOption[] = [
    { code: "NCB", shortName: "NCB", name: "Ngân hàng Quốc Dân (NCB - Sandbox)" },
    { code: "VCB", shortName: "Vietcombank", name: "Ngân hàng Ngoại Thương (VCB)" },
    { code: "TCB", shortName: "Techcombank", name: "Ngân hàng Kỹ Thương (TCB)" },
    { code: "MB", shortName: "MBBank", name: "Ngân hàng Quân Đội (MB)" },
    { code: "BIDV", shortName: "BIDV", name: "Ngân hàng Đầu Tư & Phát Triển (BIDV)" },
    { code: "ACB", shortName: "ACB", name: "Ngân hàng Á Châu (ACB)" },
];

export const MOCK_PAYMENT_PRESETS: Record<
    OnlinePaymentMethodType,
    MockPaymentPreset
> = {
    VNPAY: {
        provider: "VNPAY",
        displayName: "Cổng thanh toán VNPay",
        accountLabel: "Số thẻ ATM nội địa (Test)",
        accountValue: "9704198526191432198",
        internationalCardNumber: "4000 1234 5678 9010",
        accountHolder: "NGUYEN VAN A",
        defaultBankCode: "NCB",
        defaultExpiry: "07/15",
        defaultCvv: "123",
        sampleOtp: "123456",
        banks: MOCK_BANKS,
    },
    MOMO: {
        provider: "MOMO",
        displayName: "Ví điện tử MoMo",
        accountLabel: "Số điện thoại ví MoMo (Test)",
        accountValue: "0909123456",
        accountHolder: "NGUYEN VAN A",
        defaultBankCode: "VCB",
        defaultExpiry: "12/28",
        defaultCvv: "123",
        sampleOtp: "123456",
        banks: MOCK_BANKS,
    },
    VIETQR: {
        provider: "VIETQR",
        displayName: "Chuyển khoản ngân hàng VietQR",
        accountLabel: "Số tài khoản người chuyển (Mock)",
        accountValue: "1028889999",
        accountHolder: "NGUYEN VAN A",
        defaultBankCode: "VCB",
        defaultExpiry: "",
        defaultCvv: "",
        sampleOtp: "123456",
        banks: MOCK_BANKS,
    },
};

export const generateMockTransactionRef = (
    provider: OnlinePaymentMethodType
): string => {
    const suffix = Math.random().toString(36).substring(2, 10).toUpperCase();
    return `${provider}-${Date.now().toString().slice(-6)}-${suffix}`;
};

export const generateMockProviderTransactionNo = (
    provider: OnlinePaymentMethodType
): string => {
    const digits = Math.floor(10000000 + Math.random() * 90000000);
    return `${provider}TXN${digits}`;
};
