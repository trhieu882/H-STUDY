import { useState } from "react";

import Header from "../components/Header";
import Footer from "../components/Footer";
import { useAuth } from "../context/useAuth";

function MainLayout({ children }) {
  const [notification, setNotification] = useState("");
  const { logout } = useAuth();

  const showNotification = (message) => {
    setNotification(message);

    setTimeout(() => {
      setNotification("");
    }, 2500);
  };

  return (
    <>
      <Header
        onLogout={async () => {
          try {
            await logout();
            showNotification("Bạn đã đăng xuất.");
          } catch (error) {
            showNotification(
              error instanceof Error
                ? error.message
                : "Không thể đăng xuất. Vui lòng thử lại.",
            );
          }
        }}
      />

      <main>{children}</main>

      <Footer />

      {notification && (
        <div className="notification">
          {notification}
        </div>
      )}
    </>
  );
}

export default MainLayout;