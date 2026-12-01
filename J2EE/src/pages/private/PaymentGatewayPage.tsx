import React, { useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { createOrderApi, getMyOrderDetailApi } from "../../api/orderApi";
import {
    confirmPaymentApi,
    createMomoPaymentApi,
    createVietQrPaymentApi,
    createVnpayPaymentApi,
    type PaymentQrResponse,
} from "../../api/paymentApi";
import { useCart } from "../../context/CartContext";
import {
    MOCK_BANKS,
    MOCK_PAYMENT_PRESETS,
    generateMockProviderTransactionNo,
    generateMockTransactionRef,
    type CardTypeOption,
    type MomoSourceOption,
    type PaymentResultState,
    type PendingPaymentCheckoutState,
} from "../../data/mockPaymentData";
import "./PaymentGatewayPage.css";

const formatCurrency = (amount: number) =>
    Number(amount ?? 0).toLocaleString("vi-VN") + " đ";

export const PaymentGatewayPage: React.FC = () => {
    const location = useLocation();
    const navigate = useNavigate();
    const { totalPrice, refreshCart } = useCart();

    const pendingState =
        (location.state as PendingPaymentCheckoutState | null) || null;

    const provider = pendingState?.provider ?? "VNPAY";
    const preset = MOCK_PAYMENT_PRESETS[provider];
    const amount = pendingState?.amount || totalPrice;

    const transactionReference = useMemo(
        () => generateMockTransactionRef(provider),
        [provider]
    );

    // State chọn loại thẻ / ngân hàng / điền thông tin thẻ
    const [cardType, setCardType] = useState<CardTypeOption>("ATM");
    const [momoSource, setMomoSource] =
        useState<MomoSourceOption>("MOMO_WALLET");
    const [selectedBank, setSelectedBank] = useState(preset.defaultBankCode);
    const [cardOrAccountNumber, setCardOrAccountNumber] = useState(
        preset.accountValue
    );
    const [accountHolder, setAccountHolder] = useState(preset.accountHolder);
    const [expiryDate, setExpiryDate] = useState(preset.defaultExpiry);
    const [cvv, setCvv] = useState(preset.defaultCvv);
    const [otp, setOtp] = useState(preset.sampleOtp);

    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState("");

    if (!pendingState) {
        return (
            <div className="gateway-page">
                <div className="gateway-empty-card">
                    <h2>Không tìm thấy thông tin phiên thanh toán</h2>
                    <p>
                        Vui lòng chọn phương thức thanh toán từ trang đặt hàng trước khi
                        tiếp tục.
                    </p>
                    <button
                        type="button"
                        className="gateway-btn-primary provider-vnpay"
                        onClick={() => navigate("/checkout")}
                    >
                        Quay lại trang thanh toán
                    </button>
                </div>
            </div>
        );
    }

    const handleCardTypeChange = (type: CardTypeOption) => {
        setCardType(type);
        if (type === "INTERNATIONAL") {
            setCardOrAccountNumber(
                preset.internationalCardNumber || "4000 1234 5678 9010"
            );
            setExpiryDate("12/28");
        } else {
            setCardOrAccountNumber(preset.accountValue);
            setExpiryDate(preset.defaultExpiry);
        }
    };

    const handleFillSampleData = () => {
        if (provider === "VNPAY" && cardType === "INTERNATIONAL") {
            setCardOrAccountNumber(
                preset.internationalCardNumber || "4000 1234 5678 9010"
            );
            setExpiryDate("12/28");
            setCvv("123");
        } else {
            setCardOrAccountNumber(preset.accountValue);
            setExpiryDate(preset.defaultExpiry);
            setCvv(preset.defaultCvv);
        }
        setAccountHolder(preset.accountHolder);
        setOtp(preset.sampleOtp);
        setError("");
    };

    const validateForm = (): boolean => {
        if (!cardOrAccountNumber.trim()) {
            setError("Vui lòng nhập số thẻ hoặc số tài khoản thanh toán.");
            return false;
        }
        if (!accountHolder.trim()) {
            setError("Vui lòng nhập tên chủ thẻ / chủ tài khoản.");
            return false;
        }
        if (provider === "VNPAY" && !expiryDate.trim()) {
            setError("Vui lòng nhập ngày phát hành / ngày hết hạn thẻ.");
            return false;
        }
        if (provider === "VNPAY" && cardType === "INTERNATIONAL" && !cvv.trim()) {
            setError("Vui lòng nhập mã bảo mật CVV/CVC.");
            return false;
        }
        if (provider !== "VIETQR" && !otp.trim()) {
            setError("Vui lòng nhập mã OTP xác thực (mẫu: 123456).");
            return false;
        }
        return true;
    };

    // Chỉ cập nhật database (Order, tồn kho, giỏ hàng, Payment) sau khi xác nhận thanh toán thành công
    const handleConfirmPayment = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!validateForm() || isSubmitting) return;

        try {
            setIsSubmitting(true);
            setError("");

            // 1. Lưu đơn hàng vào database (trừ tồn kho & xóa giỏ hàng)
            const order = await createOrderApi({
                address: pendingState.shippingInfo.address,
                recipientProvince: pendingState.shippingInfo.recipientProvince,
                recipientDistrict: pendingState.shippingInfo.recipientDistrict,
                recipientWard: pendingState.shippingInfo.recipientWard,
                paymentMethod: provider,
            });

            // 2. Khởi tạo giao dịch thanh toán ở Backend
            let backendPayment: PaymentQrResponse | null = null;
            if (provider === "VNPAY") {
                backendPayment = await createVnpayPaymentApi(order.orderId);
            } else if (provider === "VIETQR") {
                backendPayment = await createVietQrPaymentApi(order.orderId);
            } else if (provider === "MOMO") {
                backendPayment = await createMomoPaymentApi(order.orderId);
            }

            // Nếu VNPAY thật (Sandbox/Production) trả về URL chuyển hướng -> redirect thẳng sang cổng VNPay
            if (
                provider === "VNPAY" &&
                backendPayment?.paymentUrl &&
                /^https?:\/\//i.test(backendPayment.paymentUrl)
            ) {
                await refreshCart().catch(() => undefined);
                window.location.href = backendPayment.paymentUrl;
                return;
            }

            // 3. Đối soát xác nhận thanh toán thành công trên Backend (Payment = SUCCESS, Order = CONFIRMED, tự động tạo vận đơn GHN)
            backendPayment = await confirmPaymentApi(order.orderId);

            // Tải lại đơn hàng mới nhất sau khi đối soát & tạo vận đơn
            const updatedOrder = await getMyOrderDetailApi(order.orderId).catch(
                () => order
            );

            // 4. Đồng bộ lại giỏ hàng phía frontend sau khi DB đã cập nhật
            await refreshCart().catch(() => undefined);

            const selectedBankInfo = MOCK_BANKS.find(
                (bank) => bank.code === selectedBank
            );

            let bankOrWalletLabel = selectedBankInfo?.name || selectedBank;
            if (provider === "VNPAY" && cardType === "INTERNATIONAL") {
                bankOrWalletLabel = `Thẻ quốc tế (${selectedBankInfo?.shortName || selectedBank})`;
            } else if (provider === "MOMO") {
                bankOrWalletLabel =
                    momoSource === "MOMO_WALLET"
                        ? "Ví điện tử MoMo"
                        : `Ví MoMo - Liên kết ${selectedBankInfo?.shortName || selectedBank}`;
            } else if (provider === "VIETQR") {
                bankOrWalletLabel = `VietQR - ${selectedBankInfo?.shortName || selectedBank}`;
            }

            const resultState: PaymentResultState = {
                success: true,
                paymentMethod: provider,
                amount: updatedOrder.totalPrice,
                transactionReference:
                    backendPayment?.transactionReference || transactionReference,
                providerTransactionNo:
                    backendPayment?.providerTransactionNo ||
                    generateMockProviderTransactionNo(provider),
                bankOrWallet: bankOrWalletLabel,
                paidAt: new Date().toISOString(),
                message: `Thanh toán qua ${provider} thành công và đã đối soát! Đơn hàng #${updatedOrder.orderId} đã được xác nhận và chuyển xử lý giao hàng.`,
                dbUpdated: true,
                order: updatedOrder,
                backendPayment,
            };

            navigate("/payment/result", { state: resultState, replace: true });
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Không thể hoàn tất thanh toán. Vui lòng thử lại."
            );
        } finally {
            setIsSubmitting(false);
        }
    };

    // Hủy thanh toán -> KHÔNG cập nhật database hay giỏ hàng
    const handleCancelPayment = () => {
        const resultState: PaymentResultState = {
            success: false,
            paymentMethod: provider,
            amount,
            transactionReference,
            paidAt: new Date().toISOString(),
            message: `Bạn đã hủy giao dịch thanh toán qua ${provider}. Đơn hàng chưa được tạo và giỏ hàng của bạn vẫn được giữ nguyên.`,
            dbUpdated: false,
        };

        navigate("/payment/result", { state: resultState, replace: true });
    };

    const providerClass = `provider-${provider.toLowerCase()}`;
    const fullAddress = [
        pendingState.shippingInfo.address,
        pendingState.shippingInfo.recipientWard,
        pendingState.shippingInfo.recipientDistrict,
        pendingState.shippingInfo.recipientProvince,
    ]
        .filter(Boolean)
        .join(", ");

    return (
        <div className="gateway-page">
            <div className="gateway-container">
                <div className={`gateway-banner ${providerClass}`}>
                    <div>
                        <span className="gateway-badge">CỔNG THANH TOÁN TRỰC TUYẾN</span>
                        <h1>{preset.displayName}</h1>
                    </div>
                    <button
                        type="button"
                        className="gateway-back-btn"
                        onClick={() => navigate("/checkout")}
                        disabled={isSubmitting}
                    >
                        ← Đổi phương thức khác
                    </button>
                </div>

                <div className="gateway-grid">
                    {/* CỘT TRÁI: CHỌN THẺ, CHỌN NGÂN HÀNG, ĐIỀN THÔNG TIN THẺ */}
                    <form className="gateway-main-card" onSubmit={handleConfirmPayment}>
                        {provider === "VNPAY" && (
                            <section className="gateway-section">
                                <h2 className="gateway-step-title">
                                    1. Chọn loại thẻ thanh toán
                                </h2>
                                <div className="gateway-type-tabs">
                                    <button
                                        type="button"
                                        className={`gateway-type-tab ${
                                            cardType === "ATM" ? "active" : ""
                                        }`}
                                        onClick={() => handleCardTypeChange("ATM")}
                                    >
                                        <strong>Thẻ ATM nội địa</strong>
                                        <span>Tài khoản ngân hàng Việt Nam</span>
                                    </button>
                                    <button
                                        type="button"
                                        className={`gateway-type-tab ${
                                            cardType === "INTERNATIONAL" ? "active" : ""
                                        }`}
                                        onClick={() =>
                                            handleCardTypeChange("INTERNATIONAL")
                                        }
                                    >
                                        <strong>Thẻ quốc tế</strong>
                                        <span>Visa / MasterCard / JCB</span>
                                    </button>
                                </div>
                            </section>
                        )}

                        {provider === "MOMO" && (
                            <section className="gateway-section">
                                <h2 className="gateway-step-title">
                                    1. Chọn nguồn tiền MoMo
                                </h2>
                                <div className="gateway-type-tabs">
                                    <button
                                        type="button"
                                        className={`gateway-type-tab ${
                                            momoSource === "MOMO_WALLET" ? "active" : ""
                                        }`}
                                        onClick={() => setMomoSource("MOMO_WALLET")}
                                    >
                                        <strong>Số dư Ví MoMo</strong>
                                        <span>Thanh toán trực tiếp từ ví</span>
                                    </button>
                                    <button
                                        type="button"
                                        className={`gateway-type-tab ${
                                            momoSource === "MOMO_LINKED_BANK"
                                                ? "active"
                                                : ""
                                        }`}
                                        onClick={() =>
                                            setMomoSource("MOMO_LINKED_BANK")
                                        }
                                    >
                                        <strong>Ngân hàng liên kết</strong>
                                        <span>Chọn ngân hàng đã liên kết MoMo</span>
                                    </button>
                                </div>
                            </section>
                        )}

                        {(provider === "VNPAY" ||
                            provider === "VIETQR" ||
                            (provider === "MOMO" &&
                                momoSource === "MOMO_LINKED_BANK")) && (
                            <section className="gateway-section">
                                <h2 className="gateway-step-title">
                                    {provider === "VIETQR"
                                        ? "1. Chọn ngân hàng chuyển khoản"
                                        : "2. Chọn ngân hàng"}
                                </h2>
                                <div className="bank-grid">
                                    {MOCK_BANKS.map((bank) => (
                                        <button
                                            key={bank.code}
                                            type="button"
                                            className={`bank-item ${
                                                selectedBank === bank.code
                                                    ? "selected"
                                                    : ""
                                            }`}
                                            onClick={() => setSelectedBank(bank.code)}
                                        >
                                            <span className="bank-code">{bank.code}</span>
                                            <span className="bank-name">
                                                {bank.shortName}
                                            </span>
                                        </button>
                                    ))}
                                </div>
                            </section>
                        )}

                        <section className="gateway-section">
                            <div className="gateway-step-header">
                                <h2 className="gateway-step-title">
                                    {provider === "VNPAY"
                                        ? "3. Nhập thông tin thẻ"
                                        : provider === "MOMO"
                                            ? momoSource === "MOMO_LINKED_BANK"
                                                ? "3. Xác thực tài khoản MoMo"
                                                : "2. Nhập thông tin ví MoMo"
                                            : "2. Thông tin chuyển khoản VietQR"}
                                </h2>
                                <button
                                    type="button"
                                    className="gateway-sample-btn"
                                    onClick={handleFillSampleData}
                                >
                                    Điền dữ liệu mẫu
                                </button>
                            </div>

                            {provider === "VIETQR" && (
                                <div className="gateway-qr-info-box">
                                    <div>
                                        <span>Ngân hàng thụ hưởng:</span>
                                        <strong>Vietcombank (VCB)</strong>
                                    </div>
                                    <div>
                                        <span>Số tài khoản nhận:</span>
                                        <strong>1028889999 - CONG TY J2EE STORE</strong>
                                    </div>
                                    <div>
                                        <span>Nội dung chuyển khoản:</span>
                                        <code>{transactionReference}</code>
                                    </div>
                                </div>
                            )}

                            <div className="gateway-form-grid">
                                <div className="gateway-field full-width">
                                    <label>
                                        {provider === "VNPAY"
                                            ? cardType === "INTERNATIONAL"
                                                ? "Số thẻ Visa / MasterCard *"
                                                : "Số thẻ ATM nội địa *"
                                            : preset.accountLabel + " *"}
                                    </label>
                                    <input
                                        type="text"
                                        value={cardOrAccountNumber}
                                        onChange={(e) =>
                                            setCardOrAccountNumber(e.target.value)
                                        }
                                        placeholder="Nhập số thẻ / số tài khoản"
                                        disabled={isSubmitting}
                                    />
                                </div>

                                <div className="gateway-field full-width">
                                    <label>Tên chủ thẻ / chủ tài khoản *</label>
                                    <input
                                        type="text"
                                        value={accountHolder}
                                        onChange={(e) => setAccountHolder(e.target.value)}
                                        placeholder="VD: NGUYEN VAN A"
                                        disabled={isSubmitting}
                                    />
                                </div>

                                {provider === "VNPAY" && (
                                    <div className="gateway-field">
                                        <label>
                                            {cardType === "INTERNATIONAL"
                                                ? "Ngày hết hạn (MM/YY) *"
                                                : "Ngày phát hành (MM/YY) *"}
                                        </label>
                                        <input
                                            type="text"
                                            value={expiryDate}
                                            onChange={(e) =>
                                                setExpiryDate(e.target.value)
                                            }
                                            placeholder="07/15"
                                            disabled={isSubmitting}
                                        />
                                    </div>
                                )}

                                {provider === "VNPAY" &&
                                    cardType === "INTERNATIONAL" && (
                                        <div className="gateway-field">
                                            <label>Mã CVV / CVC *</label>
                                            <input
                                                type="password"
                                                maxLength={4}
                                                value={cvv}
                                                onChange={(e) => setCvv(e.target.value)}
                                                placeholder="123"
                                                disabled={isSubmitting}
                                            />
                                        </div>
                                    )}

                                {provider !== "VIETQR" && (
                                    <div className="gateway-field">
                                        <label>Mã OTP xác thực (Mock: 123456) *</label>
                                        <input
                                            type="text"
                                            value={otp}
                                            onChange={(e) => setOtp(e.target.value)}
                                            placeholder="123456"
                                            disabled={isSubmitting}
                                        />
                                    </div>
                                )}
                            </div>
                        </section>

                        {error && <div className="gateway-error">{error}</div>}

                        <div className="gateway-actions">
                            <button
                                type="button"
                                className="gateway-btn-cancel"
                                onClick={handleCancelPayment}
                                disabled={isSubmitting}
                            >
                                Hủy thanh toán
                            </button>
                            <button
                                type="submit"
                                className={`gateway-btn-primary ${providerClass}`}
                                disabled={isSubmitting}
                            >
                                {isSubmitting
                                    ? "Đang xử lý & lưu đơn hàng..."
                                    : "Xác nhận thanh toán"}
                            </button>
                        </div>
                    </form>

                    {/* CỘT PHẢI: TÓM TẮT GIAO DỊCH */}
                    <aside className="gateway-summary-card">
                        <h3>Thông tin giao dịch</h3>

                        <div className="gateway-summary-list">
                            <div className="gateway-summary-row">
                                <span>Cổng thanh toán</span>
                                <strong>{provider}</strong>
                            </div>
                            <div className="gateway-summary-row">
                                <span>Mã tham chiếu</span>
                                <code>{transactionReference}</code>
                            </div>
                            <div className="gateway-summary-row">
                                <span>Địa chỉ giao hàng</span>
                                <span className="gateway-address">{fullAddress}</span>
                            </div>
                            <div className="gateway-summary-divider" />
                            <div className="gateway-summary-row total">
                                <span>Tổng thanh toán</span>
                                <strong className="gateway-total-amount">
                                    {formatCurrency(amount)}
                                </strong>
                            </div>
                        </div>

                        <div className="gateway-db-note">
                            <strong>Lưu ý:</strong> Cơ sở dữ liệu (đơn hàng, tồn kho và giỏ
                            hàng) chỉ được cập nhật sau khi bạn ấn{" "}
                            <strong>Xác nhận thanh toán</strong> thành công.
                        </div>
                    </aside>
                </div>
            </div>
        </div>
    );
};

export default PaymentGatewayPage;
