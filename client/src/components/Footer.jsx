
import { Link } from 'react-router';
import './Footer.css';

function Footer() {
  return (
    <footer className="site-footer">
      <div className="footer-container">
        <div className="footer-brand">
          <h2>VisionHUB</h2>
          <p>
            Discover your perfect vision with our stylish collection
            of sunglasses and blue light glasses.
          </p>
        </div>

        <div className="footer-links">
          <h3>Quick Links</h3>
          <Link to="/home">Home</Link>
          <Link to="/products">Products</Link>
          <Link to="/wishlist">Wishlist</Link>
          <Link to="/cart">Cart</Link>
        </div>

        <div className="footer-links">
          <h3>Customer Support</h3>
          <Link to="/profile">My Account</Link>
          <Link to="/profile/my-orders">My Orders</Link>
          <Link to="/address">My Addresses</Link>
        </div>

        <div className="footer-contact">
          <h3>Contact Us</h3>
          <p>Email: visionhubstore1@gmail.com</p>
          <p>India</p>
        </div>
      </div>

      <div className="footer-bottom">
        <p>© {new Date().getFullYear()} VisionHUB. All rights reserved.</p>
      </div>
    </footer>
  );
}

export default Footer;

