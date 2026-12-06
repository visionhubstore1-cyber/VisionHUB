import {Route,Routes } from "react-router";
import RegisterPage from "./pages/registerPage.jsx";
import VerifyOtpPage from "./pages/verifyOtpPage.jsx";
import Home from "./pages/Home.jsx"
import Login from "./pages/loginPage.jsx";
import Profile from "./pages/profile.jsx";
import ForgotPassword from "./pages/forgotPassword.jsx";
import VerifyResetOtp from "./pages/verifyResetOtp.jsx";
import ResetPassword from "./pages/resetPassword.jsx";
import PasswordResetSuccess from "./pages/PasswordResetSuccess.jsx";
import Address from "./pages/address.jsx";
import AdminLogin from "./pages/AdminLogin.jsx";
import AdminDashboard from "./pages/AdminDashboard.jsx";
import AdminCustomers from "./pages/AdminCustomers.jsx";
import AdminCustomerDetails from "./pages/adminCustomerDetails.jsx";
import AdminCategory from "./pages/Admincategory.jsx";
import AdminProducts from "./pages/AdminProducts.jsx";
import AdminProductEdit from "./pages/AdminproductEdit.jsx";
import Product from './pages/products.jsx'
import ProductDetails from "./pages/productDetails.jsx";
import Cart from "./pages/cart";
import Wishlist from "./pages/wishlist";
import Checkout from "./pages/checkout.jsx";
import AdminCoupon from "./pages/AdminCoupon.jsx";
import AdminProfile from "./pages/AdminProfile.jsx";
import AdminOffer from "./pages/Adminoffer.jsx";
import OrderSuccess from "./pages/orderSuccess.jsx";
import MyOrders from "./pages/MyOrders.jsx";
import OrderDetails from "./pages/OrderDetails.jsx";
import AdminOrders from "./pages/AdminOrders.jsx";
import AdminOrderDetails from "./pages/AdminOrderDetails.jsx";
import Wallet from "./pages/wallet.jsx";
import OrderFailure from "./pages/OrderFailure";
import AdminReviews from "./pages/AdminReviews.jsx";

import UserLayout from "./components/UserLayout.jsx";
import GuestRoute from "./components/GuestRoute.jsx";
import AdminGuestRoute from "./components/AdminGuestRoute.jsx";

import PageNotFound from "./pages/PageNotFound";

import AdminProtectedRoute from "./components/AdminProtectedRoute";
import AccessDenied from "./pages/AccessDenied";

import UserProtectedRoute from "./components/UserProtectedRoute";

function App(){
  
return (
<Routes>

  <Route element={<UserLayout />}>
      <Route element={<GuestRoute />}>
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/login" element={<Login />} />
      </Route>

      <Route path="/verify-otp" element={<VerifyOtpPage />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/verify-reset-otp" element={<VerifyResetOtp />} />
      <Route path="/reset-password" element={<ResetPassword />} />
      <Route path="/password-reset-success" element={<PasswordResetSuccess />} />

      <Route path="/home" element={<Home />} />
      <Route path="/products" element={<Product />} />
      <Route path="/product/:id" element={<ProductDetails />} />
      <Route path="/cart" element={<Cart />} />
      <Route path="/wishlist" element={<Wishlist />} />

      <Route element={<UserProtectedRoute />}>
          <Route path="/profile" element={<Profile />} />
          <Route path="/address" element={<Address />} />
          <Route path="/checkout" element={<Checkout />} />
          <Route path="/order-success" element={<OrderSuccess />} />
          <Route path="/profile/my-orders" element={<MyOrders />} />
          <Route path="/profile/my-orders/:id" element={<OrderDetails />} />
          <Route path="/profile/my-wallet" element={<Wallet />} />
          <Route path="/order-failure" element={<OrderFailure />} />
      </Route>
  </Route>
  

      <Route element={<AdminGuestRoute />}>
          <Route path="/admin/login" element={<AdminLogin />} />
      </Route>

      <Route path="/access-denied" element={<AccessDenied />} />

      <Route element={<AdminProtectedRoute />}>
          <Route path="/admin/dashboard" element={<AdminDashboard />} />
          <Route path="/admin/customers" element={<AdminCustomers />} />
          <Route path="/admin/customer-details" element={<AdminCustomerDetails />} />
          <Route path="/admin/category" element={<AdminCategory />} />
          <Route path="/admin/products" element={<AdminProducts />} />
          <Route path="/admin/product/:id" element={<AdminProductEdit />} />
          <Route path="/admin/coupon" element={<AdminCoupon />} />
          <Route path="/admin/profile" element={<AdminProfile />} />
          <Route path="/admin/offer" element={<AdminOffer />} />
          <Route path="/admin/orders" element={<AdminOrders />} />
          <Route path="/admin/orders/:id" element={<AdminOrderDetails />} />
          <Route path="/admin/reviews" element={<AdminReviews />} />
      </Route>

      <Route path="*" element={<PageNotFound />} />

  </Routes>
);

}
export default App;