import React, { useEffect, useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { verifyVnpayReturnApi } from "../../api/paymentApi";
import type { PaymentResultState } from "../../data/mockPaymentData";
import "./PaymentResultPage.css";

const formatCurrency = (amount: number) =>
    Number(amount ?? 0).toLocaleString("vi-VN") + " đ";

const formatDateTime = (iso: string) => {
    const date = new Date(iso);
    return Number.isNaN(date.getTime()) ? iso : date.toLocaleString("vi-VN");
};

const getPaymentMethodLabel = (method: string) => {
    switch (method) {
        case "VNPAY":
            return "VNPay";
        case "MOMO":
            return "Ví điện tử MoMo";
        case "VIETQR":
            return "Chuyển khoản VietQR";
        case "COD":
            return "Thanh toán khi nhận hàng (COD)";
        default:
            return method;
    }
};

export const PaymentResultPage: React.FC = () => {
    const location = useLocation();
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();

    const stateResult = (location.state as PaymentResultState | null) || null;
    const [result, setResult] = useState<PaymentResultState | null>(stateResult);
    const [verifying, setVerifying] = useState(false);

    // Hỗ trợ trường hợp VNPay thật redirect về /payment/vnpay-return?vnp_...
    useEffect(() => {
        if (stateResult) {
            setResult(stateResult);
            return;
        }

        const txnRef = searchParams.get("vnp_TxnRef");
        const responseCode = searchParams.get("vnp_ResponseCode");
        if (!txnRef) return;

        const verifyVnpay = async () => {
            try {
                setVerifying(true);
                const ipnRes = await verifyVnpayReturnApi(searchParams.toString());
                const isOk =
                    (ipnRes.RspCode === "00" || ipnRes.RspCode === "02") &&
                    responseCode === "00";
                const rawAmount = searchParams.get("vnp_Amount");
                const amount = rawAmount ? Number(rawAmount) / 100 : 0;

                setResult({
                    success: isOk,
                    paymentMethod: "VNPAY",
                    amount,
                    transactionReference: txnRef,
                    providerTransactionNo:
                        searchParams.get("vnp_TransactionNo") || undefined,
                    bankOrWallet: searchParams.get("vnp_BankCode") || "VNPay",
                    paidAt: new Date().toISOString(),
                    message: isOk
                        ? "Thanh toán VNPay thành công và đã được xác thực với máy chủ."
                        : ipnRes.Message || "Giao dịch VNPay không thành công.",
                    dbUpdated: isOk,
                });
            } catch (err) {
                setResult({
                    success: false,
                    paymentMethod: "VNPAY",
                    amount: 0,
                    transactionReference: txnRef,
                    paidAt: new Date().toISOString(),
                    message:
                        err instanceof Error
                            ? err.message
                            : "Không thể xác thực giao dịch VNPay.",
                    dbUpdated: false,
                });
            } finally {
                setVerifying(false);
            }
        };

        verifyVnpay();
    }, [searchParams, stateResult]);

    if (verifying) {
        return (
            <div className="payment-result-page">
                <div className="payment-result-card">
                    <h2>Đang xác thực kết quả thanh toán...</h2>
                    <p className="payment-result-message">
                        Vui lòng chờ trong giây lát.
                    </p>
                </div>
            </div>
        );
    }

    if (!result) {
        return (
            <div className="payment-result-page">
                <div className="payment-result-card">
                    <div className="payment-result-icon failed">!</div>
                    <h1 className="payment-result-title">
                        Không có thông tin giao dịch
                    </h1>
                    <p className="payment-result-message">
                        Vui lòng thực hiện thanh toán từ trang đặt hàng.
                    </p>
                    <div className="payment-result-actions">
                        <button
                            type="button"
                            className="result-btn-primary"
                            onClick={() => navigate("/checkout")}
                        >
                            Quay lại thanh toán
                        </button>
                        <button
                            type="button"
                            className="result-btn-secondary"
                            onClick={() => navigate("/")}
                        >
                            Về trang chủ
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="payment-result-page">
            <div className="payment-result-card">
                <div
                    className={`payment-result-icon ${
                        result.success ? "success" : "failed"
                    }`}
                >
                    {result.success ? "✓" : "✕"}
                </div>

                <h1 className="payment-result-title">
                    {result.success
                        ? "Thanh toán thành công"
                        : "Thanh toán chưa hoàn tất"}
                </h1>

                <p className="payment-result-message">{result.message}</p>

                <div className="payment-result-details">
                    {result.order && (
                        <div className="result-detail-row">
                            <span>Mã đơn hàng</span>
                            <strong>#{result.order.orderId}</strong>
                        </div>
                    )}

                    <div className="result-detail-row">
                        <span>Phương thức thanh toán</span>
                        <strong>{getPaymentMethodLabel(result.paymentMethod)}</strong>
                    </div>

                    {result.bankOrWallet && (
                        <div className="result-detail-row">
                            <span>Ngân hàng / Ví</span>
                            <strong>{result.bankOrWallet}</strong>
                        </div>
                    )}

                    {result.transactionReference && (
                        <div className="result-detail-row">
                            <span>Mã tham chiếu</span>
                            <code>{result.transactionReference}</code>
                        </div>
                    )}

                    {result.providerTransactionNo && (
                        <div className="result-detail-row">
                            <span>Mã giao dịch</span>
                            <code>{result.providerTransactionNo}</code>
                        </div>
                    )}

                    <div className="result-detail-row">
                        <span>Số tiền</span>
                        <strong className="result-amount">
                            {formatCurrency(result.amount)}
                        </strong>
                    </div>

                    <div className="result-detail-row">
                        <span>Thời gian</span>
                        <span>{formatDateTime(result.paidAt)}</span>
                    </div>

                    <div className="result-detail-row">
                        <span>Cập nhật cơ sở dữ liệu</span>
                        <span
                            className={`result-db-badge ${
                                result.dbUpdated ? "updated" : "untouched"
                            }`}
                        >
                            {result.dbUpdated
                                ? "Đã lưu đơn hàng & cập nhật giỏ hàng"
                                : "Chưa thay đổi (giỏ hàng được giữ nguyên)"}
                        </span>
                    </div>
                </div>

                <div className="payment-result-actions">
                    {result.success ? (
                        <>
                            {result.order ? (
                                <button
                                    type="button"
                                    className="result-btn-primary"
                                    onClick={() =>
                                        navigate(`/order-history/${result.order?.orderId}`, {
                                            state: { order: result.order },
                                        })
                                    }
                                >
                                    Xem chi tiết đơn hàng
                                </button>
                            ) : (
                                <button
                                    type="button"
                                    className="result-btn-primary"
                                    onClick={() => navigate("/order-history")}
                                >
                                    Xem lịch sử đơn hàng
                                </button>
                            )}
                            <button
                                type="button"
                                className="result-btn-secondary"
                                onClick={() => navigate("/products")}
                            >
                                Tiếp tục mua sắm
                            </button>
                        </>
                    ) : (
                        <>
                            <button
                                type="button"
                                className="result-btn-primary"
                                onClick={() => navigate("/checkout")}
                            >
                                Thử thanh toán lại
                            </button>
                            <button
                                type="button"
                                className="result-btn-secondary"
                                onClick={() => navigate("/cart")}
                            >
                                Quay lại giỏ hàng
                            </button>
                        </>
                    )}
                </div>
            </div>
        </div>
    );
};

export default PaymentResultPage;
