import { Route, Routes } from "react-router-dom";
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
import { RequireAccount } from "./contexts/auth.context";
import AccountPage from "./pages/account.page";
import AuthPage from "./pages/auth.page";
import TicketPage from "./pages/ticket.page";
import LiveEventPage from "./pages/liveevent.page";
import PaymentPage from "./pages/payment.page";
import CheckInPage from "./pages/checkin.page";

const App = () => (
  <div className="flex min-h-screen flex-col bg-cream">
    <a
      href="#main-content"
      className="fixed top-3 left-5 z-[100] -translate-y-24 rounded-full bg-ink px-6 py-3 font-display text-sm text-white focus:translate-y-0"
    >
      Skip to content
    </a>
    <Nav />
    <ScrollToTop />
    <main
      id="main-content"
      tabIndex={-1}
      className="flex-1 pt-20 focus:outline-none"
    >
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/events" element={<Events />} />
        <Route path="/events/live/:id" element={<LiveEventPage />} />
        <Route path="/events/:id" element={<Event />} />
        <Route
          path="/tickets/verify/:id"
          element={
            <RequireAccount>
              <CheckInPage />
            </RequireAccount>
          }
        />
        <Route path="/auth/login" element={<AuthPage />} />
        <Route path="/auth/sign-up" element={<AuthPage signup />} />
        <Route
          path="/account"
          element={
            <RequireAccount>
              <AccountPage />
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
    </main>
    <Footer />
  </div>
);
export default App;
