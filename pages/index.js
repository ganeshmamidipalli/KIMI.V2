import { useEffect } from "react";
import { useRouter } from "next/router";

export default function Home() {
  const router = useRouter();

  useEffect(() => {
    // Check if user is logged in
    const token = localStorage.getItem('kimi_token');
    
    if (token) {
      // User is logged in, redirect to chat
      router.push('/chat');
      } else {
      // User is not logged in, redirect to login
      router.push('/login');
    }
  }, [router]);

  return null;
}