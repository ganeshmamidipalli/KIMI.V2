import { useRouter } from "next/router";
import React from "react";
import Head from "next/head";
import Link from "next/link";
import styles from "../styles/Layout.module.css";
import Footer from "../components/Footer";
import ChatBar from "../components/ChatBar";

function Layout({ children }) {
  const router = useRouter();
  const showFloatingChat = router.pathname !== "/chat" && router.pathname !== "/" && router.pathname !== "/login";

  return (
    <div className={styles.appLayout}>
      <Head>
        <title>KIMI - Knowmadics Sourcing Intelligence</title>
        <meta
          name="description"
          content="KIMI - Advanced AI-powered sourcing and procurement assistant for intelligent business decisions"
        />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="icon" href="/favicon.png" />
      </Head>
      
      {/* Simple Header */}
      {router.pathname !== "/" && router.pathname !== "/chat" && router.pathname !== "/login" && (
        <header className={styles.header}>
          <div className={styles.headerContent}>
            <Link href="/" className={styles.logoLink}>
              <div className={styles.logo}>
                <div className={styles.logoIcon}>K</div>
                <span className={styles.logoText}>KIMI</span>
              </div>
            </Link>
            
            <nav className={styles.nav}>
              <Link href="/chat" className={styles.navLink}>
                Chat
              </Link>
            </nav>
          </div>
        </header>
      )}

      <main className={styles.main}>{children}</main>

      {showFloatingChat && (
        <ChatBar
          isVisible={true}
          onClick={() => router.push("/chat")}
        />
      )}

      <Footer />
    </div>
  );
}

export default Layout;