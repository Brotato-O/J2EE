import { useState } from "react";
import { useNavigate } from "react-router-dom";

import "./CheckoutPage.css";

import OrderSummary from "./CheckoutPage/OrderSummary";
import PaymentMethod from "./CheckoutPage/PaymentMethod";
import ShippingAddress from "./CheckoutPage/ShippingAddress";

import { createOrderApi } from "../../api/orderApi";
import type { PaymentMethodType } from "../../api/paymentApi";
import type {
  PaymentResultState,
  PendingPaymentCheckoutState,
} from "../../data/mockPaymentData";
import { useCart } from "../../context/CartContext";

export const CheckoutPage: React.FC = () => {
  const navigate = useNavigate();
  const { totalPrice, refreshCart } = useCart();

  const [address, setAddress] = useState("");
  const [recipientProvince, setRecipientProvince] = useState("");
  const [recipientDistrict, setRecipientDistrict] = useState("");
  const [recipientWard, setRecipientWard] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodType>("COD");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  const isAddressValid = Boolean(
    address.trim() &&
    recipientProvince.trim() &&
    recipientDistrict.trim() &&
    recipientWard.trim()
  );

  const validateShippingInfo = (): boolean => {
    if (!recipientProvince.trim()) {
      setError("Vui lòng nhập Tỉnh / Thành phố.");
      return false;
    }
    if (!recipientDistrict.trim()) {
      setError("Vui lòng nhập Quận / Huyện.");
      return false;
    }
    if (!recipientWard.trim()) {
      setError("Vui lòng nhập Phường / Xã.");
      return false;
    }
    if (!address.trim()) {
      setError("Vui lòng nhập địa chỉ chi tiết (Số nhà, tên đường).");
      return false;
    }
    return true;
  };

  const handlePlaceOrder = async () => {
    if (!validateShippingInfo()) return;
    if (isSubmitting) return;

    setError("");

    // Với thanh toán online (VNPAY, MOMO, VIETQR):
    // Chuyển sang trang chọn ngân hàng / chọn thẻ / điền thẻ.
    // Chưa gọi createOrderApi — database chỉ cập nhật sau khi xác nhận thanh toán thành công.
    if (paymentMethod !== "COD") {
      const gatewayState: PendingPaymentCheckoutState = {
        provider: paymentMethod,
        amount: totalPrice,
        shippingInfo: {
          address: address.trim(),
          recipientProvince: recipientProvince.trim(),
          recipientDistrict: recipientDistrict.trim(),
          recipientWard: recipientWard.trim(),
        },
      };

      navigate("/payment/gateway", { state: gatewayState });
      return;
    }

    // Với COD: tạo đơn hàng trực tiếp và chuyển sang trang kết quả
    try {
      setIsSubmitting(true);

      const order = await createOrderApi({
        address: address.trim(),
        recipientProvince: recipientProvince.trim(),
        recipientDistrict: recipientDistrict.trim(),
        recipientWard: recipientWard.trim(),
        paymentMethod: "COD",
      });

      await refreshCart().catch(() => undefined);

      const resultState: PaymentResultState = {
        success: true,
        paymentMethod: "COD",
        amount: order.totalPrice,
        paidAt: new Date().toISOString(),
        message: "Đặt hàng thành công! Bạn sẽ thanh toán khi nhận hàng (COD).",
        dbUpdated: true,
        order,
      };
      // Chuyển đến trang chi tiết đơn hàng
      navigate(`/order-history/${order.orderId}`, {
        state: { order },
      });

      navigate("/payment/result", { state: resultState });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Đặt hàng thất bại. Vui lòng thử lại."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="checkout-page">
      <main className="checkout-container">
        <h1 className="page-title">Thanh toán</h1>

        {error && <div className="error-message">{error}</div>}

        <div className="checkout-grid">
          <div className="checkout-left">
            <ShippingAddress
              address={address}
              recipientProvince={recipientProvince}
              recipientDistrict={recipientDistrict}
              recipientWard={recipientWard}
              onAddressChange={setAddress}
              onProvinceChange={setRecipientProvince}
              onDistrictChange={setRecipientDistrict}
              onWardChange={setRecipientWard}
            />

            <PaymentMethod
              paymentMethod={paymentMethod}
              onPaymentMethodChange={setPaymentMethod}
            />
          </div>

          <div className="checkout-right">
            <OrderSummary
              address={address}
              isAddressValid={isAddressValid}
              onPlaceOrder={handlePlaceOrder}
              isSubmitting={isSubmitting}
            />
          </div>
        </div>
      </main>
    </div>
  );
};

export default CheckoutPage;
