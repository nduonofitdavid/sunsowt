import { lazy, Suspense } from "react";
import { Route, Routes, useLocation } from "react-router-dom";
import Nav from "./components/nav.component";
import Home from "./pages/home.page";
import Events from "./pages/events.page";
import Event from "./pages/event.page";
import Collaborate from "./pages/collaborate.page";
import About from "./pages/about.page";
import Contact from "./pages/contact.page";
import NotFound from "./pages/notfound.page";
import Footer from "./components/footer.component";
import ScrollToTop from "./components/scrolltotop.component";
import { RequireAccount, RequireAdmin } from "./contexts/auth.context";
import AccountPage from "./pages/account.page";
import AuthPage from "./pages/auth.page";
import TicketPage from "./pages/ticket.page";
import OrderPage from "./pages/order.page";
import TicketClaimPage from "./pages/ticketclaim.page";
import LiveEventPage from "./pages/liveevent.page";
import PaymentPage from "./pages/payment.page";
import CheckInPage from "./pages/checkin.page";
import PasswordRecoveryPage from "./pages/password-recovery.page";

const AdminDashboard = lazy(() => import("./pages/admin/dashboard.page"));

const App = () => {
  const { pathname, hash } = useLocation();
  const routePath = pathname.toLowerCase();
  const isAdmin = routePath === "/admin" || routePath.startsWith("/admin/");
  const Content = isAdmin ? "div" : "main";
  return (
    <div className="flex min-h-screen flex-col bg-canvas text-foreground">
      <a
        href="#main-content"
        className="fixed top-3 left-5 z-[100] -translate-y-24 rounded-full bg-ink px-6 py-3 font-display text-sm text-white focus:translate-y-0"
      >
        Skip to content
      </a>
      {!isAdmin && <Nav />}
      <ScrollToTop />
      <Content
        id="main-content"
        tabIndex={-1}
        className={`flex-1 focus:outline-none ${isAdmin ? "" : "pt-20"}`}
      >
        <Routes>
          <Route
            path="/admin/*"
            element={
              <RequireAdmin>
                <Suspense
                  fallback={
                    <p className="page-shell section-space" role="status">
                      Opening Sunsowt operations…
                    </p>
                  }
                >
                  <AdminDashboard />
                </Suspense>
              </RequireAdmin>
            }
          />
          <Route path="/" element={<Home />} />
          <Route path="/events" element={<Events />} />
          <Route path="/events/live/:id" element={<LiveEventPage />} />
          <Route path="/events/:id/photos" element={<Event />} />
          <Route path="/events/:id" element={<LiveEventPage />} />
          <Route path="/tickets/claim" element={<TicketClaimPage key={hash} />} />
          <Route
            path="/tickets/verify/:id"
            element={
              <RequireAdmin>
                <CheckInPage />
              </RequireAdmin>
            }
          />
          <Route path="/auth/login" element={<AuthPage />} />
          <Route path="/auth/sign-up" element={<AuthPage signup />} />
          <Route
            path="/auth/forgot-password"
            element={<PasswordRecoveryPage key="forgot" />}
          />
          <Route
            path="/auth/password-reset"
            element={<PasswordRecoveryPage key="reset" />}
          />
          <Route
            path="/auth/reset-password"
            element={<PasswordRecoveryPage key="reset-alias" />}
          />
          <Route
            path="/auth/password-setup"
            element={<PasswordRecoveryPage key="setup" />}
          />
          <Route
            path="/account"
            element={
              <RequireAccount>
                <AccountPage />
              </RequireAccount>
            }
          />
          <Route
            path="/account/orders/:id"
            element={
              <RequireAccount>
                <OrderPage />
              </RequireAccount>
            }
          />
          <Route
            path="/account/tickets/:id"
            element={
              <RequireAccount>
                <TicketPage />
              </RequireAccount>
            }
          />
          <Route
            path="/tickets/:id"
            element={
              <RequireAccount>
                <TicketPage />
              </RequireAccount>
            }
          />
          <Route
            path="/payment/verify"
            element={
              <RequireAccount>
                <PaymentPage />
              </RequireAccount>
            }
          />
          <Route path="/about" element={<About />} />
          <Route path="/collaborate" element={<Collaborate />} />
          <Route path="/contact-us" element={<Contact />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Content>
      {!isAdmin && <Footer />}
    </div>
  );
};
export default App;
