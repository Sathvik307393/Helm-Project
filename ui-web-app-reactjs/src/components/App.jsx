import React, { useState, useEffect } from 'react';

// Import local premium assets
import heroImage from '../assets/hero.png';
import nikeImage from '../assets/nike.png';
import adidasImage from '../assets/adidas.png';
import tommyImage from '../assets/tommy.png';
import offerImage from '../assets/offer.png';
import premiumImage from '../assets/premium.png';

const API_GATEWAY_PORT = process.env.API_GATEWAY_PORT || '9999';

// Map external or missing images to stunning Unsplash alternatives
const imageMap = {
  tommy: tommyImage,
  nikeshoe: nikeImage,
  adidas: adidasImage,
  samsung: 'https://images.unsplash.com/photo-1610945415295-d9bbf067e59c?q=80&w=400&auto=format&fit=crop',
  '1': 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?q=80&w=400&auto=format&fit=crop', // iPhone
  '2': 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?q=80&w=400&auto=format&fit=crop', // MacBook
  '3': offerImage,
  default_offer: offerImage,
  default_shoe: premiumImage
};

const App = () => {
  const [response, setResponse] = useState(null)
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(false)
  const [displayData, setDisplayData] = useState({url:''})
  const [details, setDetails] = useState('');
  const [activeTab, setActiveTab] = useState('');
  const [ipLoaded, setIpLoaded] = useState(false);

  const getUserGeolocationDetails = () => {
    fetch("/myip")
      .then(response => response.json())
      .then(data => {
        const ip = data.url || 'localhost';
        const port = data.port || '9999';
        setDetails(ip + ':' + port)
        setIpLoaded(true)
      })
      .catch(err => {
        console.error('Failed to fetch IP:', err);
        setDetails('localhost:9999');
        setIpLoaded(true);
      });
  }

  useEffect(() => {
    getUserGeolocationDetails()
  }, [])

  const updateCart = async (id) => {
    try {
      setLoading(true)
      const res = await fetch('/cart/add/' + id)
      if (!res.ok) throw new Error('Failed to add to cart')
      const json = await res.json()
      alert('Success: ' + (json.data || 'Item added!'))
    } catch (err) {
      setError(err)
    } finally {
      setLoading(false)
    }
  }

  const emptyCart = async () => {
    try {
      setLoading(true)
      const res = await fetch('/cart/deleteall', { method: 'POST' })
      if (!res.ok) throw new Error('Failed to empty cart')
      const json = await res.json()
      alert('Cart: ' + (json.data || 'Success'))
      setResponse({ data: [] }) // Optimistically clear UI
    } catch (err) {
      setError(err)
    } finally {
      setLoading(false)
    }
  }

  const handleApiCall = async (e) => {
    const tabName = e.target.name;
    setActiveTab(tabName);
    
    if (!details) {
      setError({ message: 'Backend IP not loaded yet. Please wait.' });
      return;
    }
    
    let url = '/' + tabName;
    const displayUrl = 'http://' + details + '/' + tabName;
    displayData.url = displayUrl;
    
    try {
      setLoading(true)
      setResponse(null)
      setError(null)
      
      const res = await fetch(url)
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || `HTTP Error ${res.status}: ${res.statusText}`);
      }
      
      const json = await res.json()
      setResponse(json)
    } catch (err) {
      setError(err)
    } finally {
      setLoading(false)
    }
  }

  const getImageUrl = (key, type) => {
    if (imageMap[key]) return imageMap[key];
    return type === 'shoe' ? imageMap.default_shoe : imageMap.default_offer;
  }

  const renderProductGrid = (data, type) => {
    return (
      <div className="product-container">
        <h3 className="section-title">
          {type === 'shoe' ? '👟 Available Shoes' : type === 'offer' ? '🎁 Special Deals' : '💝 Your Wishlist'}
        </h3>
        <div className="items-grid">
          {Object.entries(data).map(([key, value]) => {
            const imgSrc = getImageUrl(key, type);
            return (
              <div key={key} className="premium-card">
                <div className="card-image-wrapper">
                  <img src={imgSrc} alt={value} className="card-image" />
                  {type === 'offer' && <div className="offer-badge">SALE</div>}
                </div>
                <div className="card-content">
                  <h4 className="item-name">{value}</h4>
                  <p className="item-meta">{type === 'wishlist' ? `Priority: ${key}` : `Brand: ${key}`}</p>
                  {type !== 'wishlist' && (
                    <button className="neon-btn " onClick={() => updateCart(key)}>
                      <span>Add to Cart</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  const renderCart = (data) => {
    const cartItems = data.data || [];
    return (
      <div className="cart-container">
        <h3 className="section-title">🛒 Shopping Cart ({cartItems.length} items)</h3>
        {cartItems.length > 0 && (
          <button className="neon-btn danger-btn mb-4" onClick={emptyCart}>
            <span>Empty Cart</span>
          </button>
        )}
        <div className="cart-list">
          {cartItems.length === 0 ? (
            <div className="empty-state">
              <span className="empty-icon">🛍️</span>
              <p>Your cart is empty.</p>
            </div>
          ) : (
            cartItems.map((item) => (
              <div key={item.itemNo} className="cart-item glass-panel">
                <div className="cart-item-number">#{item.itemNo}</div>
                <div className="cart-item-info">
                  <span className="cart-item-name">{item.item}</span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    );
  };

  const renderResponse = () => {
    if (!response) return null;
    if (activeTab.includes('shoe')) return renderProductGrid(response, 'shoe');
    if (activeTab.includes('offer')) return renderProductGrid(response, 'offer');
    if (activeTab === 'wishlist') return renderProductGrid(response, 'wishlist');
    if (activeTab === 'cart') return renderCart(response);
    return <pre className="glass-panel p-4">{JSON.stringify(response, null, 2)}</pre>;
  };

  return (
    <div className="app-wrapper">
      {/* Hero Section */}
      <header className="hero-section" style={{ backgroundImage: `url(${heroImage})` }}>
        <div className="hero-overlay">
          <div className="hero-content">
            <h1 className="main-title">AURA <span className="highlight">COMMERCE</span></h1>
            <p className="subtitle">Microservices Architecture &middot; Config Starter &middot; Sample Calls</p>
          </div>
        </div>
      </header>

      <main className="main-container">
        <div className="nav-container">
          <p className="nav-hint">Select a microservice to view data:</p>
          <div className="nav-buttons">
            <button name="shoe/shoes" onClick={handleApiCall} className={`nav-btn ${activeTab.includes('shoe') ? 'active' : ''}`}>Shoes</button>
            <button name="offer/offers" onClick={handleApiCall} className={`nav-btn ${activeTab.includes('offer') ? 'active' : ''}`}>Offers</button>
            <button name="cart" onClick={handleApiCall} className={`nav-btn ${activeTab === 'cart' ? 'active' : ''}`}>Cart</button>
            <button name="wishlist" onClick={handleApiCall} className={`nav-btn ${activeTab === 'wishlist' ? 'active' : ''}`}>Wishlist</button>
          </div>
        </div>

        <div className="status-monitor">
          {loading && <div className="loader"></div>}
          
          {(response || error) && (
            <div className="connection-info">
              <div className="pulse-dot"></div>
              <span>API Gateway Status: Connected to <a href={displayData.url} className="endpoint-link" target="_blank" rel="noreferrer">{displayData.url}</a></span>
            </div>
          )}
          
          {error && (
            <div className="error-panel glass-panel">
              <h4>⚠️ Service Disconnected</h4>
              <p className="error-msg">{error.message || JSON.stringify(error)}</p>
              <p className="error-hint">This microservice might be down or scaling.</p>
            </div>
          )}
        </div>

        <div className="content-area">
          {renderResponse()}
        </div>
      </main>

      {/* Global CSS Inject */}
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;600;800&display=swap');

        * { margin: 0; padding: 0; box-sizing: border-box; }
        
        body {
          background-color: #050510;
          color: #ffffff;
          font-family: 'Outfit', sans-serif;
          overflow-x: hidden;
        }

        .app-wrapper {
          min-height: 100vh;
          display: flex;
          flex-direction: column;
        }

        /* Hero */
        .hero-section {
          height: 40vh;
          min-height: 300px;
          background-size: cover;
          background-position: center;
          position: relative;
        }
        
        .hero-overlay {
          position: absolute;
          inset: 0;
          background: linear-gradient(to top, #050510 0%, rgba(5,5,16,0.3) 100%);
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .hero-content {
          text-align: center;
          z-index: 2;
        }

        .main-title {
          font-size: 4rem;
          font-weight: 800;
          letter-spacing: 4px;
          margin-bottom: 10px;
          text-shadow: 0 0 20px rgba(0, 242, 254, 0.4);
        }

        .highlight {
          background: linear-gradient(to right, #00f2fe, #4facfe);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
        }

        .subtitle {
          font-size: 1.1rem;
          font-weight: 300;
          opacity: 0.8;
          letter-spacing: 1px;
        }

        /* Layout */
        .main-container {
          max-width: 1200px;
          margin: -50px auto 50px;
          padding: 0 20px;
          width: 100%;
          position: relative;
          z-index: 10;
        }

        .nav-container {
          background: rgba(25, 25, 35, 0.6);
          backdrop-filter: blur(12px);
          border: 1px solid rgba(255, 255, 255, 0.1);
          border-radius: 20px;
          padding: 30px;
          text-align: center;
          box-shadow: 0 20px 40px rgba(0,0,0,0.5);
          margin-bottom: 40px;
        }

        .nav-hint {
          margin-bottom: 20px;
          font-weight: 300;
          color: #a0a0b0;
        }

        .nav-buttons {
          display: flex;
          justify-content: center;
          flex-wrap: wrap;
          gap: 15px;
        }

        .nav-btn {
          background: transparent;
          color: #fff;
          border: 1px solid rgba(255, 255, 255, 0.2);
          padding: 12px 30px;
          border-radius: 30px;
          font-size: 1rem;
          font-family: 'Outfit', sans-serif;
          cursor: pointer;
          transition: all 0.3s ease;
        }

        .nav-btn:hover {
          border-color: #00f2fe;
          box-shadow: 0 0 15px rgba(0, 242, 254, 0.3);
        }

        .nav-btn.active {
          background: linear-gradient(135deg, #00f2fe 0%, #4facfe 100%);
          border-color: transparent;
          font-weight: 600;
          box-shadow: 0 0 20px rgba(0, 242, 254, 0.4);
        }

        /* Status */
        .connection-info {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 10px;
          margin-bottom: 30px;
          color: #a0a0b0;
          font-size: 0.9rem;
        }

        .pulse-dot {
          width: 8px;
          height: 8px;
          background-color: #00f2fe;
          border-radius: 50%;
          box-shadow: 0 0 10px #00f2fe;
          animation: pulse 1.5s infinite;
        }

        @keyframes pulse {
          0% { box-shadow: 0 0 0 0 rgba(0, 242, 254, 0.7); }
          70% { box-shadow: 0 0 0 10px rgba(0, 242, 254, 0); }
          100% { box-shadow: 0 0 0 0 rgba(0, 242, 254, 0); }
        }

        .endpoint-link {
          color: #00f2fe;
          text-decoration: none;
        }

        .endpoint-link:hover { text-decoration: underline; }

        .loader {
          border: 3px solid rgba(255,255,255,0.1);
          border-top: 3px solid #00f2fe;
          border-radius: 50%;
          width: 40px;
          height: 40px;
          animation: spin 1s linear infinite;
          margin: 0 auto 30px;
        }

        @keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }

        /* Error Panel */
        .glass-panel {
          background: rgba(255, 255, 255, 0.03);
          backdrop-filter: blur(10px);
          border: 1px solid rgba(255, 255, 255, 0.05);
          border-radius: 16px;
        }

        .error-panel {
          padding: 25px;
          text-align: center;
          border-left: 4px solid #ff4b4b;
          max-width: 600px;
          margin: 0 auto;
        }

        .error-panel h4 { color: #ff4b4b; margin-bottom: 10px; font-size: 1.2rem; }
        .error-msg { font-family: monospace; color: #ff9999; margin-bottom: 10px; background: rgba(0,0,0,0.3); padding: 5px; border-radius: 4px; }
        .error-hint { color: #888; font-size: 0.9rem; }

        /* Product Grid */
        .section-title {
          font-size: 2rem;
          font-weight: 600;
          margin-bottom: 30px;
          text-align: center;
        }

        .items-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
          gap: 30px;
        }

        .premium-card {
          background: rgba(25, 25, 35, 0.6);
          border: 1px solid rgba(255, 255, 255, 0.08);
          border-radius: 20px;
          overflow: hidden;
          transition: transform 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275), box-shadow 0.4s ease;
        }

        .premium-card:hover {
          transform: translateY(-10px);
          box-shadow: 0 15px 30px rgba(0,0,0,0.6), 0 0 20px rgba(0, 242, 254, 0.1);
          border-color: rgba(255, 255, 255, 0.2);
        }

        .card-image-wrapper {
          width: 100%;
          height: 250px;
          position: relative;
          overflow: hidden;
          background: #101018;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .card-image {
          width: 100%;
          height: 100%;
          object-fit: cover;
          transition: transform 0.5s ease;
        }

        .premium-card:hover .card-image {
          transform: scale(1.05);
        }

        .offer-badge {
          position: absolute;
          top: 15px;
          left: 15px;
          background: linear-gradient(135deg, #f093fb, #f5576c);
          color: white;
          padding: 5px 12px;
          border-radius: 20px;
          font-size: 0.8rem;
          font-weight: bold;
          letter-spacing: 1px;
          box-shadow: 0 4px 10px rgba(245, 87, 108, 0.4);
        }

        .card-content {
          padding: 25px;
        }

        .item-name {
          font-size: 1.2rem;
          font-weight: 600;
          margin-bottom: 8px;
        }

        .item-meta {
          color: #a0a0b0;
          font-size: 0.9rem;
          margin-bottom: 20px;
        }

        .neon-btn {
          width: 100%;
          padding: 12px;
          border: none;
          background: rgba(0, 242, 254, 0.1);
          color: #00f2fe;
          font-family: 'Outfit', sans-serif;
          font-size: 1rem;
          font-weight: 600;
          border-radius: 12px;
          cursor: pointer;
          position: relative;
          overflow: hidden;
          transition: all 0.3s ease;
        }

        .neon-btn::before {
          content: '';
          position: absolute;
          top: 0; left: 0; right: 0; bottom: 0;
          background: linear-gradient(135deg, #00f2fe 0%, #4facfe 100%);
          opacity: 0;
          transition: opacity 0.3s ease;
          z-index: 1;
        }

        .neon-btn span { position: relative; z-index: 2; }
        .neon-btn:hover { color: #fff; box-shadow: 0 0 15px rgba(0, 242, 254, 0.4); transform: translateY(-2px); }
        .neon-btn:hover::before { opacity: 1; }

        .neon-btn.danger-btn { background: rgba(255, 75, 75, 0.1); color: #ff4b4b; width: auto; padding: 10px 25px; }
        .neon-btn.danger-btn::before { background: linear-gradient(135deg, #ff4b4b, #ff9999); }
        .neon-btn.danger-btn:hover { color: #fff; box-shadow: 0 0 15px rgba(255, 75, 75, 0.4); }

        /* Cart specific */
        .cart-container { max-width: 800px; margin: 0 auto; text-align: center; }
        .cart-list { display: flex; flex-direction: column; gap: 15px; text-align: left; }
        .cart-item { display: flex; align-items: center; padding: 20px; transition: transform 0.2s; }
        .cart-item:hover { transform: translateX(5px); background: rgba(255,255,255,0.06); }
        .cart-item-number { background: linear-gradient(135deg, #00f2fe, #4facfe); width: 40px; height: 40px; border-radius: 8px; display: flex; align-items: center; justify-content: center; font-weight: bold; margin-right: 20px; font-size: 1.1rem; box-shadow: 0 4px 10px rgba(0,242,254,0.3); }
        .cart-item-name { font-size: 1.2rem; font-weight: 600; }
        
        .empty-state { padding: 50px 0; text-align: center; color: #a0a0b0; }
        .empty-icon { font-size: 4rem; display: block; margin-bottom: 15px; opacity: 0.5; }

        .mb-4 { margin-bottom: 1.5rem; }
        .p-4 { padding: 1.5rem; }

        /* Mobile Adjustments */
        @media (max-width: 768px) {
          .main-title { font-size: 2.5rem; }
          .nav-buttons { flex-direction: column; }
          .nav-btn { width: 100%; }
          .items-grid { grid-template-columns: 1fr; }
        }
      `}</style>
    </div>
  )
}

export default App
