import React, { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { forgotPasswordApi } from '../../api/authApi';
import styles from './LoginPage.module.css';

const ForgotPasswordPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmedEmail = email.trim();

    if (!trimmedEmail) {
      toast.warning('Vui lòng nhập địa chỉ email của bạn.');
      return;
    }

    try {
      setLoading(true);
      const res = await forgotPasswordApi(trimmedEmail);
      toast.success(
        res.message ||
          'Đã gửi mã OTP và liên kết đặt lại mật khẩu vào email của bạn!'
      );
      navigate(`/reset-password?email=${encodeURIComponent(trimmedEmail)}`);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : 'Không thể gửi email đặt lại mật khẩu.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.page}>
      <h2 className={styles.title}>Quên mật khẩu</h2>
      <p className={styles.subtitle}>
        Nhập email đã đăng ký tài khoản. Hệ thống sẽ gửi mã OTP 6 chữ số và
        liên kết đặt lại mật khẩu qua email cho bạn.
      </p>

      <form className={styles.form} onSubmit={handleSubmit}>
        <div className={styles.field}>
          <label htmlFor="forgot-email">Email tài khoản:</label>
          <input
            id="forgot-email"
            className={styles.input}
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoComplete="email"
            placeholder="example@gmail.com"
          />
        </div>

        <button className={styles.submit} type="submit" disabled={loading}>
          {loading ? 'Đang gửi email...' : 'Gửi mã đặt lại mật khẩu'}
        </button>
      </form>

      <p className={styles.footerText}>
        Đã nhớ mật khẩu? <Link to="/login">Quay lại đăng nhập</Link>
      </p>
    </div>
  );
};

export default ForgotPasswordPage;
