import Home from "./Pages/Home";
import { Routes, Route } from "react-router-dom";
import Sign from "./Pages/Sign";
import ProductPage from "./Components/ProductPage";
import { CartProvider } from "./context/CartContext";
import { AuthProvider } from "./context/AuthContext";
import CartDrawer from "./Components/CartDrawer";
import PrivateRoute from "./routes/PrivateRoute";
import AdminPanel from "./Components/AdminPanel";
import Products from "./Pages/Products";
import WhatsAppButton from "./Components/WhatsAppButton";

function App() {
  return (
    <AuthProvider>
      <CartProvider>
        <CartDrawer />
        <WhatsAppButton />
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Sign />} />
          <Route
            path="/admin"
            element={
              <PrivateRoute>
                <AdminPanel />
              </PrivateRoute>
            }
          />
          <Route path="/produtos" element={<Products />} />
          <Route path="/produto/:id" element={<ProductPage />} />
        </Routes>
      </CartProvider>
    </AuthProvider>
  );
}

export default App;
