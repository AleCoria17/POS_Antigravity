import React, { useEffect, useState } from 'react';
import { Plus, Search, Edit, Trash2, Package, Filter } from 'lucide-react';
import useInventoryStore from '../stores/inventoryStore';
import useAuthStore from '../stores/authStore';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import Modal from '../components/ui/Modal';
import Badge from '../components/ui/Badge';
import { useToast } from '../components/ui/Toast';

function ProductForm({ product, categories, onSubmit, onCancel, tenantId }) {
    const [form, setForm] = useState({
        name: product?.name || '',
        sku: product?.sku || '',
        barcode: product?.barcode || '',
        price: product?.price || '',
        cost: product?.cost || '',
        is_fractional: product?.is_fractional || false,
        current_stock: product?.current_stock || '',
        min_stock: product?.min_stock || '',
        category_id: product?.category_id || '',
        tenant_id: tenantId,
    });

    const handleChange = (field) => (e) => {
        const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
        setForm((prev) => ({ ...prev, [field]: value }));
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        onSubmit(form);
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-4">
            <Input label="Nombre del producto" value={form.name} onChange={handleChange('name')} required />
            <div className="grid grid-cols-2 gap-4">
                <Input label="SKU" value={form.sku} onChange={handleChange('sku')} />
                <Input label="Código de barras" value={form.barcode} onChange={handleChange('barcode')} />
            </div>
            <div className="grid grid-cols-2 gap-4">
                <Input label="Precio" type="number" step="0.0001" value={form.price} onChange={handleChange('price')} required />
                <Input label="Costo" type="number" step="0.0001" value={form.cost} onChange={handleChange('cost')} />
            </div>
            <div>
                <label className="text-sm font-medium text-surface-700 mb-1.5 block">Categoría</label>
                <select
                    value={form.category_id}
                    onChange={handleChange('category_id')}
                    className="w-full rounded-lg border border-surface-300 bg-white px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                >
                    <option value="">Sin categoría</option>
                    {categories.map((cat) => (
                        <option key={cat.id} value={cat.id}>
                            {'—'.repeat(cat.level)} {cat.name}
                        </option>
                    ))}
                </select>
            </div>
            <div className="grid grid-cols-2 gap-4">
                <Input label="Stock actual" type="number" step="0.0001" value={form.current_stock} onChange={handleChange('current_stock')} />
                <Input label="Stock mínimo (alerta)" type="number" step="0.0001" value={form.min_stock} onChange={handleChange('min_stock')} />
            </div>
            <div className="flex items-center gap-2">
                <input
                    type="checkbox"
                    id="is_fractional"
                    checked={form.is_fractional}
                    onChange={handleChange('is_fractional')}
                    className="w-4 h-4 rounded border-surface-300 text-brand-600 focus:ring-brand-500"
                />
                <label htmlFor="is_fractional" className="text-sm text-surface-700">
                    Venta por peso/fracción (kg, litros, etc.)
                </label>
            </div>
            <div className="flex gap-3 justify-end pt-4 border-t border-surface-200">
                <Button type="button" variant="secondary" onClick={onCancel}>Cancelar</Button>
                <Button type="submit">{product ? 'Guardar Cambios' : 'Agregar Producto'}</Button>
            </div>
        </form>
    );
}

