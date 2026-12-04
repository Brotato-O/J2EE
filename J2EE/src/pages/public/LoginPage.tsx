import React, { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../components/Auth/AuthContext';
import { toast } from 'react-toastify';
import styles from './LoginPage.module.css';
import {
  GOOGLE_OAUTH2_AUTH_URL,
  loginAdmin,
  loginWithGoogleCredentialApi,
} from '../../api/authApi';

interface LoginData {
  id?: number | string;
  userId?: number | string;
  name?: string;
  email?: string;
  token?: string;
  accessToken?: string;
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: {
          initialize: (config: {
            client_id: string;
            callback: (response: { credential?: string }) => void;
          }) => void;
          renderButton: (
            parent: HTMLElement,
            options: Record<string, unknown>
          ) => void;
        };
      };
    };
  }
}

const GOOGLE_CLIENT_ID = (
  import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined
)?.trim();

const LoginPage: React.FC = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const googleBtnRef = useRef<HTMLDivElement | null>(null);
  const navigate = useNavigate();
  const { login } = useAuth();

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID || !googleBtnRef.current) {
      return;
    }

    const renderGsiButton = () => {
      if (!window.google?.accounts?.id || !googleBtnRef.current) {
        return false;
      }

      window.google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: async (res) => {
          if (!res.credential) {
            toast.error('Không nhận được thông tin xác thực từ Google.');
            return;
          }
          try {
            setLoading(true);
            const result = await loginWithGoogleCredentialApi(res.credential);
            const data = result.data;
            login(data.token, {
              id: String(data.userId),
              name: data.name,
              email: data.email,
            });
            toast.success('Đăng nhập bằng Google thành công!');
            navigate('/products', { replace: true });
          } catch (err) {
            toast.error(
              err instanceof Error
                ? err.message
                : 'Đăng nhập bằng Google thất bại.'
            );
          } finally {
            setLoading(false);
          }
        },
      });

      googleBtnRef.current.innerHTML = '';
      window.google.accounts.id.renderButton(googleBtnRef.current, {
        theme: 'outline',
        size: 'large',
        width: 360,
        text: 'signin_with',
        locale: 'vi',
      });
      return true;
    };

    if (!renderGsiButton()) {
      const timer = window.setInterval(() => {
        if (renderGsiButton()) {
          window.clearInterval(timer);
        }
      }, 300);
      return () => window.clearInterval(timer);
    }
  }, [login, navigate]);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!username.trim() || !password) {
      toast.warning('Vui lòng nhập đầy đủ email và mật khẩu');
      return;
    }

    try {
      setLoading(true);

      const result = await loginAdmin({
        email: username.trim(),
        password,
      });

      const data: LoginData = result.data;

      const rawUserId = data.userId ?? data.id;
      const userId = Number(rawUserId);
      const token = data.token ?? data.accessToken;

      if (
        rawUserId == null ||
        !Number.isSafeInteger(userId) ||
        userId <= 0
      ) {
        throw new Error('API đăng nhập không trả về ID người dùng hợp lệ');
      }

      if (!token) {
        throw new Error('API đăng nhập không trả về token');
      }

      if (!data.name || !data.email) {
        throw new Error('API đăng nhập thiếu tên hoặc email người dùng');
      }

      const user = {
        id: String(userId),
        name: data.name,
        email: data.email,
      };

      login(token, user);

      toast.success('Đăng nhập thành công!');
      navigate('/products', { replace: true });
    } catch (error) {
      console.error('Lỗi đăng nhập:', error);

      if (error instanceof Error) {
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
      <h2 className={styles.title}>Đăng nhập</h2>
      <p className={styles.subtitle}>
        Đăng nhập bằng tài khoản email hoặc Google của bạn
      </p>

      <form className={styles.form} onSubmit={handleSubmit}>
        <div className={styles.field}>
          <label htmlFor="email">Email:</label>
          <input
            id="email"
            className={styles.input}
            type="email"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
            autoComplete="email"
            placeholder="example@gmail.com"
          />
        </div>

        <div className={styles.field}>
          <div className={styles.labelRow}>
            <label htmlFor="password">Mật khẩu:</label>
            <Link to="/forgot-password" className={styles.forgotLink}>
              Quên mật khẩu?
            </Link>
          </div>
          <input
            id="password"
            className={styles.input}
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            autoComplete="current-password"
            placeholder="Nhập mật khẩu"
          />
        </div>

        <button className={styles.submit} type="submit" disabled={loading}>
          {loading ? 'Đang đăng nhập...' : 'Đăng nhập'}
        </button>
      </form>

      <div className={styles.divider}>Hoặc</div>

      <div className={styles.googleContainer}>
        {GOOGLE_CLIENT_ID ? (
          <div ref={googleBtnRef} />
        ) : (
          <a href={GOOGLE_OAUTH2_AUTH_URL} className={styles.googleBtn}>
            <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true">
              <path
                fill="#EA4335"
                d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
              />
              <path
                fill="#4285F4"
                d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
              />
              <path
                fill="#FBBC05"
                d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
              />
              <path
                fill="#34A853"
                d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
              />
            </svg>
            <span>Đăng nhập bằng Google (Gmail)</span>
          </a>
        )}
      </div>

      <p className={styles.footerText}>
        Chưa có tài khoản? <Link to="/register">Đăng ký ngay</Link>
      </p>
    </div>
  );
};

export default LoginPage;
