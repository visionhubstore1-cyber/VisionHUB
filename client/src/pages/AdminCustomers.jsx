
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import AdminNavbar from '../components/AdminNavbar';
import AdminHeader from '../components/AdminHeader';
import './AdminCustomers.css';

function AdminCustomers() {
  const navigate=useNavigate();
  const [customers, setCustomers] = useState([]);
  const [totalCustomers, setTotalCustomers] = useState(0);
  const [blockedCustomers, setBlockedCustomers] = useState(0);

  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchCustomers = async () => {
      setLoading(true);
      setError('');

      try {
        const response = await fetch(
          `/api/admin/users?page=${page}&search=${encodeURIComponent(search)}`,
          {
            method: 'GET',
            credentials: 'include',
          }
        );

        const result = await response.json();
        console.log('Customer API data:', result.users);

        if (!response.ok) {
          throw new Error(result.message || 'Failed to load customers.');
        }

        setCustomers(result.users || []);
        setTotalCustomers(result.summary?.totalCustomers || 0);
        setBlockedCustomers(result.summary?.blockedCustomers || 0);
        setTotalPages(result.pagination?.totalPages || 1);

      } catch (error) {
        setError(error.message || 'Something went wrong.');
      } finally {
        setLoading(false);
      }
    };

    fetchCustomers();
  }, [page, search]);

  const handleSearch = (event) => {
    setSearch(event.target.value);
    setPage(1);
  };

  return (
    <div className="admin-layout">

      <AdminNavbar />

      <div className="admin-main">

        <AdminHeader />

        <main className="admin-customers-content">

          <div className="admin-customers-heading">
            <h1>Customer Directory & Management</h1>
          </div>

          <section className="admin-customer-summary">

            <div className="admin-customer-summary-card">
              <p>TOTAL CUSTOMERS</p>
              <h2>{totalCustomers.toLocaleString()}</h2>
            </div>

            <div className="admin-customer-summary-card">
              <p>BLOCKED CUSTOMERS</p>
              <h2>{blockedCustomers.toLocaleString()}</h2>
            </div>

          </section>

          <section className="admin-customer-list">

            <div className="admin-customer-search">
              <input
                type="text"
                placeholder="Search customers by name, email, or phone..."
                value={search}
                onChange={handleSearch}
              />
            </div>

            <div className="admin-customer-table-wrapper">

              <table className="admin-customer-table">

                <thead>
                  <tr>
                    <th>Customer</th>
                    <th>Contact Info</th>
                    <th>Customer ID</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>

                <tbody>

                  {loading ? (
                    <tr>
                      <td colSpan="5">Loading customers...</td>
                    </tr>
                  ) : error ? (
                    <tr>
                      <td colSpan="5">{error}</td>
                    </tr>
                  ) : customers.length === 0 ? (
                    <tr>
                      <td colSpan="5">No customers found.</td>
                    </tr>
                  ) : (
                    customers.map((customer) => (
                      <tr key={customer._id}>

                        <td>{customer.name}</td>

                        <td>
                          <div>{customer.email}</div>
                          <div>{customer.phone || 'No phone number'}</div>
                        </td>

                        <td>{customer._id}</td>

                        <td>
                          {customer.isBlocked ? 'Blocked' : 'Active'}
                        </td>

                        <td>
                          <button
                            type="button"
                            title="View customer"
                            aria-label={`View ${customer.name}`}
                            onClick={() =>
                            navigate('/admin/customer-details', {
                            state: { customer },
                          })
                          }
                          >
                             👁
                          </button>
                        </td>

                      </tr>
                    ))
                  )}

                </tbody>

              </table>

            </div>

            <div className="admin-customer-pagination">

              <button
                type="button"
                onClick={() => setPage((previous) => previous - 1)}
                disabled={page <= 1 || loading}
                aria-label="Previous page"
              >
                ‹
              </button>

              <span>
                Page {page} of {totalPages}
              </span>

              <button
                type="button"
                onClick={() => setPage((previous) => previous + 1)}
                disabled={page >= totalPages || loading}
                aria-label="Next page"
              >
                ›
              </button>

            </div>

          </section>

        </main>

      </div>

    </div>
  );
}

export default AdminCustomers;
