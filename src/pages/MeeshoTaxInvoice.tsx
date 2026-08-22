import React, { useState, useMemo } from 'react';
import * as XLSX from 'xlsx';
import { Upload, Save, Loader, Eye, Edit2, Trash2, Download, Search, ChevronLeft, ChevronRight } from 'lucide-react';
import { useFirestore } from '../hooks/useFirestore';
import type { MeeshoTaxInvoiceRecord } from '../types';

const MeeshoTaxInvoice: React.FC = () => {
    const { data: records, add, update, remove, loading } = useFirestore<MeeshoTaxInvoiceRecord>('meeshoTaxInvoices');

    const [parsedData, setParsedData] = useState<any[]>([]);
    const [error, setError] = useState<string | null>(null);
    const [saving, setSaving] = useState(false);

    const [searchTerm, setSearchTerm] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const ITEMS_PER_PAGE = 10;

    const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setError(null);

        const reader = new FileReader();
        reader.onload = (evt) => {
            try {
                const bstr = evt.target?.result;
                const workbook = XLSX.read(bstr, { type: 'binary' });
                const worksheet = workbook.Sheets[workbook.SheetNames[0]];
                const data = XLSX.utils.sheet_to_json(worksheet);
                if (!data || data.length === 0) throw new Error('No data found in file');
                setParsedData(data as any[]);
            } catch (err) {
                setError(err instanceof Error ? err.message : 'Failed to parse file');
                setParsedData([]);
            }
        };
        reader.readAsBinaryString(file);
    };

    const mapRowToRecord = (row: any): Omit<MeeshoTaxInvoiceRecord, 'id'> => {
        const getVal = (keys: string[]) => {
            const foundKey = Object.keys(row).find(rk => keys.some(k => rk.toLowerCase().replace(/\s/g, '').includes(k.toLowerCase().replace(/\s/g, ''))));
            return foundKey ? row[foundKey] : undefined;
        };

        return {
            type: getVal(['type'])?.toString(),
            order: getVal(['order', 'orderno', 'order_no'])?.toString(),
            date: getVal(['date', 'order_date', 'invoice_date'])?.toString(),
            subOrderNo: getVal(['suborderno', 'suborder', 'sub order no', 'sub order no'])?.toString(),
            productDescription: getVal(['productdescription', 'product description', 'product'])?.toString(),
            hsn: getVal(['hsn', 'hsncode', 'hsn_code'])?.toString(),
            invoiceNo: getVal(['invoiceno', 'invoice no', 'invoice_number'])?.toString(),
            uploadDate: new Date().toISOString(),
            rawData: row
        };
    };

    const handleSaveParsed = async () => {
        if (parsedData.length === 0) return;
        setSaving(true);
        setError(null);
        try {
            for (const row of parsedData) {
                const rec = mapRowToRecord(row);
                await add(rec);
            }
            setParsedData([]);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to save parsed records');
        } finally {
            setSaving(false);
        }
    };

    const handleEdit = async (record: MeeshoTaxInvoiceRecord) => {
        if (!record.id) return;
        const updated: Partial<MeeshoTaxInvoiceRecord> = { ...record };
        // simple inline prompts for quick edits
        const newType = window.prompt('Type', record.type || '');
        if (newType === null) return;
        updated.type = newType;
        const newInvoice = window.prompt('Invoice No.', record.invoiceNo || '');
        if (newInvoice === null) return;
        updated.invoiceNo = newInvoice;
        const newDesc = window.prompt('Product Description', record.productDescription || '');
        if (newDesc === null) return;
        updated.productDescription = newDesc;
        try {
            await update(record.id, updated as any);
        } catch (err) {
            console.error(err);
            alert('Failed to update record');
        }
    };

    const handleDelete = async (id?: string) => {
        if (!id) return;
        if (!window.confirm('Delete this record?')) return;
        try {
            await remove(id);
        } catch (err) {
            console.error(err);
            alert('Failed to delete');
        }
    };

    const filtered = records.filter(r => {
        const s = searchTerm.toLowerCase();
        return (
            (r.order || '').toLowerCase().includes(s) ||
            (r.subOrderNo || '').toLowerCase().includes(s) ||
            (r.invoiceNo || '').toLowerCase().includes(s) ||
            (r.productDescription || '').toLowerCase().includes(s)
        );
    });

    const totalPages = Math.max(1, Math.ceil(filtered.length / ITEMS_PER_PAGE));
    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
    const paginated = filtered.slice(startIndex, startIndex + ITEMS_PER_PAGE);

    const handleExport = () => {
        const ws = XLSX.utils.json_to_sheet(records || []);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, 'Meesho Tax Invoices');
        XLSX.writeFile(wb, `Meesho_Tax_Invoices_${new Date().toISOString().split('T')[0]}.xlsx`);
    };

    return (
        <div className="card border-0 shadow-sm mt-4">
            <div className="card-body p-4">
                <div className="d-flex justify-content-between align-items-center mb-3">
                    <h5 className="mb-0 fw-bold">Meesho Tax Invoice</h5>
                    <div className="d-flex gap-2">
                        <button className="btn btn-outline-secondary" onClick={handleExport} disabled={records.length === 0}><Download size={16} /> Export</button>
                    </div>
                </div>

                <div className="row g-3 align-items-center mb-3">
                    <div className="col-md-6">
                        <label className="d-block mb-2 fw-medium text-secondary">Upload Tax Invoice Excel</label>
                        <div className="input-group">
                            <span className="input-group-text bg-white border-end-0"><Upload size={16} className="text-primary" /></span>
                            <input type="file" accept=".xlsx,.xls" className="form-control border-start-0" onChange={handleFileUpload} />
                        </div>
                    </div>
                    {parsedData.length > 0 && (
                        <div className="col-md-6 d-flex gap-2">
                            <button className="btn btn-success flex-grow-1" onClick={handleSaveParsed} disabled={saving}>{saving ? <Loader className="animate-spin" size={16} /> : <Save size={16} />} Save {parsedData.length} Records</button>
                            <button className="btn btn-outline-secondary" onClick={() => setParsedData([])}>Cancel</button>
                        </div>
                    )}
                </div>

                <div className="mb-3">
                    <div className="input-group input-group-sm" style={{ maxWidth: 360 }}>
                        <span className="input-group-text bg-white border-end-0"><Search size={14} /></span>
                        <input className="form-control border-start-0" placeholder="Search by Order/Suborder/Invoice" value={searchTerm} onChange={e => { setSearchTerm(e.target.value); setCurrentPage(1); }} />
                    </div>
                </div>

                <div className="table-responsive">
                    <table className="table table-hover align-middle mb-0">
                        <thead className="bg-light text-secondary small text-uppercase fw-bold">
                            <tr>
                                <th>Type</th>
                                <th>Order</th>
                                <th>Date</th>
                                <th>Suborder No.</th>
                                <th>Product Description</th>
                                <th>HSN</th>
                                <th>Invoice No.</th>
                                <th className="text-end">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {loading ? (
                                <tr><td colSpan={8} className="text-center py-4"><div className="spinner-border text-primary" role="status"></div></td></tr>
                            ) : paginated.length === 0 ? (
                                <tr><td colSpan={8} className="text-center py-4 text-secondary">No records</td></tr>
                            ) : (
                                paginated.map(r => (
                                    <tr key={r.id}>
                                        <td>{r.type}</td>
                                        <td>{r.order}</td>
                                        <td>{r.date}</td>
                                        <td>{r.subOrderNo}</td>
                                        <td>{r.productDescription}</td>
                                        <td>{r.hsn}</td>
                                        <td>{r.invoiceNo}</td>
                                        <td className="text-end">
                                            <div className="d-flex justify-content-end gap-1">
                                                <button className="btn btn-sm btn-light" title="View"><Eye size={14} /></button>
                                                <button className="btn btn-sm btn-light" onClick={() => handleEdit(r)} title="Edit"><Edit2 size={14} /></button>
                                                <button className="btn btn-sm btn-light" onClick={() => handleDelete(r.id)} title="Delete"><Trash2 size={14} /></button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>

                {filtered.length > ITEMS_PER_PAGE && (
                    <div className="d-flex justify-content-between align-items-center mt-3">
                        <div className="text-secondary small">Showing <strong>{filtered.length > 0 ? startIndex + 1 : 0}</strong> to <strong>{Math.min(startIndex + ITEMS_PER_PAGE, filtered.length)}</strong> of <strong>{filtered.length}</strong> records</div>
                        <nav>
                            <ul className="pagination pagination-sm mb-0 gap-1">
                                <li className={`page-item ${currentPage === 1 ? 'disabled' : ''}`}>
                                    <button className="page-link rounded border-0" onClick={() => setCurrentPage(p => Math.max(1, p - 1))}><ChevronLeft size={14} /></button>
                                </li>
                                {[...Array(totalPages)].map((_, i) => {
                                    const pageNum = i + 1;
                                    if (pageNum === 1 || pageNum === totalPages || (pageNum >= currentPage - 1 && pageNum <= currentPage + 1)) {
                                        return (
                                            <li key={pageNum} className={`page-item ${currentPage === pageNum ? 'active' : ''}`}>
                                                <button className={`page-link rounded border-0 ${currentPage === pageNum ? 'bg-primary text-white' : ''}`} onClick={() => setCurrentPage(pageNum)}>{pageNum}</button>
                                            </li>
                                        );
                                    } else if (pageNum === currentPage - 2 || pageNum === currentPage + 2) {
                                        return <li key={pageNum} className="page-item disabled"><span className="page-link border-0">...</span></li>;
                                    }
                                    return null;
                                })}
                                <li className={`page-item ${currentPage === totalPages ? 'disabled' : ''}`}>
                                    <button className="page-link rounded border-0" onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}><ChevronRight size={14} /></button>
                                </li>
                            </ul>
                        </nav>
                    </div>
                )}
            </div>
        </div>
    );
};

export default MeeshoTaxInvoice;
