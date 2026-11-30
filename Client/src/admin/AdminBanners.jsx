import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import DashboardBannerCarousel from "../components/DashboardBannerCarousel";
import AdminSidebar from "./components/AdminSidebar";
import AdminNavbar from "./components/AdminNavbar";
import { Plus, Edit2, Trash2, CheckCircle, XCircle } from "lucide-react";
import { SkeletonTable } from "@/components/ui/skeleton";
import { optimizeCloudinaryImage } from "../utils/imageOptimizer";

import "../css/admin/AdminLayout.css";
import "../css/admin/AdminBanners.css";

export default function AdminBanners() {
  const navigate = useNavigate();
  const [banners, setBanners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [editingBanner, setEditingBanner] = useState(null);
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    category: "",
    image: "",
    ctaLabel: "",
    ctaRoute: "",
    align: "left",
    isActive: true,
    order: 0
  });

  const fetchBanners = async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await axios.get(`${import.meta.env.VITE_API_URL || "http://localhost:5000"}/api/banners/all`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setBanners(res.data);
    } catch (error) {
      console.error(error);
      alert("Failed to load banners");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBanners();
  }, []);

  
  const handleImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    
    const formDataObj = new FormData();
    formDataObj.append("image", file);
    formDataObj.append("folder", "banners");
    
    setUploadingImage(true);
    try {
      const token = localStorage.getItem("token");
      const res = await axios.post(`${import.meta.env.VITE_API_URL || "http://localhost:5000"}/api/upload/image`, formDataObj, {
        headers: { 
          Authorization: `Bearer ${token}`,
          "Content-Type": "multipart/form-data"
        }
      });
      if (res.data && res.data.success) {
        setFormData(prev => ({ ...prev, image: res.data.imageUrl }));
      }
    } catch (error) {
      console.error(error);
      alert("Failed to upload image.");
    } finally {
      setUploadingImage(false);
    }
  };

  const handleOpenModal = (banner = null) => {
    if (banner) {
      setEditingBanner(banner);
      setFormData(banner);
    } else {
      setEditingBanner(null);
      setFormData({
        title: "", description: "", category: "", image: "",
        ctaLabel: "", ctaRoute: "", align: "left", isActive: true, order: 0
      });
    }
    setShowModal(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem("token");
      if (editingBanner) {
        await axios.put(`${import.meta.env.VITE_API_URL || "http://localhost:5000"}/api/banners/${editingBanner._id}`, formData, {
          headers: { Authorization: `Bearer ${token}` }
        });
        alert("Banner updated!");
      } else {
        await axios.post(`${import.meta.env.VITE_API_URL || "http://localhost:5000"}/api/banners`, formData, {
          headers: { Authorization: `Bearer ${token}` }
        });
        alert("Banner created!");
      }
      setShowModal(false);
      fetchBanners();
    } catch (error) {
      alert("Error saving banner");
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this banner?")) return;
    try {
      const token = localStorage.getItem("token");
      await axios.delete(`${import.meta.env.VITE_API_URL || "http://localhost:5000"}/api/banners/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      alert("Banner deleted");
      fetchBanners();
    } catch (error) {
      alert("Error deleting banner");
    }
  };

  return (
    <div className="admin-layout">
      <AdminSidebar />
      <div className="admin-main">
        <AdminNavbar title="Manage Banners" onNavigateBack={() => navigate("/admin/dashboard")} />
        <div className="admin-content">
          <div className="al-header">
            <h1 className="al-title">Manage Banners</h1>
            <button 
              className="create-quiz-pill-btn al-btn-primary" 
              onClick={() => handleOpenModal()}
              style={{
                background: "var(--primary)",
                color: "var(--primary-foreground, #ffffff)",
                display: "inline-flex",
                alignItems: "center",
                gap: "8px",
                padding: "9px 20px",
                borderRadius: "100px",
                border: "none",
                fontWeight: "600",
                fontSize: "13.5px",
                cursor: "pointer",
                boxShadow: "0 2px 8px rgba(0,0,0,0.15)"
              }}
            >
              <Plus size={16} style={{ color: "var(--primary-foreground, #ffffff)", stroke: "var(--primary-foreground, #ffffff)" }} /> Add Banner
            </button>
          </div>

      <div className="al-content-card">
        {loading ? (
          <SkeletonTable rows={4} columns={5} style={{ border: "none" }} />
        ) : banners.length === 0 ? (
          <p>No banners found. Create one to display it on the student dashboard.</p>
        ) : (
          <table className="al-table">
            <thead>
              <tr>
                <th>Image</th>
                <th>CTA</th>
                <th>Order</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {banners.map((b) => (
                <tr key={b._id}>
                  <td>
                    <img 
                      src={optimizeCloudinaryImage(b.image, { width: 160, height: 80, crop: 'fill' })} 
                      alt={b.title || "Banner thumbnail"} 
                      width={80}
                      height={40}
                      loading="lazy"
                      decoding="async"
                      style={{ width: '80px', height: '40px', objectFit: 'cover', borderRadius: '6px' }} 
                    />
                  </td>
                  <td>
                      {b.ctaLabel ? (
                        <>
                          <strong style={{ fontSize: '13px', color: 'var(--text-primary)' }}>{b.ctaLabel}</strong><br/>
                          <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>{b.ctaRoute || 'No Link'}</span>
                        </>
                      ) : (
                        <span style={{ 
                          fontSize: '11px', 
                          padding: '4px 10px', 
                          borderRadius: '20px', 
                          background: 'rgba(0, 0, 0, 0.05)', 
                          border: '1px solid var(--border-color)',
                          color: 'var(--text-primary)',
                          fontWeight: '600',
                          display: 'inline-block'
                        }}>
                          {b.ctaRoute ? `🔗 ${b.ctaRoute}` : 'No Link'}
                        </span>
                      )}
                    </td>
                  <td>{b.order}</td>
                  <td>
                    {b.isActive ? <CheckCircle size={16} color="#10B981" /> : <XCircle size={16} color="#EF4444" />}
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                      <button className="al-icon-btn al-edit-btn" onClick={() => handleOpenModal(b)} title="Edit"><Edit2 size={16}/></button>
                      <button className="al-icon-btn al-delete-btn" onClick={() => handleDelete(b._id)} title="Delete"><Trash2 size={16}/></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {showModal && (
        <div className="al-modal-overlay">
          <div className="al-modal" style={{ width: '500px' }}>
            <div className="al-modal-header">
              <h2>{editingBanner ? "Edit Banner" : "Create Banner"}</h2>
              <button className="al-close-btn" onClick={() => setShowModal(false)}><XCircle size={24}/></button>
            </div>
            <form onSubmit={handleSave} className="al-modal-body">
              <div className="al-form-group" style={{ gridColumn: '1 / -1', marginBottom: '20px' }}>
                <label style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                  <span style={{ fontSize: '13px', fontWeight: '600', color: 'var(--text-secondary)' }}>Live Preview</span>
                  <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>*Desktop View (Mobile will adapt automatically)</span>
                </label>
                <div style={{ pointerEvents: 'none', transform: 'scale(0.95)', transformOrigin: 'top center', marginBottom: '-10px', borderRadius: '12px', overflow: 'hidden' }}>
                  <DashboardBannerCarousel previewBanners={[{ ...formData, _id: 'preview' }]} />
                </div>
              </div>

              <div className="al-form-group">
                <label>Image URL (or Upload)</label>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <input type="text" required value={formData.image} onChange={e => setFormData({...formData, image: e.target.value})} className="al-input" style={{ flex: 1 }} placeholder="https://..." />
                  <label className="al-btn al-btn-secondary" style={{ cursor: uploadingImage ? 'wait' : 'pointer', margin: 0, whiteSpace: 'nowrap' }}>
                    {uploadingImage ? 'Uploading...' : 'Upload Image'}
                    <input type="file" accept="image/*" style={{ display: 'none' }} onChange={handleImageUpload} disabled={uploadingImage} />
                  </label>
                </div>
              </div>

              <div className="al-form-row">
                <div className="al-form-group">
                  <label>CTA Button Route (Link to Page)</label>
                  <input type="text" value={formData.ctaRoute} onChange={e => setFormData({...formData, ctaRoute: e.target.value})} className="al-input" placeholder="/dashboard/practice" />
                </div>
                <div className="al-form-group">
                  <label>Order (Lower = First)</label>
                  <input type="number" value={formData.order} onChange={e => setFormData({...formData, order: parseInt(e.target.value)})} className="al-input" />
                </div>
              </div>

              <div className="al-form-group" style={{ display: 'flex', alignItems: 'center', marginTop: '10px' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', margin: 0 }}>
                  <input type="checkbox" checked={formData.isActive} onChange={e => setFormData({...formData, isActive: e.target.checked})} style={{ width: '18px', height: '18px' }} />
                  Active (Visible to Students)
                </label>
              </div>

              <div className="al-modal-footer">
                <button 
                  type="button" 
                  className="al-btn al-btn-secondary" 
                  onClick={() => setShowModal(false)}
                  style={{
                    background: "var(--bg-input, #f3f4f6)",
                    color: "var(--text-primary)",
                    border: "1px solid var(--border-color)",
                    padding: "9px 18px",
                    borderRadius: "8px",
                    cursor: "pointer",
                    fontWeight: "600"
                  }}
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="al-btn al-btn-primary"
                  style={{
                    background: "var(--primary)",
                    color: "var(--primary-foreground, #ffffff)",
                    border: "none",
                    padding: "9px 20px",
                    borderRadius: "8px",
                    cursor: "pointer",
                    fontWeight: "600"
                  }}
                >
                  Save Banner
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
            </div>
      </div>
    </div>
  );
}
