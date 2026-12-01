import React, { useCallback, useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";

import { useAuth } from "../context/useAuth";
import { apiRequest } from "../services/apiClient";

function CartPage() {
  const { user, status } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [cart, setCart] = useState({ items: [], totalVnd: 0 });
  const [errorMessage, setErrorMessage] = useState("");
  const [checkoutNotice, setCheckoutNotice] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const loadCart = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage("");
    try {
      setCart(await apiRequest("/cart"));
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Không thể tải giỏ hàng.",
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (status !== "authenticated") {
      return undefined;
    }

    let active = true;
    async function initializeCart() {
      const pendingMaterialId = location.state?.pendingMaterialId;
      if (pendingMaterialId) {
        try {
          await apiRequest("/cart/items", {
            method: "POST",
            body: JSON.stringify({ practiceMaterialId: pendingMaterialId }),
          });
          if (active) {
            await loadCart();
            navigate(location.pathname, { replace: true, state: null });
          }
        } catch (error) {
          if (active) {
            setErrorMessage(
              error instanceof Error
                ? error.message
                : "Không thể thêm đề vào giỏ hàng.",
            );
            navigate(location.pathname, { replace: true, state: null });
          }
          return;
        }
      }

      if (active) {
        await loadCart();
      }
    }

    void initializeCart();
    return () => {
      active = false;
    };
  }, [status, location.pathname, location.state, loadCart, navigate]);

  async function removeItem(materialId) {
    setErrorMessage("");
    setCheckoutNotice("");
    try {
      await apiRequest(`/cart/items/${materialId}`, { method: "DELETE" });
      await loadCart();
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Không thể xóa đề khỏi giỏ.",
      );
    }
  }

  function handleCheckout() {
    setCheckoutNotice(
      "Thanh toán trực tuyến chưa được tích hợp. Giỏ hàng chưa tạo giao dịch và quyền tải chỉ được Admin cấp sau khi xác nhận thanh toán.",
    );
  }

  return (
    <div className="inner-page">
      <div className="container">
        <div className="page-heading">
          <span className="section-label">YOUR CART</span>
          <h1>Giỏ hàng</h1>
          <p>Giỏ hàng hiện chỉ lưu dữ liệu; thanh toán chưa được tích hợp.</p>
        </div>

        {status === "loading" && (
          <p className="empty-message">Đang kiểm tra phiên đăng nhập...</p>
        )}

        {status !== "loading" && !user && (
          <div className="cart-empty">
            <p>Đăng nhập để xem và quản lý giỏ hàng của bạn.</p>
            <Link className="btn-primary" to="/dang-nhap">
              Đăng nhập
            </Link>
          </div>
        )}

        {errorMessage && (
          <p className="auth-error" role="alert">
            {errorMessage}
          </p>
        )}

        {user && isLoading && (
          <p className="empty-message">Đang tải giỏ hàng...</p>
        )}

        {user && !isLoading && !errorMessage && (
          <>
            {cart.items.length === 0 ? (
              <div className="cart-empty">
                <p>Giỏ hàng đang trống.</p>
                <Link className="btn-primary" to="/de-on-tap">
                  Khám phá kho đề
                </Link>
              </div>
            ) : (
              <div className="cart-content">
                <div className="exam-list">
                  {cart.items.map((item) => (
                    <div className="exam-list-card" key={item.id}>
                      <div className="exam-list-icon">📝</div>
                      <div className="exam-list-info">
                        <span className="exam-tag">ĐỀ TRẢ PHÍ</span>
                        <h3>{item.title}</h3>
                        <p>
                          {item.subject} ·{" "}
                          {Number(item.priceSnapshotVnd).toLocaleString("vi-VN")} ₫
                        </p>
                      </div>
                      <div className="cart-item-actions">
                        <Link
                          className="btn-secondary"
                          to={`/de-on-tap/${item.practiceMaterialId}`}
                        >
                          Xem đề
                        </Link>
                        <button
                          className="btn-remove"
                          type="button"
                          onClick={() =>
                            removeItem(item.practiceMaterialId)
                          }
                        >
                          Xóa
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="cart-total">
                  <strong>
                    Tổng tạm tính: {Number(cart.totalVnd).toLocaleString("vi-VN")} ₫
                  </strong>
                  <span>
                    Đây chỉ là tổng dữ liệu trong giỏ, chưa phải khoản thanh toán.
                  </span>
                  <button
                    className="btn-primary cart-checkout-button"
                    type="button"
                    onClick={handleCheckout}
                  >
                    Thanh toán
                  </button>
                  {checkoutNotice && (
                    <p className="auth-hint" role="status">
                      {checkoutNotice}
                    </p>
                  )}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export default CartPage;
