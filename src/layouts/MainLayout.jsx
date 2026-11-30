import React, { useState } from "react";

import Header from "../components/Header";
import Footer from "../components/Footer";

function MainLayout({ children }) {
  const [notification, setNotification] = useState("");

  const showNotification = (message) => {
    setNotification(message);

    setTimeout(() => {
      setNotification("");
    }, 2500);
  };

  return (
    <>
      <Header
        onCartClick={() =>
          showNotification("Giỏ hàng đang được phát triển!")
        }
        onAuthClick={(type) =>
          showNotification(`${type} đang được phát triển!`)
        }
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