function CategoryManager({ categories, onAdd, onDelete, tenantId }) {
    const [newName, setNewName] = useState('');
    const [parentId, setParentId] = useState('');

    const handleAdd = (e) => {
        e.preventDefault();
        if (!newName.trim()) return;
        const level = parentId ? (categories.find((c) => c.id === parentId)?.level || 0) + 1 : 0;
        onAdd({ name: newName.trim(), parent_id: parentId || null, level, tenant_id: tenantId });
        setNewName('');
        setParentId('');
    };

    const buildTree = (items, parent = null, depth = 0) => {
        return items
            .filter((item) => item.parent_id === parent)
            .map((item) => (
                <React.Fragment key={item.id}>
                    <div className="flex items-center justify-between py-2 px-3 hover:bg-surface-50 rounded-lg group">
                        <span className="text-sm text-surface-700" style={{ paddingLeft: `${depth * 20}px` }}>
                            {depth > 0 && <span className="text-surface-300 mr-2">└</span>}
                            {item.name}
                        </span>
                        <button
                            onClick={() => onDelete(item.id)}
                            className="opacity-0 group-hover:opacity-100 p-1 text-red-400 hover:text-red-600 transition-all"
                        >
                            <Trash2 size={14} />
                        </button>
                    </div>
                    {buildTree(items, item.id, depth + 1)}
                </React.Fragment>
            ));
    };

    return (
        <div className="space-y-4">
            <form onSubmit={handleAdd} className="flex gap-2">
                <Input
                    placeholder="Nombre de la categoría"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    className="flex-1"
                />
                <select
                    value={parentId}
                    onChange={(e) => setParentId(e.target.value)}
                    className="rounded-lg border border-surface-300 bg-white px-3 py-2 text-sm"
                >
                    <option value="">Raíz</option>
                    {categories.map((cat) => (
                        <option key={cat.id} value={cat.id}>
                            {'—'.repeat(cat.level)} {cat.name}
                        </option>
                    ))}
                </select>
                <Button type="submit" icon={Plus}>Añadir</Button>
            </form>
            <div className="border border-surface-200 rounded-xl divide-y divide-surface-100">
                {categories.length === 0 ? (
                    <p className="text-center text-surface-400 py-6 text-sm">No hay categorías creadas</p>
                ) : (
                    buildTree(categories)
                )}
            </div>
        </div>
    );
}

