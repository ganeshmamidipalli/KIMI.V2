import React from "react";
import { useRouter } from "next/router";
import styles from "../styles/Footer.module.css";
import Link from "next/link";

function Footer() {
  const router = useRouter();
  return (
    <footer className={styles.footer}>
      <div className={styles.fgrid}>
        <div className={styles.logoblock}>
          <Link href="/">
            <div className={styles.logocon}>
              <div className={styles.logo}>
                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="10"/>
                  <path d="M12 6v6l4 2"/>
                </svg>
              </div>
            </div>
          </Link>
          <div className={styles.copy}>
              {new Date().getFullYear()} &copy; KIMI - Knowmadics Sourcing Intelligence
            </div>
        </div>
        <div>
          <div className={styles.menubar}>
            <Link href="/chat">
              <div
                className={`${styles.menu} ${
                  router.pathname === "/chat" ? styles.active : ""
                }`}
              >
              Chat
              </div>
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}

export default Footer;