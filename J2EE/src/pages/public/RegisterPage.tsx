import React, { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'react-toastify';
import axiosClient from '../../config/axiosConfig';
import styles from './RegisterPage.module.css';

interface RegisterResponse {
  code?: number;
  message?: string;
  data?: {
    userId?: number;
    name?: string;
    email?: string;
    token?: string;
  };
}

const RegisterPage: React.FC = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    const trimmedPhone = phone.trim();
    const trimmedAddress = address.trim();

    if (!trimmedName || !trimmedEmail || !password) {
      toast.warning('Vui lòng nhập đầy đủ họ tên, email và mật khẩu.');
      return;
    }

    if (password.length < 6) {
      toast.warning('Mật khẩu phải có ít nhất 6 ký tự.');
      return;
    }

    if (password !== confirmPassword) {
      toast.warning('Mật khẩu xác nhận không khớp.');
      return;
    }

    try {
      setLoading(true);

      await axiosClient.post<RegisterResponse>('api/v1/auth/register', {
        name: trimmedName,
        email: trimmedEmail,
        password,
        phone: trimmedPhone,
        address: trimmedAddress,
      });

      toast.success(`Đăng ký thành công cho ${trimmedName}! Vui lòng đăng nhập.`);
      navigate('/login', { replace: true });
    } catch (error) {
      console.error('Lỗi đăng ký:', error);

      if (axios.isAxiosError(error)) {
        const resData = error.response?.data as
          | { message?: string; data?: Record<string, string> }
          | undefined;

        const fieldErrors =
          resData?.data && typeof resData.data === 'object'
            ? Object.values(resData.data).join(', ')
            : '';

        toast.error(
          fieldErrors ||
            resData?.message ||
            'Đăng ký thất bại. Vui lòng thử lại.'
        );
      } else if (error instanceof Error) {
        toast.error(error.message);
      } else {
        toast.error('Đã xảy ra lỗi không xác định.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.page}>
      <h2 className={styles.title}>Đăng ký</h2>
      <form className={styles.form} onSubmit={handleSubmit}>
        <div className={styles.field}>
          <label htmlFor="register-name">Họ và tên:</label>
          <input
            id="register-name"
            className={styles.input}
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            autoComplete="name"
            placeholder="Nhập họ và tên"
          />
        </div>

        <div className={styles.field}>
          <label htmlFor="register-email">Email:</label>
          <input
            id="register-email"
            className={styles.input}
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoComplete="email"
            placeholder="example@gmail.com"
          />
        </div>

        <div className={styles.field}>
          <label htmlFor="register-phone">Số điện thoại:</label>
          <input
            id="register-phone"
            className={styles.input}
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            autoComplete="tel"
            placeholder="0901234567"
          />
        </div>

        <div className={styles.field}>
          <label htmlFor="register-address">Địa chỉ:</label>
          <input
            id="register-address"
            className={styles.input}
            type="text"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            autoComplete="street-address"
            placeholder="Nhập địa chỉ nhận hàng"
          />
        </div>

        <div className={styles.field}>
          <label htmlFor="register-password">Mật khẩu:</label>
          <input
            id="register-password"
            className={styles.input}
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={6}
            autoComplete="new-password"
            placeholder="Ít nhất 6 ký tự"
          />
        </div>

        <div className={styles.field}>
          <label htmlFor="register-confirm-password">Xác nhận mật khẩu:</label>
          <input
            id="register-confirm-password"
            className={styles.input}
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
            minLength={6}
            autoComplete="new-password"
            placeholder="Nhập lại mật khẩu"
          />
        </div>

        <button className={styles.submit} type="submit" disabled={loading}>
          {loading ? 'Đang đăng ký...' : 'Đăng ký'}
        </button>

        <p style={{ textAlign: 'center', marginTop: '12px', fontSize: '0.9rem' }}>
          Đã có tài khoản? <Link to="/login">Đăng nhập</Link>
        </p>
      </form>
    </div>
  );
};

export default RegisterPage;