export default function Inventario() {
    const {
        products, categories, loadingProducts,
        fetchProducts, fetchCategories,
        addProduct, updateProduct, deleteProduct,
        addCategory, deleteCategory,
        getStockLevel,
    } = useInventoryStore();
    const { profile } = useAuthStore();
    const toast = useToast();

    const [searchQuery, setSearchQuery] = useState('');
    const [categoryFilter, setCategoryFilter] = useState('');
    const [showProductModal, setShowProductModal] = useState(false);
    const [showCategoryModal, setShowCategoryModal] = useState(false);
    const [editingProduct, setEditingProduct] = useState(null);

    useEffect(() => {
        fetchProducts();
        fetchCategories();
    }, []);

    const tenantId = profile?.tenant_id;

    const filteredProducts = products.filter((p) => {
        const matchesSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            (p.sku && p.sku.toLowerCase().includes(searchQuery.toLowerCase())) ||
            (p.barcode && p.barcode.includes(searchQuery));
        const matchesCategory = !categoryFilter || p.category_id === categoryFilter;
        return matchesSearch && matchesCategory;
    });

    const handleAddProduct = async (form) => {
        const { error } = await addProduct(form);
        if (error) {
            toast(error.message, 'error');
        } else {
            toast('Producto agregado exitosamente', 'success');
            setShowProductModal(false);
        }
    };

    const handleUpdateProduct = async (form) => {
        const { error } = await updateProduct(editingProduct.id, form);
        if (error) {
            toast(error.message, 'error');
        } else {
            toast('Producto actualizado', 'success');
            setEditingProduct(null);
        }
    };

    const handleDeleteProduct = async (id) => {
        const { error } = await deleteProduct(id);
        if (error) {
            toast(error.message, 'error');
        } else {
            toast('Producto eliminado', 'success');
        }
    };

    const handleAddCategory = async (cat) => {
        const { error } = await addCategory(cat);
        if (error) toast(error.message, 'error');
        else toast('Categoría creada', 'success');
    };

    const handleDeleteCategory = async (id) => {
        const { error } = await deleteCategory(id);
        if (error) toast(error.message, 'error');
        else toast('Categoría eliminada', 'success');
    };

    const stockBadge = (product) => {
        const level = getStockLevel(product);
        if (level === 'critical') return <Badge variant="danger" dot>Sin Stock</Badge>;
        if (level === 'warning') return <Badge variant="warning" dot>Stock Bajo</Badge>;
        return <Badge variant="success" dot>OK</Badge>;
    };

    const formatCurrency = (amount) =>
        new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS' }).format(amount);

    return (
        <div className="p-6 lg:p-8 animate-fade-in">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
                <div>
                    <h1 className="text-2xl font-bold text-surface-900">Inventario</h1>
                    <p className="text-surface-500 text-sm mt-1">{products.length} productos registrados</p>
                </div>
                <div className="flex gap-2">
                    <Button variant="secondary" icon={Filter} onClick={() => setShowCategoryModal(true)}>
                        Categorías
                    </Button>
                    <Button icon={Plus} onClick={() => setShowProductModal(true)}>
                        Nuevo Producto
                    </Button>
                </div>
            </div>

            {/* Filters */}
            <div className="flex flex-col sm:flex-row gap-3 mb-6">
                <Input
                    icon={Search}
                    placeholder="Buscar por nombre, SKU o código..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="flex-1"
                />
                <select
                    value={categoryFilter}
                    onChange={(e) => setCategoryFilter(e.target.value)}
                    className="rounded-lg border border-surface-300 bg-white px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                >
                    <option value="">Todas las categorías</option>
                    {categories.map((cat) => (
                        <option key={cat.id} value={cat.id}>
                            {'—'.repeat(cat.level)} {cat.name}
                        </option>
                    ))}
                </select>
            </div>

            {/* Products Table */}
            <div className="bg-white rounded-xl border border-surface-200 overflow-hidden">
                {loadingProducts ? (
                    <div className="flex justify-center py-12">
                        <div className="w-8 h-8 border-3 border-brand-200 border-t-brand-600 rounded-full animate-spin" />
                    </div>
                ) : filteredProducts.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-16 text-surface-400">
                        <Package size={48} strokeWidth={1} className="mb-4" />
                        <p className="text-lg font-medium">No se encontraron productos</p>
                        <p className="text-sm mt-1">Agrega tu primer producto para comenzar</p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead className="bg-surface-50 border-b border-surface-200">
                                <tr>
                                    <th className="text-left py-3 px-4 font-semibold text-surface-600">Producto</th>
                                    <th className="text-left py-3 px-4 font-semibold text-surface-600 hidden sm:table-cell">Categoría</th>
                                    <th className="text-right py-3 px-4 font-semibold text-surface-600">Precio</th>
                                    <th className="text-right py-3 px-4 font-semibold text-surface-600">Stock</th>
                                    <th className="text-center py-3 px-4 font-semibold text-surface-600">Estado</th>
                                    <th className="text-right py-3 px-4 font-semibold text-surface-600">Acciones</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-surface-100">
                                {filteredProducts.map((product) => (
                                    <tr key={product.id} className="hover:bg-surface-50 transition-colors">
                                        <td className="py-3 px-4">
                                            <p className="font-medium text-surface-900">{product.name}</p>
                                            <p className="text-xs text-surface-400 mt-0.5">
                                                {product.sku && `SKU: ${product.sku}`}
                                                {product.barcode && ` • ${product.barcode}`}
                                            </p>
                                        </td>
                                        <td className="py-3 px-4 text-surface-600 hidden sm:table-cell">
                                            {product.categories?.name || '—'}
                                        </td>
                                        <td className="py-3 px-4 text-right font-semibold text-surface-900">
                                            {formatCurrency(product.price)}
                                        </td>
                                        <td className="py-3 px-4 text-right text-surface-600">
                                            {Number(product.current_stock)}
                                            {product.is_fractional && ' kg'}
                                        </td>
                                        <td className="py-3 px-4 text-center">{stockBadge(product)}</td>
                                        <td className="py-3 px-4 text-right">
                                            <div className="flex items-center justify-end gap-1">
                                                <button
                                                    onClick={() => setEditingProduct(product)}
                                                    className="p-1.5 rounded-lg text-surface-400 hover:text-brand-600 hover:bg-brand-50 transition-colors"
                                                >
                                                    <Edit size={15} />
                                                </button>
                                                <button
                                                    onClick={() => handleDeleteProduct(product.id)}
                                                    className="p-1.5 rounded-lg text-surface-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                                                >
                                                    <Trash2 size={15} />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {/* New Product Modal */}
            <Modal isOpen={showProductModal} onClose={() => setShowProductModal(false)} title="Nuevo Producto" size="lg">
                <ProductForm categories={categories} onSubmit={handleAddProduct} onCancel={() => setShowProductModal(false)} tenantId={tenantId} />
            </Modal>

            {/* Edit Product Modal */}
            <Modal isOpen={!!editingProduct} onClose={() => setEditingProduct(null)} title="Editar Producto" size="lg">
                {editingProduct && (
                    <ProductForm product={editingProduct} categories={categories} onSubmit={handleUpdateProduct} onCancel={() => setEditingProduct(null)} tenantId={tenantId} />
                )}
            </Modal>

            {/* Categories Modal */}
            <Modal isOpen={showCategoryModal} onClose={() => setShowCategoryModal(false)} title="Gestionar Categorías" size="lg">
                <CategoryManager categories={categories} onAdd={handleAddCategory} onDelete={handleDeleteCategory} tenantId={tenantId} />
            </Modal>
        </div>
    );
}
