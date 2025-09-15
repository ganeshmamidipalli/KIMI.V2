// components/ChatBar.js
import React, { useState, useEffect, useRef } from "react";
import { useRouter } from "next/router";
import styles from "./ChatBar.module.css";

const ChatBar = () => {
  const [isShown, setIsShown] = useState(true);
  const [lastScrollY, setLastScrollY] = useState(0);

  useEffect(() => {
    const handleScroll = () => {
      const currentScrollY = window.scrollY;

      if (currentScrollY < 200) {
        setIsShown(true);
      } else if (currentScrollY < lastScrollY) {
        setIsShown(true);
      } else if (currentScrollY > lastScrollY) {
        setIsShown(false);
      }

      setLastScrollY(currentScrollY);
    };

    window.addEventListener("scroll", handleScroll, { passive: true });

    return () => {
      window.removeEventListener("scroll", handleScroll);
    };
  }, [lastScrollY]);

  const chatbardisplay = isShown ? "chatbarshow" : "chatbarhide";

  const router = useRouter();

  const handleChatClick = () => {
    // Add focus parameter to URL to trigger auto-focus
    router.push("/chat?focus=true");
  };

  return (
    <div className={`${styles.floatingContainer} ${styles[chatbardisplay]}`}>
      <div className={`${styles.chatBar}`} onClick={handleChatClick}>
        <div className={styles.chatText}>Ask me anything</div>
        <div className={styles.arrowbtn}>
          <div
            className={styles.arrowicon}
            style={{
              width: '14px',
              height: '14px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M9 18l6-6-6-6"/>
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ChatBar;