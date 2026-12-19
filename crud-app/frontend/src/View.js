import React from 'react';
function ProductView({
                         items,
                         name,
                         setName,
                         description,
                         setDescription,
                         price,
                         setPrice,
                         editingId,
                         createItem,
                         updateItem,
                         deleteItem,
                         startEdit,
                         cancelEdit
                     }) {
    return (
        <>
            {/* This screen owns product editing; App supplies data and callbacks to keep API logic out of markup. */}
            <div className="container mt-4">
                <h1 className="text-center mb-4">Dashboard</h1>
                {/* Controlled inputs mirror App state so create, edit, and cancel stay in sync. */}
                <div className="row justify-content-center">
                    <div className="col-12 col-md-8 col-lg-6">
                        <div className="card shadow-sm mb-4">
                            <div className="card-body">
                                <h2 className="card-title text-center mb-4">{editingId ? 'Edit Item' : 'Add New Product'}</h2>
                                <div className="mb-3"><input type="text" className="form-control" placeholder="Name" value={name}
                                    onChange={(e) => setName(e.target.value)}/></div>
                                <div className="mb-3">
                                    <input type="text" className="form-control" placeholder="Description" value={description}
                                        onChange={(e) => setDescription(e.target.value)}/></div>
                                <div className="mb-3">
                                    <input type="number" min="0" step="0.01" className="form-control" placeholder="Price" value={price}
                                        onChange={(e) => setPrice(e.target.value)}/></div>
                                <div className="d-flex justify-content-center gap-2">
                                    {editingId ? (
                                        <>
                                            <button className="btn btn-primary" onClick={updateItem}>Update</button>
                                            <button className="btn btn-secondary" onClick={cancelEdit}>Cancel</button>
                                        </>
                                    ) : (<button className="btn btn-success" onClick={createItem}>Create</button>)}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
                {/* Only the signed-in user's items arrive here because FastAPI filters by token owner. */}
                <div className="row justify-content-center">
                    <div className="col-12 col-md-10 col-lg-8">
                        <h2 className="text-center mb-3">Listed Products</h2>
                        {items.length === 0 ? (
                            <p className="text-center text-muted">No items found</p>
                        ) : (
                            <ul className="list-unstyled">
                                {items.map(item => (
                                    <li key={item.id} className="card shadow-sm mb-3">
                                        <div className="card-body">
                                            <h3 className="card-title">{item.name}  - €{item.price}</h3>
                                            <p className="card-text">{item.description}</p>
                                            <div className="d-flex justify-content-end gap-2"><button className="btn btn-primary btn-sm" onClick={() => startEdit(item)}>Edit</button>
                                                <button className="btn btn-danger btn-sm" onClick={() => deleteItem(item.id)}>Delete</button>
                                            </div>
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>
                </div>
            </div>
        </>
    );
}

export default ProductView;
