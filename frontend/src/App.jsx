
import React, { useState, useEffect } from "react";
import axios from "axios";
import "./App.css";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "/api"
});

api.interceptors.request.use(config => {
  const token = localStorage.getItem("productToken");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

const specs = {
  products: ["sku", "name", "category", "supplier", "price", "cost", "reorderLevel"],
  categories: ["name", "description"],
  suppliers: ["name", "email", "phone", "address"],
  users: ["username", "email", "password", "role"],
  stock: ["product", "type", "quantity", "note"]
};

const labels = {
  sku: "SKU",
  name: "Name",
  category: "Category",
  supplier: "Supplier",
  price: "Selling Price",
  cost: "Cost Price",
  reorderLevel: "Low Stock Level",
  email: "Email Address",
  phone: "Phone Number",
  address: "Address",
  description: "Description",
  username: "Username",
  password: "Password",
  role: "Role",
  product: "Product",
  type: "Transaction Type",
  quantity: "Quantity",
  note: "Note"
};

const navigation = [
  { key: "dashboard", label: "Dashboard", icon: "▦" },
  { key: "products", label: "Products", icon: "◇" },
  { key: "categories", label: "Categories", icon: "▤" },
  { key: "suppliers", label: "Suppliers", icon: "♙" },
  { key: "stock", label: "Inventory", icon: "▣" },
  { key: "users", label: "Create User", icon: "♧", admin: true }
];

export default function App() {
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("productUser"));
    } catch {
      return null;
    }
  });

  const [login, setLogin] = useState({ email: "", password: "" });
  const [page, setPage] = useState("dashboard");
  const [data, setData] = useState({
    products: [],
    categories: [],
    suppliers: [],
    stock: []
  });

  const [report, setReport] = useState(null);
  const [form, setForm] = useState({});
  const [edit, setEdit] = useState(null);
  const [msg, setMsg] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("");

  const manager = ["admin", "manager"].includes(user?.role);
  const admin = user?.role === "admin";

  const logout = () => {
    localStorage.removeItem("productToken");
    localStorage.removeItem("productUser");
    setUser(null);
    setPage("dashboard");
    setData({
      products: [],
      categories: [],
      suppliers: [],
      stock: []
    });
    setReport(null);
  };

  const fail = error => {
    if (error.response?.status === 401) {
      logout();
      return;
    }
    setMsg(error.response?.data?.message || error.message || "Something went wrong");
  };

  const load = async () => {
    try {
      const results = await Promise.all(
        ["products", "categories", "suppliers", "stock", "dashboard"]
          .map(key => api.get("/" + key))
      );

      setData({
        products: results[0].data,
        categories: results[1].data,
        suppliers: results[2].data,
        stock: results[3].data
      });

      setReport(results[4].data);
    } catch (error) {
      fail(error);
    }
  };

  useEffect(() => {
    if (user) load();
  }, [user]);

  const sign = async event => {
    event.preventDefault();

    try {
      const { data } = await api.post("/auth/login", login);

      localStorage.setItem("productToken", data.token);
      localStorage.setItem("productUser", JSON.stringify(data.user));

      setUser(data.user);
      setMsg("");
      setLogin({ email: "", password: "" });
    } catch (error) {
      fail(error);
    }
  };

  const change = event => {
    setForm({
      ...form,
      [event.target.name]: event.target.value
    });
  };

  const navigate = key => {
    setPage(key);
    setForm({});
    setEdit(null);
    setMsg("");
    setSearch("");
    setFilter("");
  };

  const submit = async event => {
    event.preventDefault();

    try {
      const body = { ...form };

      ["price", "cost", "reorderLevel", "quantity"].forEach(key => {
        if (key in body) body[key] = Number(body[key]);
      });

      const endpoint = page === "users" ? "/auth/users" : "/" + page;

      if (edit) {
        await api.put(endpoint + "/" + edit, body);
      } else {
        await api.post(endpoint, body);
      }

      setMsg(edit ? "Updated successfully!" : "Created successfully!");
      setForm({});
      setEdit(null);
      await load();
    } catch (error) {
      fail(error);
    }
  };

  const remove = async id => {
    if (!window.confirm("Are you sure you want to delete this item?")) return;

    try {
      await api.delete("/" + page + "/" + id);
      setMsg("Deleted successfully!");
      await load();
    } catch (error) {
      fail(error);
    }
  };

  const options = key => {
    if (key === "role") {
      return ["manager", "staff"].map(value => ({
        _id: value,
        name: value
      }));
    }

    if (key === "type") {
      return ["in", "out"].map(value => ({
        _id: value,
        name: value === "in" ? "Stock In" : "Stock Out"
      }));
    }

    if (key === "category") return data.categories;
    if (key === "supplier") return data.suppliers;
    if (key === "product") return data.products;

    return [];
  };

  const display = value => {
    if (value && typeof value === "object") return value.name || "";
    return value ?? "";
  };

  const columns = {
    products: ["sku", "name", "category", "supplier", "price", "cost", "stock", "reorderLevel"],
    categories: ["name", "description"],
    suppliers: ["name", "email", "phone", "address"],
    stock: ["product", "type", "quantity", "note"]
  };

  const pageTitles = {
    dashboard: "Admin Dashboard",
    products: "Product Management",
    categories: "Category Management",
    suppliers: "Supplier Management",
    stock: "Inventory Management",
    users: "User Management"
  };

  const rows = (data[page] || []).filter(item => {
    const matchesSearch = !search ||
      Object.values(item).some(value =>
        String(display(value)).toLowerCase().includes(search.toLowerCase())
      );

    const categoryId = item.category?._id || item.category;
    const matchesCategory = !filter || categoryId === filter;

    return matchesSearch && matchesCategory;
  });

  const editItem = item => {
    setForm(
      Object.fromEntries(
        specs[page].map(key => [
          key,
          item[key]?._id || item[key] || ""
        ])
      )
    );
    setEdit(item._id);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  /* LOGIN PAGE */

  if (!user) {
    return (
      <div className="login-page">
        <div className="login-orb login-orb-one"></div>
        <div className="login-orb login-orb-two"></div>

        <div className="login-container">
          <div className="login-logo">PM</div>

          <h1>Product Management</h1>
          <p className="login-subtitle">Welcome back! Sign in to continue.</p>

          {msg && <div className="message error-message">{msg}</div>}

          <form className="login-form" onSubmit={sign}>
            <label>Email Address</label>
            <input
              type="email"
              placeholder="Enter your email"
              required
              value={login.email}
              onChange={event =>
                setLogin({ ...login, email: event.target.value })
              }
            />

            <label>Password</label>
            <input
              type="password"
              placeholder="Enter your password"
              required
              value={login.password}
              onChange={event =>
                setLogin({ ...login, password: event.target.value })
              }
            />

            <button type="submit" className="login-button">
              Sign In →
            </button>
          </form>

          <p className="login-footer">
            Product Management System · Secure Login
          </p>
        </div>
      </div>
    );
  }

  /* DASHBOARD AND MANAGEMENT PAGES */

  return (
    <div className="app-layout">

      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">P</div>
          <span>Product<span className="brand-highlight">Pro</span></span>
        </div>

        <div className="sidebar-heading">MAIN MENU</div>

        <nav className="sidebar-nav">
          {navigation
            .filter(item => !item.admin || admin)
            .map(item => (
              <button
                key={item.key}
                className={`nav-item ${page === item.key ? "active" : ""}`}
                onClick={() => navigate(item.key)}
              >
                <span className="nav-icon">{item.icon}</span>
                <span>{item.label}</span>
                {page === item.key && <span className="nav-indicator"></span>}
              </button>
            ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="user-profile">
            <div className="avatar">
              {(user.username || "U").charAt(0).toUpperCase()}
            </div>
            <div className="user-info">
              <strong>{user.username}</strong>
              <span>{user.role.toUpperCase()}</span>
            </div>
          </div>

          <button className="logout-button" onClick={logout}>
            <span>⇥</span> Logout
          </button>
        </div>
      </aside>

      <main className="main-content">

        <header className="topbar">
          <div className="topbar-left">
            <span className="breadcrumb">Workspace / </span>
            <strong>{pageTitles[page]}</strong>
          </div>

          <div className="topbar-user">
            <div className="avatar small">
              {(user.username || "U").charAt(0).toUpperCase()}
            </div>
            <div>
              <strong>{user.username}</strong>
              <span>{user.role.toUpperCase()}</span>
            </div>
          </div>
        </header>

        <section className="page-content">

          <div className="page-heading">
            <div>
              <h1>{pageTitles[page]}</h1>
              <p>
                {page === "dashboard"
                  ? "Here's an overview of your product and inventory performance."
                  : `Manage your ${page === "stock" ? "inventory" : page} efficiently.`}
              </p>
            </div>
          </div>

          {msg && (
            <div className="message success-message">
              {msg}
              <button onClick={() => setMsg("")}>×</button>
            </div>
          )}

          {/* DASHBOARD */}

          {page === "dashboard" && report && (
            <>
              <div className="stats-grid">

                <div className="stat-card">
                  <div className="stat-top">
                    <span>Total Products</span>
                    <div className="stat-icon blue">▣</div>
                  </div>
                  <strong>{report.products ?? 0}</strong>
                  <small>Products registered</small>
                </div>

                <div className="stat-card">
                  <div className="stat-top">
                    <span>Categories</span>
                    <div className="stat-icon purple">◇</div>
                  </div>
                  <strong>{report.categories ?? 0}</strong>
                  <small>Product categories</small>
                </div>

                <div className="stat-card">
                  <div className="stat-top">
                    <span>Suppliers</span>
                    <div className="stat-icon green">♙</div>
                  </div>
                  <strong>{report.suppliers ?? 0}</strong>
                  <small>Registered suppliers</small>
                </div>

                <div className="stat-card">
                  <div className="stat-top">
                    <span>Total Stock</span>
                    <div className="stat-icon orange">▤</div>
                  </div>
                  <strong>{report.stock ?? 0}</strong>
                  <small>Available stock units</small>
                </div>

              </div>

              <div className="valuation-card">
                <div>
                  <span>Inventory Valuation</span>
                  <h2>
                    ₹{Number(report.valuation || 0).toFixed(2)}
                  </h2>
                  <small>Total value of your inventory</small>
                </div>
                <div className="valuation-icon">₹</div>
              </div>

              <div className="dashboard-grid">

                <div className="panel">
                  <div className="panel-heading">
                    <div>
                      <h2>Low Stock Alerts</h2>
                      <p>Products that need restocking</p>
                    </div>
                    <span className="status-badge warning">
                      {report.lowStock?.length || 0} Alerts
                    </span>
                  </div>

                  <div className="table-wrapper">
                    <table>
                      <thead>
                        <tr>
                          <th>Product</th>
                          <th>Available Stock</th>
                          <th>Alert Level</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(report.lowStock || []).map(item => (
                          <tr key={item._id}>
                            <td><strong>{item.name}</strong></td>
                            <td>{item.stock}</td>
                            <td>
                              <span className="status-badge warning">
                                {item.reorderLevel}
                              </span>
                            </td>
                          </tr>
                        ))}
                        {!report.lowStock?.length && (
                          <tr>
                            <td colSpan="3" className="empty-state">
                              No low-stock alerts. Great job!
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="panel">
                  <div className="panel-heading">
                    <div>
                      <h2>Category-wise Report</h2>
                      <p>Products across categories</p>
                    </div>
                    <div className="stat-icon purple">◇</div>
                  </div>

                  <div className="category-list">
                    {Object.entries(report.categoryReport || {}).map(
                      ([name, count]) => (
                        <div className="category-row" key={name}>
                          <span>{name}</span>
                          <strong>{count} Products</strong>
                        </div>
                      )
                    )}

                    {!Object.keys(report.categoryReport || {}).length && (
                      <p className="empty-state">No category data available.</p>
                    )}
                  </div>
                </div>

              </div>

              <div className="quick-stats">
                <div>
                  <span className="quick-icon blue">♙</span>
                  <strong>{report.products ?? 0}</strong>
                  <small>Products Managed</small>
                </div>
                <div>
                  <span className="quick-icon green">▤</span>
                  <strong>{report.stock ?? 0}</strong>
                  <small>Stock Units</small>
                </div>
                <div>
                  <span className="quick-icon purple">◇</span>
                  <strong>{report.categories ?? 0}</strong>
                  <small>Categories</small>
                </div>
                <div>
                  <span className="quick-icon orange">♧</span>
                  <strong>{report.suppliers ?? 0}</strong>
                  <small>Suppliers</small>
                </div>
              </div>
            </>
          )}

          {page === "dashboard" && !report && (
            <div className="panel empty-state">Loading dashboard data...</div>
          )}

          {/* MANAGEMENT PAGES */}

          {page !== "dashboard" && (
            <>
              {(page === "stock" || (manager && page !== "users") || (admin && page === "users")) && (
                <div className="panel form-panel">
                  <div className="panel-heading">
                    <div>
                      <h2>{edit ? "Update" : "Add New"} {
                        page === "stock" ? "Stock Transaction" :
                        page === "users" ? "User Account" :
                        page.slice(0, -1)
                      }</h2>
                      <p>Enter the details below</p>
                    </div>
                    <span className="form-symbol">＋</span>
                  </div>

                  <form className="management-form" onSubmit={submit}>
                    {specs[page].map(key => (
                      <div className="form-field" key={key}>
                        <label>{labels[key]}</label>

                        {["category", "supplier", "product", "type", "role"].includes(key) ? (
                          <select
                            name={key}
                            value={form[key] || ""}
                            onChange={change}
                            required
                          >
                            <option value="">Select {labels[key]}</option>
                            {options(key).map(option => (
                              <option key={option._id} value={option._id}>
                                {option.name}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <input
                            name={key}
                            type={
                              key === "password" ? "password" :
                              ["price", "cost", "reorderLevel", "quantity"].includes(key) ? "number" :
                              "text"
                            }
                            min={
                              ["price", "cost", "reorderLevel"].includes(key) ? 0 :
                              key === "quantity" ? 1 : undefined
                            }
                            step={["price", "cost"].includes(key) ? "0.01" : undefined}
                            placeholder={`Enter ${labels[key].toLowerCase()}`}
                            value={form[key] ?? ""}
                            onChange={change}
                            required={!["description", "address", "note", "phone"].includes(key)}
                          />
                        )}
                      </div>
                    ))}

                    <div className="form-actions">
                      <button type="submit" className="primary-button">
                        {edit ? "Update Record" : "Save Record"}
                      </button>
                      <button
                        type="button"
                        className="secondary-button"
                        onClick={() => {
                          setForm({});
                          setEdit(null);
                        }}
                      >
                        Clear Form
                      </button>
                    </div>
                  </form>
                </div>
              )}

              {page !== "users" && (
                <div className="panel records-panel">
                  <div className="panel-heading">
                    <div>
                      <h2>All {page === "stock" ? "Inventory Records" : page}</h2>
                      <p>View and manage your records</p>
                    </div>
                    <span className="record-count">{rows.length} Records</span>
                  </div>

                  <div className="toolbar">
                    <input
                      type="search"
                      placeholder={`Search ${page}...`}
                      value={search}
                      onChange={event => setSearch(event.target.value)}
                    />

                    {page === "products" && (
                      <select
                        value={filter}
                        onChange={event => setFilter(event.target.value)}
                      >
                        <option value="">All Categories</option>
                        {data.categories.map(category => (
                          <option key={category._id} value={category._id}>
                            {category.name}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>

                  <div className="table-wrapper">
                    <table>
                      <thead>
                        <tr>
                          {columns[page].map(key => (
                            <th key={key}>{labels[key] || key}</th>
                          ))}
                          {page !== "stock" && manager && <th>Actions</th>}
                        </tr>
                      </thead>

                      <tbody>
                        {rows.map(item => (
                          <tr key={item._id}>
                            {columns[page].map(key => (
                              <td key={key}>
                                {key === "price" || key === "cost"
                                  ? `₹${Number(item[key] || 0).toFixed(2)}`
                                  : display(item[key])}
                              </td>
                            ))}

                            {page !== "stock" && manager && (
                              <td>
                                <div className="action-buttons">
                                  <button
                                    className="edit-button"
                                    onClick={() => editItem(item)}
                                  >
                                    Edit
                                  </button>

                                  {admin && (
                                    <button
                                      className="delete-button"
                                      onClick={() => remove(item._id)}
                                    >
                                      Delete
                                    </button>
                                  )}
                                </div>
                              </td>
                            )}
                          </tr>
                        ))}

                        {!rows.length && (
                          <tr>
                            <td
                              colSpan={columns[page].length + (page !== "stock" && manager ? 1 : 0)}
                              className="empty-state"
                            >
                              No records found.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </>
          )}

          <footer className="app-footer">
            ProductPro · Product Management System
          </footer>

        </section>
      </main>
    </div>
  );
}
