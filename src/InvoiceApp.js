import React, { useState, useEffect, useMemo } from "react";

// Invoice Management System
// Single-file React component (JSX) using Tailwind CSS classes.
// - LocalStorage persistence
// - Create / Read / Update / Delete invoices
// - Search + filter (status, date range, price range)
// - Sort (date, amount, client)
// - Simple pagination
// - Export CSV and printable invoice view
// Drop this file into a CRA or other React setup and ensure Tailwind is configured.

export default function InvoiceApp() {
  const STORAGE_KEY = "invoices_v1";

  const emptyInvoice = () => ({
    id: Date.now().toString(),
    number: `INV-${Math.floor(1000 + Math.random() * 9000)}`,
    client: "",
    items: [{ desc: "", qty: 1, price: 0 }],
    date: new Date().toISOString().slice(0, 10),
    dueDate: new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString().slice(0, 10),
    notes: "",
    status: "draft", // draft, sent, paid, overdue
  });

  // seed sample data first time
  const sampleInvoices = [
    {
      id: "1",
      number: "INV-1001",
      client: "Soham Enterprises",
      items: [
        { desc: "Website design", qty: 1, price: 25000 },
        { desc: "Hosting (6 mo)", qty: 1, price: 3000 },
      ],
      date: "2025-08-15",
      dueDate: "2025-08-30",
      notes: "Thank you for your business.",
      status: "sent",
    },
    {
      id: "2",
      number: "INV-1002",
      client: "Kumar Retail",
      items: [{ desc: "App integration", qty: 1, price: 15000 }],
      date: "2025-07-10",
      dueDate: "2025-07-24",
      notes: "Please pay on or before the due date.",
      status: "paid",
    },
  ];

  const [invoices, setInvoices] = useState(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return sampleInvoices;
      return JSON.parse(raw);
    } catch (e) {
      return sampleInvoices;
    }
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(invoices));
  }, [invoices]);

  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sortBy, setSortBy] = useState("date_desc");
  const [page, setPage] = useState(1);
  const perPage = 6;

  // Invoice editor
  const [editing, setEditing] = useState(null); // invoice object or null
  const [showForm, setShowForm] = useState(false);

  // price range filter
  const [minAmount, setMinAmount] = useState(0);
  const [maxAmount, setMaxAmount] = useState(1000000);

  // Derived totals
  const computeTotal = (inv) => inv.items.reduce((s, it) => s + it.qty * Number(it.price || 0), 0);

  const invoicesWithTotals = useMemo(() =>
    invoices.map(inv => ({ ...inv, total: computeTotal(inv) })), [invoices]);

  // Filtered & sorted
  const filtered = useMemo(() => {
    let list = invoicesWithTotals;
    if (query) {
      const q = query.toLowerCase();
      list = list.filter(i => i.client.toLowerCase().includes(q) || i.number.toLowerCase().includes(q));
    }
    if (statusFilter !== "all") list = list.filter(i => i.status === statusFilter);
    list = list.filter(i => i.total >= Number(minAmount) && i.total <= Number(maxAmount));

    if (sortBy === "date_desc") list = list.sort((a, b) => b.date.localeCompare(a.date));
    if (sortBy === "date_asc") list = list.sort((a, b) => a.date.localeCompare(b.date));
    if (sortBy === "amount_desc") list = list.sort((a, b) => b.total - a.total);
    if (sortBy === "amount_asc") list = list.sort((a, b) => a.total - b.total);
    if (sortBy === "client_asc") list = list.sort((a, b) => a.client.localeCompare(b.client));

    return list;
  }, [invoicesWithTotals, query, statusFilter, sortBy, minAmount, maxAmount]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / perPage));
