
import { createBrowserRouter, Navigate } from 'react-router-dom';

import MainLayout from '../layouts/MainLayout';
import { ProtectedRoute } from '../components/Auth/ProtectedRoute';

// PUBLIC PAGES
import HomePage from '../pages/public/HomePage';
import ProductsPage from '../pages/public/ProductsPage';
import ProductDetailPage from '../pages/public/ProductDetailPage';
import LoginPage from '../pages/public/LoginPage';
import RegisterPage from '../pages/public/RegisterPage';
import ForgotPasswordPage from '../pages/public/ForgotPasswordPage';
import ResetPasswordPage from '../pages/public/ResetPasswordPage';
import OAuth2CallbackPage from '../pages/public/OAuth2CallbackPage';

// PRIVATE PAGES
import CartPage from '../pages/public/CartPage';
import CheckoutPage from '../pages/private/CheckoutPage';
import OrderHistoryPage from '../pages/private/OrderHistoryPage';
import ProfilePage from '../pages/private/ProfilePage';
import FavouritePage from '../pages/private/FavouritePage';
import OrderDetailPage from '../pages/private/OrderDetailPage';
import PaymentGatewayPage from '../pages/private/PaymentGatewayPage';
import PaymentResultPage from '../pages/private/PaymentResultPage';

// ADMIN ROUTES
import { adminRoutes } from './AdminRoute';

export const router = createBrowserRouter([
  {
    path: '/',
    element: <MainLayout />,
    children: [
      // Trang chủ
      {
        index: true,
        element: <HomePage />,
      },

      // Danh sách sản phẩm
      {
        path: 'products',
        element: <ProductsPage />,
      },

      // Chi tiết sản phẩm
      {
        path: 'product/:id',
        element: <ProductDetailPage />,
      },

      // Đăng nhập
      {
        path: 'login',
        element: <LoginPage />,
      },

      // Đăng ký
      {
        path: 'register',
        element: <RegisterPage />,
      },

      // Quên mật khẩu & Đặt lại mật khẩu
      {
        path: 'forgot-password',
        element: <ForgotPasswordPage />,
      },
      {
        path: 'reset-password',
        element: <ResetPasswordPage />,
      },

      // Callback sau khi đăng nhập Google OAuth2
      {
        path: 'oauth2/callback',
        element: <OAuth2CallbackPage />,
      },

      // Trang kết quả thanh toán (Mock & VNPay return)
      {
        path: 'payment/result',
        element: <PaymentResultPage />,
      },
      {
        path: 'payment/vnpay-return',
        element: <PaymentResultPage />,
      },

      // Các trang yêu cầu đăng nhập
      {
        element: <ProtectedRoute />,
        children: [
          {
            path: 'cart',
            element: <CartPage />,
          },
          {
            path: 'checkout',
            element: <CheckoutPage />,
          },
          {
            path: 'payment/gateway',
            element: <PaymentGatewayPage />,
          },
          {
            path: 'order-history',
            element: <OrderHistoryPage />,
          },
          {
            path: 'order-history/:id',
            element: <OrderDetailPage />,
          },
          {
            path: 'profile',
            element: <ProfilePage />,
          },
          {
            path: 'favourite',
            element: <FavouritePage />,
          },
        ],
      },
    ],
  },

  // ADMIN
  adminRoutes,

  // Trang không tồn tại
  {
    path: '*',
    element: <Navigate to="/" replace />,
  },
]);
