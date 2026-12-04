
import { Link } from 'react-router';
import './Home.css';
import Navbar from '../components/navbar';
import { useContext, useEffect, useState } from 'react';
import authContext from '../Context/authContext';

function HomePage() {
  const { user, refreshUser } = useContext(authContext);

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);

  useEffect(() => {
    const fetchHomeProducts = async () => {
      try {
        const params = new URLSearchParams();

        params.append("sort", "latest");
        params.append("page", "1");
        params.append("limit", "4");

        const response = await fetch(
          `http://localhost:5000/api/products?${params.toString()}`,
          {
            credentials: "include"
          }
        );

        const data = await response.json();

        if (response.ok) {
          setProducts(data.products || []);
        }
      } catch (error) {
        console.error("Home products fetch error:", error);
      }
    };

    fetchHomeProducts();
  }, []);

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const response = await fetch(
          "http://localhost:5000/api/category"
        );

        const data = await response.json();

        if (response.ok) {
          setCategories(data.categories || data);
        }
      } catch (error) {
        console.error("Home categories fetch error:", error);
      }
    };

    fetchCategories();
  }, []);

  const categoryImages = [
        "/images/Cooling glass-category.jpg",
        "/images/Computer Glass-category.jpg",
        "/images/Sunglass-category.webp"
    ];

  return (
    <main className="home-page">

      <Navbar user={user} />

      <section className="home-hero">

        <div className="home-hero-copy">
          <p className="home-eyebrow">● &nbsp; CURATED OPTICAL COLLECTION</p>

          <h1>
            Precision Optics.
            <span>Handcrafted Frames.</span>
          </h1>

          <p className="home-hero-description">
            Discover our curated selection of precision-engineered optical
            frames, handcrafted Italian acetates, and featherweight titanium
            essentials designed for effortless daily clarity.
          </p>

          <Link className="home-shop-button" to="/products">
            <span aria-hidden="true">→</span>
            Shop Now
          </Link>
        </div>
      </section>

      <section className="home-categories">
        <p className="home-section-label">LENS CATEGORIES</p>
        <h2>Shop by Lens Type</h2>

        <div className="home-category-grid">
          {categories.map((category, index) => (
              <Link
                  className="home-category-card"
                  to={`/products?categoryId=${category._id}`}
                  key={category._id}
              >
                  <img
                      src={categoryImages[index]}
                      alt={category.name}
                      className="home-category-image"
                  />

                  <div className="home-category-content">
                      <h3>{category.name}</h3>
                      <span>Explore collection →</span>
                  </div>
              </Link>
          ))}
        </div>
      </section>

      <section className="home-products">
        <div className="home-products-heading">
          <div>
            <p className="home-section-label">FRESH PICKS FOR YOU</p>
            <h2>Bestselling Optical Frames</h2>
          </div>

          <Link to="/products">View All Eyewear →</Link>
        </div>

        <div className="home-product-grid">
          {products.map((product) => {
            const activeVariants = product.variants.filter(
              (variant) => variant.isActive && variant.stock > 0
            );

            if (activeVariants.length === 0) return null;

            const lowestVariant = activeVariants.reduce((lowest, current) =>
              (current.finalPrice ?? current.price) <
              (lowest.finalPrice ?? lowest.price)
                ? current
                : lowest
            );

            const finalPrice =
              lowestVariant.finalPrice ?? lowestVariant.price;

            const hasOffer = lowestVariant.discountPercentage > 0;

            return (
              <article className="home-product-card" key={product._id}>
                <Link
                  to={`/product/${product._id}`}
                  className="home-product-image-link"
                >
                  <div className="home-product-photo">
                    <span className="home-product-tag">IN STOCK</span>

                    {product.images?.length > 0 ? (
                        <img
                            src={
                                product.images[0].startsWith("http")
                                    ? product.images[0]
                                    : `http://localhost:5000/${product.images[0]}`
                            }
                            alt={product.name}
                        />
                    ) : (
                        <span className="home-photo-placeholder">
                            No Image Available
                        </span>
                    )}
                  </div>
                </Link>

                <div className="home-product-info">
                  <p className="home-product-fit">
                    {hasOffer
                      ? `${lowestVariant.discountPercentage}% OFF`
                      : "Available Now"}
                  </p>

                  <h3>{product.name}</h3>

                  <p className="home-product-description">
                    {product.description}
                  </p>

                  <div className="home-product-bottom">
                    <div className="home-product-price">
                      <strong>₹{finalPrice}</strong>

                      {hasOffer && (
                        <del>₹{lowestVariant.price}</del>
                      )}
                    </div>

                    <Link
                      to={`/product/${product._id}`}
                      className="home-add-link"
                    >
                      View
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

    </main>
  );
}

export default HomePage;
