
import { useEffect, useState, useContext } from "react";
import { useNavigate } from "react-router";
import Navbar from "../components/navbar";
import ProfileNav from "../components/profileNav";
import authContext from "../Context/authContext";
import "./Wallet.css";


function Wallet() {
    const { user, logoutUser } = useContext(authContext);
    const navigate = useNavigate();

    const [walletBalance, setWalletBalance] = useState(0);
    const [transactions, setTransactions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        let cancelled = false;

        const fetchWallet = async () => {
            try {
                setLoading(true);
                setError("");

                const response = await fetch(
                    "http://localhost:5000/api/wallet",
                    {
                        method: "GET",
                        credentials: "include"
                    }
                );

                const data = await response.json();

                if (!response.ok) {
                    throw new Error(data.message || "Failed to fetch wallet");
                }

                if (cancelled) return;

                setWalletBalance(data.walletBalance || 0);
                setTransactions(data.transactions || []);

            } catch (error) {
                if (cancelled) return;
                setError(error.message);
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        };

        fetchWallet();

        return () => {
            cancelled = true;
        };
    }, []);

    const handleLogout = async () => {
        const success = await logoutUser();

        if (success) {
            navigate("/login");
        }
    };

    const formatDate = (date) => {
        if (!date) return "";

        return new Date(date).toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric"
        });
    };

    return (
        <main className="profile-page">
            <Navbar user={user} />

            <div className="profile-container">

                <div className="profile-breadcrumb">
                    Home / Account / <strong>My Wallet</strong>
                </div>

                <div className="profile-heading">
                    <div>
                        <h1>My Wallet</h1>
                        <p>View your wallet balance and transactions</p>
                    </div>

                    <span className="profile-customer-status">
                        ● Verified Customer
                    </span>
                </div>

                <div className="profile-main-layout">

                    <ProfileNav
                        user={user}
                        activeItem="My Wallet"
                        onLogout={handleLogout}
                    />

                    <section className="profile-details">

                        <div className="wallet-balance-card">
                            <div>
                                <p>Available Wallet Balance</p>

                                <h2>
                                    ₹{Number(walletBalance).toFixed(2)}
                                </h2>
                            </div>

                            <div className="wallet-icon">
                                ₹
                            </div>
                        </div>

                        <div className="wallet-transactions-section">

                            <div className="wallet-section-heading">
                                <div>
                                    <h2>Recent Transactions</h2>
                                    <p>Your latest wallet activities</p>
                                </div>
                            </div>

                            {loading ? (
                                <p>Loading wallet details...</p>
                            ) : error ? (
                                <p>{error}</p>
                            ) : transactions.length === 0 ? (
                                <p>No wallet transactions found.</p>
                            ) : (
                                <div className="wallet-transactions-list">

                                    {transactions.map(transaction => (
                                        <div
                                            className="wallet-transaction-card"
                                            key={transaction._id}
                                        >
                                            <div className="wallet-transaction-info">
                                                <div className={`wallet-transaction-type ${transaction.type?.toLowerCase()}`}>
                                                    {transaction.type === "Credit" ? "+" : "−"}
                                                </div>

                                                <div>
                                                    <h3>{transaction.description}</h3>

                                                    <p>
                                                        {formatDate(transaction.createdAt)}
                                                    </p>
                                                </div>
                                            </div>

                                            <strong className={`wallet-transaction-amount ${transaction.type?.toLowerCase()}`}>
                                                {transaction.type === "Credit" ? "+" : "−"}
                                                ₹{Number(transaction.amount).toFixed(2)}
                                            </strong>
                                        </div>
                                    ))}

                                </div>
                            )}

                        </div>

                    </section>
                </div>
            </div>
        </main>
    );
}

export default Wallet;
