import React, { useState } from 'react';
import * as XLSX from 'xlsx';
import { Upload, Save, Loader, Edit2, Trash2, Download, Search, ChevronLeft, ChevronRight } from 'lucide-react';
import { useFirestore } from '../hooks/useFirestore';
import type { MeeshoAdsCostRecord } from '../types';

const MeeshoAdsCost: React.FC = () => {
    const { data: records, add, update, remove, loading } = useFirestore<MeeshoAdsCostRecord>('meeshoAdsCosts');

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
                const wb = XLSX.read(bstr, { type: 'binary' });
                const ws = wb.Sheets[wb.SheetNames[0]];
                const data = XLSX.utils.sheet_to_json(ws);
                if (!data || data.length === 0) throw new Error('No data found');
                setParsedData(data as any[]);
            } catch (err) {
                setError(err instanceof Error ? err.message : 'Failed to parse file');
                setParsedData([]);
            }
        };
        reader.readAsBinaryString(file);
    };

    const getVal = (row: any, keys: string[]) => {
        const found = Object.keys(row).find(k => keys.some(key => k.toLowerCase().replace(/\s/g, '').includes(key.toLowerCase().replace(/\s/g, ''))));
        return found ? row[found] : undefined;
    };

    const mapRow = (row: any): Omit<MeeshoAdsCostRecord, 'id'> => {
        const adCost = Number(getVal(row, ['Ad Cost', 'AdCost'])) || 0;
        const credits = Number(getVal(row, ['Credits / Waivers / Discounts', 'Credits', 'Waivers', 'Discounts'])) || 0;
        const adIncl = Number(getVal(row, ['Ad Cost incl. Credits/Waivers/Discounts', 'Ad Cost incl'])) || (adCost + credits);
        const gst = Number(getVal(row, ['GST'])) || 0;
        const total = Number(getVal(row, ['Total Ads Cost', 'TotalAdsCost', 'Total'])) || (adIncl + gst);

        return {
            deductionDuration: getVal(row, ['Deduction Duration', 'Duration'])?.toString(),
            deductionDate: getVal(row, ['Deduction Date', 'Date'])?.toString(),
            campaignId: getVal(row, ['Campaign ID', 'Campaign'])?.toString(),
            adCost,
            creditsWaiversDiscounts: credits,
            adCostInclCredits: adIncl,
            gst,
            totalAdsCost: total,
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
                const rec = mapRow(row);
                await add(rec as any);
            }
            setParsedData([]);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to save');
        } finally {
            setSaving(false);
        }
    };

    const handleEdit = async (r: MeeshoAdsCostRecord) => {
        if (!r.id) return;
        const updated: Partial<MeeshoAdsCostRecord> = { ...r };
        const newCampaign = window.prompt('Campaign ID', r.campaignId || '');
        if (newCampaign === null) return;
        updated.campaignId = newCampaign;
        try { await update(r.id, updated as any); } catch (e) { alert('Failed to update'); }
    };

    const handleDelete = async (id?: string) => {
        if (!id) return;
        if (!window.confirm('Delete this record?')) return;
        try { await remove(id); } catch (e) { alert('Failed to delete'); }
    };

    const filtered = records.filter(r => {
        const s = searchTerm.toLowerCase();
        return (r.campaignId || '').toLowerCase().includes(s) || (r.deductionDate || '').toLowerCase().includes(s) || (r.deductionDuration || '').toLowerCase().includes(s);
    });

    const totalPages = Math.max(1, Math.ceil(filtered.length / ITEMS_PER_PAGE));
    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
    const paginated = filtered.slice(startIndex, startIndex + ITEMS_PER_PAGE);

    const handleExport = () => {
        const ws = XLSX.utils.json_to_sheet(records || []);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, 'Meesho Ads Cost');
        XLSX.writeFile(wb, `Meesho_Ads_Cost_${new Date().toISOString().split('T')[0]}.xlsx`);
    };

    return (
        <div className="card border-0 shadow-sm mt-4">
            <div className="card-body p-4">
                <div className="d-flex justify-content-between align-items-center mb-3">
                    <h5 className="mb-0 fw-bold">Meesho Ads Cost</h5>
                    <div className="d-flex gap-2"><button className="btn btn-outline-secondary" onClick={handleExport} disabled={records.length===0}><Download size={16} /> Export</button></div>
                </div>

                <div className="row g-3 align-items-center mb-3">
                    <div className="col-md-6">
                        <label className="d-block mb-2 fw-medium text-secondary">Upload Ads Cost Excel</label>
                        <div className="input-group"><span className="input-group-text bg-white border-end-0"><Upload size={16} className="text-primary"/></span><input type="file" accept=".xlsx,.xls" className="form-control border-start-0" onChange={handleFileUpload} /></div>
                    </div>
                    {parsedData.length>0 && (<div className="col-md-6 d-flex gap-2"><button className="btn btn-success flex-grow-1" onClick={handleSaveParsed} disabled={saving}>{saving ? <Loader className="animate-spin" size={16}/> : <Save size={16}/> } Save {parsedData.length} Records</button><button className="btn btn-outline-secondary" onClick={()=>setParsedData([])}>Cancel</button></div>)}
                </div>

                <div className="mb-3"><div className="input-group input-group-sm" style={{maxWidth:360}}><span className="input-group-text bg-white border-end-0"><Search size={14}/></span><input className="form-control border-start-0" placeholder="Search by Campaign / Date / Duration" value={searchTerm} onChange={e=>{setSearchTerm(e.target.value); setCurrentPage(1);}}/></div></div>

                <div className="table-responsive"><table className="table table-hover align-middle mb-0"><thead className="bg-light text-secondary small text-uppercase fw-bold"><tr><th>Deduction Duration</th><th>Deduction Date</th><th>Campaign ID</th><th className="text-end">Ad Cost</th><th className="text-end">Credits/Waivers</th><th className="text-end">Ad Cost incl.</th><th className="text-end">GST</th><th className="text-end">Total Ads Cost</th><th className="text-end">Actions</th></tr></thead><tbody>
                    {loading ? (<tr><td colSpan={9} className="text-center py-4"><div className="spinner-border text-primary" role="status"></div></td></tr>) : paginated.length===0 ? (<tr><td colSpan={9} className="text-center py-4 text-secondary">No records</td></tr>) : (
                        paginated.map(r=> (
                            <tr key={r.id}><td>{r.deductionDuration}</td><td>{r.deductionDate}</td><td>{r.campaignId}</td><td className="text-end">{r.adCost?.toFixed(2)}</td><td className="text-end">{r.creditsWaiversDiscounts?.toFixed(2)}</td><td className="text-end">{r.adCostInclCredits?.toFixed(2)}</td><td className="text-end">{r.gst?.toFixed(2)}</td><td className="text-end fw-bold">{r.totalAdsCost?.toFixed(2)}</td><td className="text-end"><div className="d-flex justify-content-end gap-1"><button className="btn btn-sm btn-light" onClick={()=>handleEdit(r)} title="Edit"><Edit2 size={14}/></button><button className="btn btn-sm btn-light" onClick={()=>handleDelete(r.id)} title="Delete"><Trash2 size={14}/></button></div></td></tr>
                        ))
                    )}
                </tbody></table></div>

                {filtered.length>ITEMS_PER_PAGE && (<div className="d-flex justify-content-between align-items-center mt-3"><div className="text-secondary small">Showing <strong>{filtered.length>0 ? startIndex+1 : 0}</strong> to <strong>{Math.min(startIndex+ITEMS_PER_PAGE, filtered.length)}</strong> of <strong>{filtered.length}</strong> records</div><nav><ul className="pagination pagination-sm mb-0 gap-1"><li className={`page-item ${currentPage===1 ? 'disabled' : ''}`}><button className="page-link rounded border-0" onClick={()=>setCurrentPage(p=>Math.max(1,p-1))}><ChevronLeft size={14}/></button></li>{[...Array(totalPages)].map((_,i)=>{const pageNum=i+1; if(pageNum===1||pageNum===totalPages||(pageNum>=currentPage-1&&pageNum<=currentPage+1)){return (<li key={pageNum} className={`page-item ${currentPage===pageNum ? 'active' : ''}`}><button className={`page-link rounded border-0 ${currentPage===pageNum ? 'bg-primary text-white' : ''}`} onClick={()=>setCurrentPage(pageNum)}>{pageNum}</button></li>);} else if(pageNum===currentPage-2||pageNum===currentPage+2){return <li key={pageNum} className="page-item disabled"><span className="page-link border-0">...</span></li>;} return null;})}<li className={`page-item ${currentPage===totalPages ? 'disabled' : ''}`}><button className="page-link rounded border-0" onClick={()=>setCurrentPage(p=>Math.min(totalPages,p+1))}><ChevronRight size={14}/></button></li></ul></nav></div>)}
            </div>
        </div>
    );
};

export default MeeshoAdsCost;
