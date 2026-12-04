import React, { useEffect, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import { useAuth } from '../../components/Auth/AuthContext';
import styles from './LoginPage.module.css';

const OAuth2CallbackPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { login } = useAuth();
  const hasProcessedRef = useRef(false);

  useEffect(() => {
    if (hasProcessedRef.current) {
      return;
    }
    hasProcessedRef.current = true;

    const error = searchParams.get('error');
    if (error) {
      toast.error(error, { toastId: 'oauth2-login-error' });
      navigate('/login', { replace: true });
      return;
    }

    const token = searchParams.get('token');
    const userId = searchParams.get('userId');
    const name = searchParams.get('name');
    const email = searchParams.get('email');

    if (!token || !userId || !email) {
      toast.error('Không nhận được thông tin đăng nhập từ Google.', {
        toastId: 'oauth2-login-missing',
      });
      navigate('/login', { replace: true });
      return;
    }

    login(token, {
      id: userId,
      name: name || email.split('@')[0],
      email,
    });

    toast.success('Đăng nhập bằng Google thành công!', {
      toastId: 'oauth2-login-success',
    });
    navigate('/products', { replace: true });
  }, [login, navigate, searchParams]);

  return (
    <div className={styles.page}>
      <h2 className={styles.title}>Đang xử lý đăng nhập Google...</h2>
      <p className={styles.subtitle}>
        Vui lòng đợi trong giây lát, hệ thống đang xác thực tài khoản của bạn.
      </p>
    </div>
  );
};

export default OAuth2CallbackPage;
