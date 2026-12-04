
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import AdminNavbar from '../components/AdminNavbar';
import AdminHeader from '../components/AdminHeader';
import './AdminDashboard.css';

const API_URL = 'http://localhost:5000/api/admin';

const formatCurrency = (amount) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0
  }).format(amount || 0);

const getDateKey = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
};

const getISOWeekKey = (date) => {
  const utcDate = new Date(Date.UTC(
    date.getFullYear(),
    date.getMonth(),
    date.getDate()
  ));

  const day = utcDate.getUTCDay() || 7;
  utcDate.setUTCDate(utcDate.getUTCDate() + 4 - day);

  const yearStart = new Date(Date.UTC(
    utcDate.getUTCFullYear(), 0, 1
  ));

  const week = Math.ceil(
    (((utcDate - yearStart) / 86400000) + 1) / 7
  );

  return `${utcDate.getUTCFullYear()}-W${String(week).padStart(2, '0')}`;
};

function AdminDashboard() {
  const navigate = useNavigate();

  const [summary, setSummary] = useState({
    totalOrders: 0,
    totalRevenue: 0,
    totalProducts: 0,
    totalCustomers: 0
  });

  const [recentOrders, setRecentOrders] = useState([]);
  const [lowStockItems, setLowStockItems] = useState([]);
  const [sales, setSales] = useState([]);

  const [period, setPeriod] = useState('daily');
  const [loading, setLoading] = useState(true);
  const [salesLoading, setSalesLoading] = useState(true);
  const [error, setError] = useState('');
  const [salesError, setSalesError] = useState('');

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        setLoading(true);
        setError('');

        const [
          summaryResponse,
          ordersResponse,
          stockResponse
        ] = await Promise.all([
          fetch(`${API_URL}/dashboard/summary`, {
            credentials: 'include'
          }),
          fetch(`${API_URL}/dashboard/recent-orders`, {
            credentials: 'include'
          }),
          fetch(`${API_URL}/dashboard/low-stock`, {
            credentials: 'include'
          })
        ]);

        const [
          summaryData,
          ordersData,
          stockData
        ] = await Promise.all([
          summaryResponse.json(),
          ordersResponse.json(),
          stockResponse.json()
        ]);

        if (
          !summaryResponse.ok ||
          !ordersResponse.ok ||
          !stockResponse.ok
        ) {
          throw new Error(
            summaryData.message ||
            ordersData.message ||
            stockData.message ||
            'Unable to load dashboard data'
          );
        }

        setSummary(summaryData.summary);
        setRecentOrders(ordersData.orders || []);
        setLowStockItems(stockData.lowStockItems || []);

      } catch (error) {
        setError(error.message || 'Something went wrong');
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  useEffect(() => {
    const fetchSales = async () => {
      try {
        setSalesLoading(true);
        setSalesError('');

        const response = await fetch(
          `${API_URL}/dashboard/sales?period=${period}`,
          {
            credentials: 'include'
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || 'Unable to load sales data');
        }

        setSales(data.sales || []);

      } catch (error) {
        setSalesError(error.message || 'Unable to load sales');
      } finally {
        setSalesLoading(false);
      }
    };

    fetchSales();
  }, [period]);

  const salesChartData = (() => {
    const today = new Date();
    const dataMap = new Map(
      sales.map(item => [item._id, item.totalSales])
    );

    if (period === 'daily') {
      return Array.from({ length: 7 }, (_, index) => {
        const date = new Date(today);
        date.setHours(0, 0, 0, 0);
        date.setDate(date.getDate() - (6 - index));

        return {
          label: date.toLocaleDateString('en-IN', {
            day: 'numeric',
            month: 'short'
          }),
          amount: dataMap.get(getDateKey(date)) || 0
        };
      });
    }

    const currentWeek = new Date(today);
    currentWeek.setHours(0, 0, 0, 0);

    const day = currentWeek.getDay();
    const difference = day === 0 ? 6 : day - 1;

    currentWeek.setDate(currentWeek.getDate() - difference);

    return Array.from({ length: 4 }, (_, index) => {
      const weekStart = new Date(currentWeek);
      weekStart.setDate(weekStart.getDate() - (3 - index) * 7);

      const weekEnd = new Date(weekStart);
      weekEnd.setDate(weekEnd.getDate() + 6);

      return {
        label: `${weekStart.getDate()} ${weekStart.toLocaleDateString(
          'en-IN',
          { month: 'short' }
        )}`,
        amount: dataMap.get(getISOWeekKey(weekStart)) || 0
      };
    });
  })();

  const maxSales = Math.max(
    ...salesChartData.map(item => item.amount),
    1
  );

  const outOfStockCount = lowStockItems.filter(
    item => item.stock === 0
  ).length;

  const lowStockCount = lowStockItems.filter(
    item => item.stock > 0
  ).length;

  const summaryCards = [
    {
      title: 'TOTAL ORDERS',
      value: summary.totalOrders,
      description: 'All orders'
    },
    {
      title: 'TOTAL REVENUE',
      value: formatCurrency(summary.totalRevenue),
      description: 'Net paid revenue'
    },
    {
      title: 'TOTAL PRODUCTS',
      value: summary.totalProducts,
      description: 'Available product records'
    },
    {
      title: 'TOTAL CUSTOMERS',
      value: summary.totalCustomers,
      description: 'Registered customers'
    }
  ];

  return (
    <div className="admin-layout">
      <AdminNavbar />

      <div className="admin-main">
        <AdminHeader />

        <main className="admin-dashboard-content">

          <div className="admin-dashboard-heading">
            <div>
              <h1>Admin Dashboard</h1>
              <p>Overview of your store performance</p>
            </div>

            <span>
              <span className="live-dot"></span>
              LIVE SYNC ACTIVE
            </span>
          </div>

          {error && (
            <div className="admin-dashboard-error">
              {error}
            </div>
          )}

          <section className="admin-summary-grid">
            {summaryCards.map((card) => (
              <div className="admin-summary-card" key={card.title}>
                <p>{card.title}</p>

                <h2>
                  {loading ? '...' : card.value}
                </h2>

                <span>{card.description}</span>
              </div>
            ))}
          </section>

          <section className="admin-dashboard-panel admin-sales-panel">
            <div className="admin-panel-heading">
              <div>
                <h2>Sales Overview</h2>
                <p>Track your store sales performance</p>
              </div>

              <div className="admin-sales-toggle">
                <button
                  type="button"
                  className={period === 'daily' ? 'active' : ''}
                  onClick={() => setPeriod('daily')}
                >
                  Daily
                </button>

                <button
                  type="button"
                  className={period === 'weekly' ? 'active' : ''}
                  onClick={() => setPeriod('weekly')}
                >
                  Weekly
                </button>
              </div>
            </div>

            {salesLoading ? (
              <p className="admin-dashboard-message">
                Loading sales...
              </p>
            ) : salesError ? (
              <p className="admin-dashboard-error">
                {salesError}
              </p>
            ) : (
              <div className="admin-sales-chart">
                {salesChartData.map((item, index) => (
                  <div className="admin-sales-bar-item" key={index}>
                    <span className="admin-sales-amount">
                      {item.amount > 0
                        ? formatCurrency(item.amount)
                        : ''}
                    </span>

                    <div className="admin-sales-bar-wrapper">
                      <div
                        className="admin-sales-bar"
                        style={{
                          height: `${(item.amount / maxSales) * 100}%`
                        }}
                      />
                    </div>

                    <span className="admin-sales-label">
                      {item.label}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="admin-dashboard-grid">

            <div className="admin-dashboard-panel">
              <div className="admin-panel-heading">
                <div>
                  <h2>Recent Orders</h2>
                  <p>Latest 5 customer orders</p>
                </div>

                <button
                  type="button"
                  onClick={() => navigate('/admin/orders')}
                >
                  View All
                </button>
              </div>

              {loading ? (
                <p className="admin-dashboard-message">
                  Loading orders...
                </p>
              ) : recentOrders.length === 0 ? (
                <p className="admin-dashboard-message">
                  No orders found
                </p>
              ) : (
                <div className="admin-table-wrapper">
                  <table className="admin-orders-table">
                    <thead>
                      <tr>
                        <th>Order ID</th>
                        <th>Customer</th>
                        <th>Amount</th>
                        <th>Status</th>
                        <th>Action</th>
                      </tr>
                    </thead>

                    <tbody>
                      {recentOrders.map((order) => (
                        <tr key={order._id}>
                          <td>
                            #{order._id.slice(-6).toUpperCase()}
                          </td>

                          <td>
                            {order.userId?.name ||
                              order.userId?.fullName ||
                              order.userId?.email ||
                              'Customer'}
                          </td>

                          <td>
                            {formatCurrency(order.totalAmount)}
                          </td>

                          <td>
                            <span className="admin-order-status">
                              {order.orderStatus}
                            </span>
                          </td>

                          <td>
                            <button
                              type="button"
                              onClick={() => navigate('/admin/orders')}
                            >
                              View
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="admin-dashboard-panel">
              <div className="admin-panel-heading">
                <div>
                  <h2>Stock Watch</h2>
                  <p>Products that need attention</p>
                </div>

                <span className="admin-stock-count">
                  {loading ? '...' : lowStockItems.length} Items
                </span>
              </div>

              <div className="admin-stock-summary">
                <div>
                  <strong>{loading ? '...' : outOfStockCount}</strong>
                  <span>Out of Stock</span>
                </div>

                <div>
                  <strong>{loading ? '...' : lowStockCount}</strong>
                  <span>Low Stock</span>
                </div>
              </div>

              {loading ? (
                <p className="admin-dashboard-message">
                  Loading stock...
                </p>
              ) : lowStockItems.length === 0 ? (
                <p className="admin-dashboard-message">
                  All products have sufficient stock
                </p>
              ) : (
                <div className="admin-stock-list">
                  {lowStockItems.map((item) => (
                    <div
                      className="admin-stock-item"
                      key={item.variantId}
                    >
                      <div>
                        <h3>{item.productName}</h3>
                        <p>
                          {item.size} · SKU: {item.sku}
                        </p>
                        <span
                          className={
                            item.stock === 0
                              ? 'admin-stock-out'
                              : 'admin-stock-low'
                          }
                        >
                          {item.status}
                        </span>
                      </div>

                      <strong>{item.stock} left</strong>
                    </div>
                  ))}
                </div>
              )}

              <button
                className="admin-manage-stock"
                type="button"
                onClick={() => navigate('/admin/products')}
              >
                Manage Products
              </button>
            </div>

          </section>

          <section className="admin-dashboard-quick-actions">
            <h2>Quick Actions</h2>

            <div>
              <button
                type="button"
                onClick={() => navigate('/admin/orders')}
              >
                Manage Orders
              </button>

              <button
                type="button"
                onClick={() => navigate('/admin/products')}
              >
                Manage Products
              </button>

              <button
                type="button"
                onClick={() => navigate('/admin/users')}
              >
                Manage Users
              </button>
            </div>
          </section>

        </main>
      </div>
    </div>
  );
}

export default AdminDashboard;
