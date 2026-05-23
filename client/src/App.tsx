import { Route, Routes } from "react-router-dom";
import Nav from "./components/nav.component";
import Home from "./pages/home.page";
import Events from "./pages/events.page";
import Event from "./pages/event.page";
import Collaborate from "./pages/collaborate.page";
import About from "./pages/about.page";
import Contact from "./pages/contact.page";
import Footer from "./components/footer.component";
import ScrollToTop from "./components/scrolltotop.component";
import { Toaster } from "react-hot-toast";

const App = () => {
  return (
    <div className="min-h-screen flex flex-col bg-black">
      <Toaster
        toastOptions={{
          style: {
            marginTop: "40px",
            background: "rgba(255, 255, 255, 0.12)",
            backdropFilter: "blur(10px)",
            WebkitBackdropFilter: "blur(10px)",
            border: "1px solid rgba(255, 255, 255, 0.18)",
            color: "#fff",
            borderRadius: "16px",
            padding: "12px",
            boxShadow: "0 8px 32px rgba(0, 0, 0, 0.2)",
          },
        }}
      />
      <Nav />
      <ScrollToTop />

      {/* This grows to fill space */}
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/events" element={<Events />} />
          <Route path="/events/:id" element={<Event />} />
          <Route path="/about" element={<About />} />
          <Route path="/collaborate" element={<Collaborate />} />
          <Route path="/contact-us" element={<Contact />} />
        </Routes>
      </main>

      <Footer />
    </div>
  );
};

export default App;
