import type { PaymentMethodType } from "../../../api/paymentApi";

interface PaymentMethodProps {
    paymentMethod: PaymentMethodType;
    onPaymentMethodChange: (method: PaymentMethodType) => void;
}

const PAYMENT_OPTIONS: Array<{
    value: PaymentMethodType;
    label: string;
    description: string;
}> = [
    {
        value: "COD",
        label: "Thanh toán khi nhận hàng (COD)",
        description: "Thanh toán tiền mặt trực tiếp cho đơn vị vận chuyển khi nhận hàng.",
    },
    {
        value: "VNPAY",
        label: "Thanh toán trực tuyến qua VNPay",
        description: "Thanh toán qua cổng VNPay (thẻ ATM nội địa, QR, thẻ quốc tế).",
    },
    {
        value: "MOMO",
        label: "Thanh toán qua ví điện tử MoMo",
        description: "Thanh toán nhanh bằng ví điện tử MoMo.",
    },
    {
        value: "VIETQR",
        label: "Chuyển khoản ngân hàng (VietQR)",
        description: "Chuyển khoản nhanh qua mã QR ngân hàng VietQR.",
    },
];

function PaymentMethod({
    paymentMethod,
    onPaymentMethodChange,
}: PaymentMethodProps) {
    return (
        <div className="checkout-card">
            <h2 className="card-title">Phương thức thanh toán</h2>

            <div className="payment-options">
                {PAYMENT_OPTIONS.map((option) => (
                    <label
                        key={option.value}
                        className={`payment-item ${
                            paymentMethod === option.value ? "active" : ""
                        }`}
                    >
                        <input
                            type="radio"
                            name="payment"
                            value={option.value}
                            checked={paymentMethod === option.value}
                            onChange={() => onPaymentMethodChange(option.value)}
                        />
                        <div className="payment-info">
                            <span className="payment-name">{option.label}</span>
                            <span className="payment-desc">{option.description}</span>
                        </div>
                    </label>
                ))}
            </div>
        </div>
    );
}

export default PaymentMethod;