useEffect(() => {
  if (page > totalPages) setPage(totalPages);
}, [page, totalPages]);

  const visible = filtered.slice((page - 1) * perPage, page * perPage);

  // CRUD operations
  function addInvoice(inv) {
    setInvoices(prev => [inv, ...prev]);
  }
  function updateInvoice(id, updated) {
    setInvoices(prev => prev.map(i => i.id === id ? updated : i));
  }
  function removeInvoice(id) {
if (!window.confirm("Delete this invoice?")) return;
    setInvoices(prev => prev.filter(i => i.id !== id));
  }

  function openEditorForNew() {
    setEditing(emptyInvoice());
    setShowForm(true);
  }
  function openEditorForEdit(inv) {
    setEditing(JSON.parse(JSON.stringify(inv)));
    setShowForm(true);
  }

  function exportCSV() {
    const header = ["Number", "Client", "Date", "DueDate", "Status", "Total", "Notes"];
    const rows = invoicesWithTotals.map(i => [i.number, i.client, i.date, i.dueDate, i.status, i.total, (i.notes || "").replace(/\n/g, " ")]);
    const csv = [header, ...rows].map(r => r.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = "invoices.csv"; a.click(); URL.revokeObjectURL(url);
  }

  function printInvoice(inv) {
    const w = window.open("", "_blank", "width=800,height=600");
    const html = `
      <html>
      <head>
        <title>${inv.number}</title>
        <style>body{font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial; padding:20px} table{width:100%; border-collapse:collapse} th,td{padding:8px; border-bottom:1px solid #ddd}</style>
      </head>
      <body>
        <h1>${inv.number}</h1>
        <p><strong>Client:</strong> ${inv.client}</p>
        <p><strong>Date:</strong> ${inv.date} &nbsp; <strong>Due:</strong> ${inv.dueDate}</p>
        <table>
          <thead><tr><th>Description</th><th>Qty</th><th>Price</th><th>Total</th></tr></thead>
          <tbody>
            ${inv.items.map(it => `<tr><td>${it.desc}</td><td>${it.qty}</td><td>${it.price}</td><td>${it.qty * it.price}</td></tr>`).join('')}
          </tbody>
        </table>
        <h3>Total: ${computeTotal(inv)}</h3>
        <p>${inv.notes || ""}</p>
      </body>
      </html>
    `;
    w.document.write(html);
    w.document.close();
    w.focus();
    setTimeout(() => w.print(), 300);
  }

  // Small UI components in-file
  function StatusPill({ status }) {
    const map = {
      draft: "bg-gray-200 text-gray-800",
      sent: "bg-blue-100 text-blue-800",
      paid: "bg-green-100 text-green-800",
      overdue: "bg-red-100 text-red-800",
    };
    return <span className={`px-2 py-1 rounded-full text-sm ${map[status] || map.draft}`}>{status}</span>;
  }

  function InvoiceRow({ inv }) {
    return (
      <div className="p-4 bg-white rounded-lg shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <div className="text-sm text-gray-500">{inv.number} — <span className="font-medium">{inv.client}</span></div>
          <div className="text-xs text-gray-400">{inv.date} • Due {inv.dueDate}</div>
        </div>
        <div className="flex items-center gap-3">
          <div className="text-lg font-semibold">₹{inv.total}</div>
          <StatusPill status={inv.status} />
          <div className="flex gap-2">
            <button onClick={() => openEditorForEdit(inv)} className="px-3 py-1 bg-indigo-600 text-white rounded">Edit</button>
            <button onClick={() => printInvoice(inv)} className="px-3 py-1 bg-white border rounded">Print</button>
            <button onClick={() => removeInvoice(inv.id)} className="px-3 py-1 bg-red-50 text-red-600 border rounded">Delete</button>
          </div>
        </div>
      </div>
    );
  }

  // Invoice form
  function InvoiceForm({ invoice, onCancel, onSave }) {
    const [local, setLocal] = useState(invoice || emptyInvoice());

    useEffect(() => setLocal(invoice || emptyInvoice()), [invoice]);

    function changeItem(idx, key, val) {
      const newItems = [...local.items];
      newItems[idx] = { ...newItems[idx], [key]: key === "qty" ? Number(val) : val };
      setLocal({ ...local, items: newItems });
    }
    function addItem() { setLocal({ ...local, items: [...local.items, { desc: "", qty: 1, price: 0 }] }); }
    function removeItem(i) { setLocal({ ...local, items: local.items.filter((_, idx) => idx !== i) }); }

    function save() {
      // basic validation
      if (!local.client.trim()) return alert("Client name required");
      if (!local.items.length) return alert("Add at least one item");
      const sanitized = { ...local, total: computeTotal(local) };
      onSave(sanitized);
    }

    return (
      <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
        <div className="w-full max-w-3xl bg-white rounded-lg p-6 shadow-lg overflow-auto max-h-[90vh]">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-semibold">{local.id ? "Edit" : "New"} Invoice</h2>
            <div className="flex gap-2">
              <button onClick={onCancel} className="px-3 py-1 border rounded">Cancel</button>
              <button onClick={save} className="px-3 py-1 bg-green-600 text-white rounded">Save</button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm text-gray-600">Invoice #</label>
              <input value={local.number} onChange={e => setLocal({ ...local, number: e.target.value })} className="mt-1 w-full border rounded px-3 py-2" />
            </div>
            <div>
              <label className="block text-sm text-gray-600">Status</label>
              <select value={local.status} onChange={e => setLocal({ ...local, status: e.target.value })} className="mt-1 w-full border rounded px-3 py-2">
                <option value="draft">draft</option>
                <option value="sent">sent</option>
                <option value="paid">paid</option>
                <option value="overdue">overdue</option>
              </select>
            </div>
            <div>
              <label className="block text-sm text-gray-600">Client</label>
              <input value={local.client} onChange={e => setLocal({ ...local, client: e.target.value })} className="mt-1 w-full border rounded px-3 py-2" />
            </div>
            <div>
              <label className="block text-sm text-gray-600">Date</label>
              <input type="date" value={local.date} onChange={e => setLocal({ ...local, date: e.target.value })} className="mt-1 w-full border rounded px-3 py-2" />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-sm text-gray-600">Notes</label>
              <textarea value={local.notes} onChange={e => setLocal({ ...local, notes: e.target.value })} className="mt-1 w-full border rounded px-3 py-2" rows={3} />
            </div>
          </div>

          <div className="mt-4">
            <h3 className="font-semibold mb-2">Items</h3>
            <div className="space-y-2">
              {local.items.map((it, idx) => (
                <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                  <input placeholder="Description" value={it.desc} onChange={e => changeItem(idx, "desc", e.target.value)} className="col-span-6 border rounded px-2 py-2" />
                  <input type="number" min={1} value={it.qty} onChange={e => changeItem(idx, "qty", e.target.value)} className="col-span-2 border rounded px-2 py-2" />
                  <input type="number" min={0} value={it.price} onChange={e => changeItem(idx, "price", e.target.value)} className="col-span-2 border rounded px-2 py-2" />
                  <div className="col-span-2 flex gap-2">
                    <div className="px-3 py-1 bg-gray-50 rounded">₹{it.qty * it.price}</div>
                    <button onClick={() => removeItem(idx)} className="px-2 py-1 text-sm text-red-600">Remove</button>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-3 flex gap-2">
              <button onClick={addItem} className="px-3 py-1 border rounded">Add Item</button>
              <div className="ml-auto text-lg font-semibold">Grand total: ₹{computeTotal(local)}</div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-6xl mx-auto">
        <header className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold">Invoice Management</h1>
          <div className="flex gap-2 items-center">
            <button onClick={openEditorForNew} className="px-4 py-2 bg-indigo-600 text-white rounded">New Invoice</button>
            <button onClick={exportCSV} className="px-4 py-2 border rounded">Export CSV</button>
          </div>
        </header>

        <section className="bg-white p-4 rounded-lg shadow mb-6">
          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
            <input placeholder="Search by client or invoice #" value={query} onChange={e => setQuery(e.target.value)} className="flex-1 border rounded px-3 py-2" />
            <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="border rounded px-3 py-2">
              <option value="all">All status</option>
              <option value="draft">Draft</option>
              <option value="sent">Sent</option>
              <option value="paid">Paid</option>
              <option value="overdue">Overdue</option>
            </select>
            <select value={sortBy} onChange={e => setSortBy(e.target.value)} className="border rounded px-3 py-2">
              <option value="date_desc">Date (newest)</option>
              <option value="date_asc">Date (oldest)</option>
              <option value="amount_desc">Amount (high → low)</option>
              <option value="amount_asc">Amount (low → high)</option>
              <option value="client_asc">Client (A → Z)</option>
            </select>
          </div>

          <div className="mt-3 grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
            <div className="sm:col-span-2 flex gap-2 items-center">
              <label className="text-sm text-gray-500">Amount range</label>
              <input type="number" value={minAmount} onChange={e => setMinAmount(e.target.value)} className="w-24 border rounded px-2 py-1" />
              <span>-</span>
              <input type="number" value={maxAmount} onChange={e => setMaxAmount(e.target.value)} className="w-24 border rounded px-2 py-1" />
            </div>
            <div className="text-right text-sm text-gray-500">Showing {filtered.length} invoices</div>
          </div>
        </section>

        <section className="space-y-3 mb-6">
          {visible.length === 0 && <div className="p-6 bg-white rounded shadow text-center">No invoices found.</div>}
          {visible.map(inv => <InvoiceRow key={inv.id} inv={inv} />)}
        </section>

        <footer className="flex items-center justify-between mt-6">
          <div className="flex gap-2">
            <button onClick={() => setPage(p => Math.max(1, p - 1))} className="px-3 py-1 border rounded">Prev</button>
            <div className="px-3 py-1">Page {page} / {totalPages}</div>
            <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} className="px-3 py-1 border rounded">Next</button>
          </div>
          <div className="text-sm text-gray-500">Autosave: localStorage</div>
        </footer>
      </div>

      {showForm && (
        <InvoiceForm invoice={editing} onCancel={() => setShowForm(false)} onSave={(inv) => {
          // save logic
          if (invoices.some(i => i.id === inv.id)) updateInvoice(inv.id, inv); else addInvoice(inv);
          setShowForm(false);
        }} />
      )}
    </div>
  );
}
