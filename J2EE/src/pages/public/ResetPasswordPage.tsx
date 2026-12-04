import React, { useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import { resetPasswordApi } from '../../api/authApi';
import styles from './LoginPage.module.css';

const ResetPasswordPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const tokenFromUrl = searchParams.get('token')?.trim() || '';
  const emailFromUrl = searchParams.get('email')?.trim() || '';

  const [email, setEmail] = useState(emailFromUrl);
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!tokenFromUrl && (!email.trim() || !otp.trim())) {
      toast.warning('Vui lòng nhập email và mã OTP 6 chữ số đã gửi qua email.');
      return;
    }

    if (newPassword.length < 6) {
      toast.warning('Mật khẩu mới phải có ít nhất 6 ký tự.');
      return;
    }

    if (newPassword !== confirmPassword) {
      toast.warning('Mật khẩu xác nhận không khớp.');
      return;
    }

    try {
      setLoading(true);
      const res = await resetPasswordApi({
        token: tokenFromUrl || undefined,
        email: email.trim() || undefined,
        otp: otp.trim() || undefined,
        newPassword,
        confirmPassword,
      });

      toast.success(
        res.message || 'Đặt lại mật khẩu thành công! Vui lòng đăng nhập lại.'
      );
      navigate('/login', { replace: true });
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : 'Đặt lại mật khẩu thất bại. Vui lòng kiểm tra lại mã OTP.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.page}>
      <h2 className={styles.title}>Đặt lại mật khẩu</h2>
      <p className={styles.subtitle}>
        {tokenFromUrl
          ? 'Nhập mật khẩu mới cho tài khoản của bạn.'
          : 'Nhập mã xác nhận OTP 6 chữ số trong email và mật khẩu mới.'}
      </p>

      <form className={styles.form} onSubmit={handleSubmit}>
        <div className={styles.field}>
          <label htmlFor="reset-email">Email:</label>
          <input
            id="reset-email"
            className={styles.input}
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required={!tokenFromUrl}
            readOnly={Boolean(tokenFromUrl && emailFromUrl)}
            placeholder="example@gmail.com"
          />
        </div>

        {!tokenFromUrl && (
          <div className={styles.field}>
            <label htmlFor="reset-otp">Mã OTP (6 chữ số trong email):</label>
            <input
              id="reset-otp"
              className={styles.input}
              type="text"
              inputMode="numeric"
              maxLength={6}
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
              required
              placeholder="Nhập mã 6 số (VD: 123456)"
            />
          </div>
        )}

        <div className={styles.field}>
          <label htmlFor="reset-new-password">Mật khẩu mới:</label>
          <input
            id="reset-new-password"
            className={styles.input}
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            required
            minLength={6}
            autoComplete="new-password"
            placeholder="Ít nhất 6 ký tự"
          />
        </div>

        <div className={styles.field}>
          <label htmlFor="reset-confirm-password">Xác nhận mật khẩu mới:</label>
          <input
            id="reset-confirm-password"
            className={styles.input}
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
            minLength={6}
            autoComplete="new-password"
            placeholder="Nhập lại mật khẩu mới"
          />
        </div>

        <button className={styles.submit} type="submit" disabled={loading}>
          {loading ? 'Đang cập nhật...' : 'Xác nhận đặt lại mật khẩu'}
        </button>
      </form>

      <p className={styles.footerText}>
        Chưa nhận được mã? <Link to="/forgot-password">Gửi lại email</Link> ·{' '}
        <Link to="/login">Đăng nhập</Link>
      </p>
    </div>
  );
};

export default ResetPasswordPage;
