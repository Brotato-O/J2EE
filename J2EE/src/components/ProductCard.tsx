
import React, { useState } from 'react';
import type { Product } from '../types/Product';
import { useFavourite } from '../context/FavouriteContext';
import { useAuth } from './Auth/AuthContext';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { FiEye, FiHeart } from 'react-icons/fi';
import { FaHeart } from 'react-icons/fa';
import styles from './ProductCard.module.css';

interface ProductCardProps {
  product: Product;
}

const ProductCard: React.FC<ProductCardProps> = ({ product }) => {
  const { isFavourite, toggleFavourite } = useFavourite();
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const isWishlisted = isFavourite(product.id);
  const [togglingWishlist, setTogglingWishlist] = useState(false);

  const isOutOfStock = product.inStock <= 0;

  // XEM CHI TIẾT
  const handleViewDetail = () => {
    navigate(`/product/${product.id}`);
  };

  // YÊU THÍCH
    const handleToggleWishlist = async () => {
      if (!isAuthenticated) {
        toast.info('Vui lòng đăng nhập để sử dụng danh sách yêu thích.');
        navigate('/login');
        return;
      }

        if (togglingWishlist) {
          return;
        }

        try {
          setTogglingWishlist(true);
          const added = await toggleFavourite(product.id);

          toast.success(
        added
              ? 'Đã thêm vào danh sách yêu thích'
              : 'Đã xóa khỏi danh sách yêu thích'
          );
    } catch (error) {
      console.error('Lỗi cập nhật yêu thích:', error);
      toast.error(
        error instanceof Error
          ? error.message
          : 'Không thể cập nhật danh sách yêu thích.'
      );
    } finally {
      setTogglingWishlist(false);
    }
  };

  return (
    <article className={styles.card}>
      {/* HÌNH ẢNH */}
      <div className={styles.imageWrapper}>
        <img
          className={styles.image}
          src={product.imageUrl || '/placeholder.png'}
          alt={product.name}
          loading="lazy"
          onClick={handleViewDetail}
          style={{ cursor: 'pointer' }}
        />

        <button
          type="button"
          className={styles.wishlistBtn}
          onClick={handleToggleWishlist}
          disabled={togglingWishlist}
          title={
            isWishlisted
              ? 'Xóa khỏi yêu thích'
              : 'Thêm vào yêu thích'
          }
        >
          {isWishlisted
            ? <FaHeart color="#f04d26" />
            : <FiHeart />}
        </button>
      </div>

      {/* TÊN SẢN PHẨM */}
      <h3
        className={styles.name}
        onClick={handleViewDetail}
        style={{ cursor: 'pointer' }}
      >
        {product.name}
      </h3>

      {/* MÔ TẢ */}
      <p className={styles.description}>
        {product.shortDescription || 'Chưa có mô tả'}
      </p>

      {/* GIÁ VÀ TỒN KHO */}
      <div className={styles.meta}>
        <span className={styles.price}>
          {product.price.toLocaleString('vi-VN')} đ
        </span>

        <span className={styles.stock}>
          {isOutOfStock
            ? 'Hết hàng'
            : `Kho: ${product.inStock}`}
        </span>
      </div>

      {/* XEM CHI TIẾT */}
      <button
        className={styles.detailButton}
        type="button"
        onClick={handleViewDetail}
      >
        <FiEye aria-hidden="true" />
        Xem chi tiết
      </button>
    </article>
  );
};

export default ProductCard;
