import React, { useState } from 'react';
import { Search, ShoppingCart, ShoppingBag, Store, Globe, Loader } from 'lucide-react';
import { useFirestore } from '../hooks/useFirestore';
import meesho from '../assets/meesho.png';
import flipkart from '../assets/flipkart.png';
import amazon from '../assets/amazon.png';
import simple from '../assets/simple.png';
import type { Product } from '../types';

const ProductsShowcase: React.FC = () => {
    const { data: products, loading } = useFirestore<Product>('products');
    const [searchTerm, setSearchTerm] = useState('');

    const filteredProducts = products.filter(p =>
        p.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.sku?.toLowerCase().includes(searchTerm.toLowerCase())
    );

    if (loading) {
        return <div className="d-flex justify-content-center align-items-center h-100"><Loader className="animate-spin" /></div>;
    }

    return (
        <div className="container-fluid p-0">
            <div className="d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center mb-4 gap-3">
                <h1 className="h3 mb-0 text-dark fw-bold">Products Showcase</h1>
                <div className="input-group" style={{ maxWidth: '400px' }}>
                    <span className="input-group-text bg-white border-end-0">
                        <Search className="text-muted" size={20} />
                    </span>
                    <input
                        type="text"
                        placeholder="Search by title or SKU..."
                        className="form-control border-start-0 ps-0"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>
            </div>

            {filteredProducts.length === 0 ? (
                <div className="text-center py-5 text-muted bg-white rounded shadow-sm">
                    No products found.
                </div>
            ) : (
                <div className="row row-cols-2 row-cols-sm-3 row-cols-lg-4 g-4">
                    {filteredProducts.map((product) => (
                        <div key={product.id} className="col">
                            <div className="card h-100 border-0 shadow-sm hover-shadow transition-all">
                                <div
                                    className="bg-light d-flex align-items-center justify-content-center position-relative overflow-hidden"
                                    style={{ aspectRatio: '1 / 1' }}
                                >
                                    {product.image ? (
                                        <img
                                            src={product.image}
                                            alt={product.title}
                                            className="w-100 h-100 object-fit-cover"
                                            style={{ transition: 'transform 0.3s ease-in-out' }}
                                            onMouseOver={(e) => e.currentTarget.style.transform = 'scale(1.05)'}
                                            onMouseOut={(e) => e.currentTarget.style.transform = 'scale(1)'}
                                        />
                                    ) : (
                                        <span className="text-muted d-flex flex-column align-items-center gap-2">
                                            <ShoppingBag size={48} className="text-secondary opacity-50" />
                                            No Image
                                        </span>
                                    )}
                                    <span className={`position-absolute top-0 end-0 m-2 badge ${product.status === 'inactive' ? 'bg-secondary' : 'bg-success'}`}>
                                        {(product.status || 'active').toUpperCase()}
                                    </span>
                                </div>
                                <div className="card-body d-flex flex-column">
                                    <h5 className="card-title fw-bold text-truncate mb-1" title={product.title}>
                                        {product.title}
                                    </h5>
                                    <div className="d-flex justify-content-between align-items-center mb-2">
                                        <small className="text-muted font-monospace">{product.sku}</small>
                                        <span className="badge bg-light text-dark border">{product.category}</span>
                                    </div>
                                    <div className="mt-auto">
                                        <div className="d-flex justify-content-between align-items-end mb-3">
                                            <div>
                                                <p className="small text-muted mb-0">Price</p>
                                                <h4 className="mb-0 fw-bold text-primary">₹{product.salePrice.toFixed(2)}</h4>
                                            </div>
                                            <div className="text-end">
                                                <p className="small text-muted mb-0">Stock</p>
                                                <span className={`fw-medium ${product.quantity > 0 ? 'text-success' : 'text-danger'}`}>
                                                    {product.quantity} units
                                                </span>
                                            </div>
                                        </div>
                                        <div className="d-flex justify-content-start gap-3 border-top pt-3">
                                            {product.flipkartUrl && (
                                                <a href={product.flipkartUrl} target="_blank" rel="noopener noreferrer" className="btn btn-sm btn-light rounded-circle p-1 d-flex align-items-center justify-content-center shadow-sm hover-shadow" title="Flipkart" style={{ backgroundColor: '#eaf1fe', width: '36px', height: '36px' }}>
                                                    <img src={flipkart} alt="Flipkart" className="w-100 h-100 object-fit-contain" />
                                                </a>
                                            )}

                                            {product.amazonUrl && (
                                                <a href={product.amazonUrl} target="_blank" rel="noopener noreferrer" className="btn btn-sm btn-light rounded-circle p-1 d-flex align-items-center justify-content-center shadow-sm hover-shadow" title="Amazon" style={{ backgroundColor: '#fff5e6', width: '36px', height: '36px' }}>
                                                    <img src={amazon} alt="Amazon" className="w-100 h-100 object-fit-contain" />
                                                </a>
                                            )}

                                            {product.meeshoUrl && (
                                                <a href={product.meeshoUrl} target="_blank" rel="noopener noreferrer" className="btn btn-sm btn-light rounded-circle p-1 d-flex align-items-center justify-content-center shadow-sm hover-shadow" title="Meesho" style={{ backgroundColor: '#fdebf4', width: '36px', height: '36px' }}>
                                                    <img src={meesho} alt="Meesho" className="w-100 h-100 object-fit-contain" />
                                                </a>
                                            )}

                                            {product.websiteUrl && (
                                                <a href={product.websiteUrl} target="_blank" rel="noopener noreferrer" className="btn btn-sm btn-light rounded-circle p-1 d-flex align-items-center justify-content-center shadow-sm hover-shadow" title="Website" style={{ backgroundColor: '#f0f0f0', width: '36px', height: '36px' }}>
                                                    <img src={simple} alt="Website" className="w-100 h-100 object-fit-contain" />
                                                </a>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default ProductsShowcase;
