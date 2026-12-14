import { Outlet } from "react-router";
import { ChatbotWidget } from "./ChatbotWidget";
import { Footer } from "./Footer";
import { Header } from "./Header";

export function Layout() {
  return (
    <>
      <Header />
      <main>
        <Outlet />
      </main>
      <Footer />
      <ChatbotWidget />
    </>
  );
}
