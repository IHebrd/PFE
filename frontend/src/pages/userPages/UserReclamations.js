// src/pages/userPages/UserReclamations.js
import React, { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Building2,
  CheckCircle,
  Clock,
  FileText,
  ImagePlus,
  Layers,
  MessageSquare,
  Plus,
  Send,
  Trash2,
  UploadCloud,
  X
} from 'lucide-react';
import UserLayout from '../../components/UserLayout';
import './UserReclamations.css';

function UserReclamations() {
  const navigate = useNavigate();
  const location = useLocation();
  const { id } = useParams();
  const isCreatePage = location.pathname.endsWith('/new');

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [reclamations, setReclamations] = useState([]);
  const [organizations, setOrganizations] = useState([]);
  const [selectedReclamation, setSelectedReclamation] = useState(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [tracking, setTracking] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [cancelData, setCancelData] = useState({ reason: '' });
  const [mediaFiles, setMediaFiles] = useState([]);

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    type: 'autre',
    urgency: 'normal',
    organization_ids: [],
    amount: 0,
    location_lat: null,
    location_lng: null
  });

  const reclamationTypes = [
    { value: 'electrique', label: 'Electrique' },
    { value: 'plomberie', label: 'Plomberie' },
    { value: 'numerique', label: 'Numerique' },
    { value: 'securite', label: 'Securite' },
    { value: 'voirie', label: 'Voirie' },
    { value: 'autre', label: 'Autre' }
  ];

  const urgencyLevels = [
    { value: 'normal', label: 'Normale', color: '#38bdf8' },
    { value: 'urgent', label: 'Urgente', color: '#f59e0b' },
    { value: 'tres_urgent', label: 'Tres urgente', color: '#ef4444' }
  ];

  useEffect(() => {
    fetchReclamations();
    fetchOrganizations();
    if (id && id !== 'new') {
      fetchReclamationDetail(id);
      fetchTracking(id);
      fetchMessages(id);
    }
  }, [id]);

  const stats = useMemo(() => ({
    total: reclamations.length,
    pending: reclamations.filter(r => r.status === 'pending').length,
    inProgress: reclamations.filter(r => r.status === 'in_progress').length,
    resolved: reclamations.filter(r => ['validated'].includes(r.status)).length
  }), [reclamations]);

  const authHeaders = () => ({
    Authorization: `Bearer ${localStorage.getItem('userToken')}`
  });

  const fetchReclamations = async () => {
    try {
      const response = await fetch('http://localhost:5000/api/user/reclamations?page=1&limit=50', {
        headers: authHeaders()
      });
      const data = await response.json();
      if (response.ok && data.success) {
        setReclamations(data.data.reclamations || []);
      } else {
        setReclamations([]);
        setError(data?.error?.message || data?.message || 'Impossible de charger les reclamations');
      }
    } catch (err) {
      setReclamations([]);
      setError('Impossible de charger les reclamations');
    } finally {
      setLoading(false);
    }
  };

  const fetchOrganizations = async () => {
    try {
      const response = await fetch('http://localhost:5000/api/user/organizations', {
        headers: authHeaders()
      });
      const data = await response.json();
      if (response.ok && data.success) {
        setOrganizations(data.data.organizations || []);
      } else {
        setOrganizations([]);
        setError(data?.error?.message || data?.message || 'Impossible de charger les organisations');
      }
    } catch (err) {
      setOrganizations([]);
      setError('Impossible de charger les organisations');
    }
  };

  const fetchReclamationDetail = async (reclamationId) => {
    try {
      const response = await fetch(`http://localhost:5000/api/user/reclamations/${reclamationId}`, {
        headers: authHeaders()
      });
      const data = await response.json();
      if (response.ok && data.success) setSelectedReclamation(data.data);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchTracking = async (reclamationId) => {
    try {
      const response = await fetch(`http://localhost:5000/api/user/reclamations/${reclamationId}/tracking`, {
        headers: authHeaders()
      });
      const data = await response.json();
      if (response.ok && data.success) {
        setTracking(data.data);
      } else {
        setTracking({ timeline: [{ status: 'pending', date: new Date().toISOString(), description: 'Reclamation deposee' }] });
      }
    } catch (err) {
      setTracking({ timeline: [{ status: 'pending', date: new Date().toISOString(), description: 'Reclamation deposee' }] });
    }
  };

  const fetchMessages = async (reclamationId) => {
    try {
      const response = await fetch(`http://localhost:5000/api/user/reclamations/${reclamationId}/messages`, {
        headers: authHeaders()
      });
      const data = await response.json();
      setMessages(response.ok && data.success ? data.data.messages || [] : []);
    } catch (err) {
      setMessages([]);
    }
  };

  const handleOrganizationSelect = (orgId) => {
    setFormData(current => ({
      ...current,
      organization_ids: current.organization_ids.includes(orgId)
        ? current.organization_ids.filter(id => id !== orgId)
        : [...current.organization_ids, orgId]
    }));
  };

  const handleMediaChange = (event) => {
    setMediaFiles(Array.from(event.target.files || []));
  };

  const removeMediaFile = (index) => {
    setMediaFiles(files => files.filter((_, fileIndex) => fileIndex !== index));
  };

  const resetForm = () => {
    setFormData({
      title: '',
      description: '',
      type: 'autre',
      urgency: 'normal',
      organization_ids: [],
      amount: 0,
      location_lat: null,
      location_lng: null
    });
    setMediaFiles([]);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setSuccess('');

    if (!formData.title.trim()) return setError('Le titre est requis');
    if (!formData.description.trim()) return setError('La description est requise');
    if (formData.organization_ids.length === 0) return setError('Selectionnez au moins une organisation');

    const payload = new FormData();
    payload.append('title', formData.title.trim());
    payload.append('description', formData.description.trim());
    payload.append('type', formData.type);
    payload.append('urgency', formData.urgency);
    payload.append('amount', formData.amount || 0);
    payload.append('organization_ids', JSON.stringify(formData.organization_ids));
    mediaFiles.forEach(file => payload.append('proofs', file));

    try {
      setSubmitting(true);
      const response = await fetch('http://localhost:5000/api/user/reclamations', {
        method: 'POST',
        headers: authHeaders(),
        body: payload
      });
      const data = await response.json();

      if (response.status === 201 && data.success) {
        setSuccess('Reclamation deposee avec succes');
        resetForm();
        await fetchReclamations();
        setTimeout(() => navigate('/user/reclamations'), 900);
      } else {
        setError(data?.error?.message || data?.message || 'Erreur lors du depot');
      }
    } catch (err) {
      setError('Erreur de connexion');
    } finally {
      setSubmitting(false);
    }
  };

  const openDetails = async (reclamation) => {
    setSelectedReclamation(reclamation);
    setShowDetailModal(true);
    await Promise.all([
      fetchReclamationDetail(reclamation.id),
      fetchTracking(reclamation.id),
      fetchMessages(reclamation.id)
    ]);
  };

  const handleSendMessage = async () => {
    if (!newMessage.trim() || !selectedReclamation?.id) return;

    try {
      const response = await fetch(`http://localhost:5000/api/user/reclamations/${selectedReclamation.id}/messages`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...authHeaders()
        },
        body: JSON.stringify({ message: newMessage.trim() })
      });

      const data = await response.json();
      if (response.status === 201 && data.success) {
        setNewMessage('');
        fetchMessages(selectedReclamation.id);
      } else {
        setError("Erreur lors de l'envoi");
      }
    } catch (err) {
      setError('Erreur de connexion');
    }
  };

  const handleCancel = async () => {
    if (!cancelData.reason.trim()) return setError('Veuillez fournir une raison');

    try {
      const response = await fetch(`http://localhost:5000/api/user/reclamations/${selectedReclamation?.id}/cancel`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...authHeaders()
        },
        body: JSON.stringify({ reason: cancelData.reason.trim() })
      });
      const data = await response.json();

      if (response.ok && data.success) {
        setSuccess('Reclamation annulee avec succes');
        setShowCancelModal(false);
        setCancelData({ reason: '' });
        fetchReclamations();
      } else {
        setError(data?.error?.message || data?.message || "Impossible d'annuler");
      }
    } catch (err) {
      setError('Erreur de connexion');
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'Date inconnue';
    return new Date(dateString).toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getStatusBadge = (status) => {
    const statuses = {
      pending: { label: 'En attente', className: 'rms-badge-pending', icon: <Clock size={13} /> },
      in_progress: { label: 'En cours', className: 'rms-badge-progress', icon: <Clock size={13} /> },
      validated: { label: 'Resolue', className: 'rms-badge-validated', icon: <CheckCircle size={13} /> },
      resolved: { label: 'Resolue', className: 'rms-badge-validated', icon: <CheckCircle size={13} /> },
      archived: { label: 'Archivee', className: 'rms-badge-archived', icon: <X size={13} /> },
      failed: { label: 'Echouee', className: 'rms-badge-failed', icon: <X size={13} /> }
    };
    const current = statuses[status] || statuses.pending;
    return <span className={`rms-badge ${current.className}`}>{current.icon}{current.label}</span>;
  };

  const getUrgencyBadge = (urgency) => {
    const current = urgencyLevels.find(level => level.value === urgency) || urgencyLevels[0];
    return <span className="urgency-badge" style={{ '--accent': current.color }}>{current.label}</span>;
  };

  const renderCreatePage = () => (
    <div className="user-reclamation-new-page">
      <div className="rms-page-header">
        <div className="rms-page-title">
          <div className="rms-title-icon"><FileText /></div>
          <div>
            <h1>Nouvelle reclamation</h1>
            <p>Titre, description, type, urgence, preuve visuelle, puis organisation.</p>
          </div>
        </div>
        <button className="rms-btn rms-btn-ghost" onClick={() => navigate('/user/reclamations')}>
          <ArrowLeft size={16} /> Retour
        </button>
      </div>

      {error && <div className="rms-alert rms-alert-error"><AlertCircle size={18} />{error}<button className="rms-alert-close" onClick={() => setError('')}><X size={16} /></button></div>}
      {success && <div className="rms-alert rms-alert-success"><CheckCircle size={18} />{success}</div>}

      <form className="user-reclamation-form-shell" onSubmit={handleSubmit}>
        <div className="user-reclamation-form-main">
          <section className="rms-card user-reclamation-section">
            <div className="user-form-step">
              <span>1</span>
              <div>
                <h2>Titre et description</h2>
                <p>Expliquez le probleme de facon claire.</p>
              </div>
            </div>

            <div className="rms-form-group">
              <label>Titre <span className="req">*</span></label>
              <input
                className="rms-input user-form-input-lg"
                value={formData.title}
                onChange={event => setFormData({ ...formData, title: event.target.value })}
                placeholder="Ex: Fuite d'eau devant l'immeuble"
                required
              />
            </div>

            <div className="rms-form-group">
              <label>Description <span className="req">*</span></label>
              <textarea
                className="rms-textarea user-form-textarea-lg"
                rows="7"
                value={formData.description}
                onChange={event => setFormData({ ...formData, description: event.target.value })}
                placeholder="Lieu, impact, depuis quand, details visibles..."
                required
              />
            </div>
          </section>

          <section className="rms-card user-reclamation-section">
            <div className="user-form-step">
              <span>2</span>
              <div>
                <h2>Type et urgence</h2>
                <p>Choisissez la categorie et le niveau de priorite.</p>
              </div>
            </div>

            <div className="user-choice-grid">
              {reclamationTypes.map(type => (
                <button
                  key={type.value}
                  type="button"
                  className={`user-choice-card ${formData.type === type.value ? 'active' : ''}`}
                  onClick={() => setFormData({ ...formData, type: type.value })}
                >
                  <Layers size={18} />
                  <span>{type.label}</span>
                </button>
              ))}
            </div>

            <div className="user-urgency-row">
              {urgencyLevels.map(level => (
                <button
                  key={level.value}
                  type="button"
                  className={`user-urgency-chip ${formData.urgency === level.value ? 'active' : ''}`}
                  style={{ '--accent': level.color }}
                  onClick={() => setFormData({ ...formData, urgency: level.value })}
                >
                  {level.label}
                </button>
              ))}
            </div>
          </section>

          <section className="rms-card user-reclamation-section">
            <div className="user-form-step">
              <span>3</span>
              <div>
                <h2>Photo ou video</h2>
                <p>Ajoutez une image ou une video pour aider le traitement.</p>
              </div>
            </div>

            <label className="user-upload-zone" htmlFor="reclamation-media">
              <UploadCloud size={30} />
              <strong>Uploader des fichiers</strong>
              <span>Images ou videos, jusqu'a 10 fichiers.</span>
              <input id="reclamation-media" type="file" accept="image/*,video/*" multiple onChange={handleMediaChange} />
            </label>

            {mediaFiles.length > 0 && (
              <div className="user-media-list">
                {mediaFiles.map((file, index) => (
                  <div className="user-media-item" key={`${file.name}-${index}`}>
                    <ImagePlus size={16} />
                    <span>{file.name}</span>
                    <small>{(file.size / 1024 / 1024).toFixed(2)} MB</small>
                    <button type="button" onClick={() => removeMediaFile(index)} aria-label="Supprimer le fichier">
                      <Trash2 size={15} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        <aside className="rms-card user-reclamation-side">
          <div className="user-form-step compact">
            <span>4</span>
            <div>
              <h2>Organisation</h2>
              <p>Selectionnez au moins une organisation.</p>
            </div>
          </div>

          <div className="user-org-select-list">
            {organizations.map(org => (
              <label key={org.id} className={`user-org-option ${formData.organization_ids.includes(org.id) ? 'active' : ''}`}>
                <input
                  type="checkbox"
                  checked={formData.organization_ids.includes(org.id)}
                  onChange={() => handleOrganizationSelect(org.id)}
                />
                <span className="user-org-option-icon"><Building2 size={18} /></span>
                <span>
                  <strong>{org.name}</strong>
                  <small>{org.type || 'Organisation'}</small>
                </span>
              </label>
            ))}
          </div>

          <button type="submit" className="rms-btn rms-btn-primary user-submit-claim" disabled={submitting}>
            {submitting ? <span className="rms-spinner tiny" /> : <Send size={17} />}
            {submitting ? 'Envoi...' : 'Deposer la reclamation'}
          </button>
        </aside>
      </form>
    </div>
  );

  if (loading && !reclamations.length) {
    return (
      <UserLayout title="Mes Reclamations">
        <div className="user-reclamations-loading">
          <div className="spinner" />
          <p>Chargement...</p>
        </div>
      </UserLayout>
    );
  }

  return (
    <UserLayout title="Mes Reclamations">
      <div className="user-reclamations-container">
        {isCreatePage ? renderCreatePage() : (
          <>
            <div className="user-reclamations-header">
              <div className="header-left">
                <button className="back-btn" onClick={() => navigate('/user/dashboard')}><ArrowLeft size={16} /> Retour</button>
                <h1>Mes Reclamations</h1>
              </div>
              <button className="btn-primary" onClick={() => navigate('/user/reclamations/new')}>
                <Plus size={16} /> Nouvelle reclamation
              </button>
            </div>

            {error && <div className="alert-error">{error}<button onClick={() => setError('')}><X size={16} /></button></div>}
            {success && <div className="alert-success">{success}</div>}

            <div className="reclamations-stats">
              <div className="stat-card"><div className="stat-number">{stats.total}</div><div className="stat-label">Total</div></div>
              <div className="stat-card"><div className="stat-number">{stats.pending}</div><div className="stat-label">En attente</div></div>
              <div className="stat-card"><div className="stat-number">{stats.inProgress}</div><div className="stat-label">En cours</div></div>
              <div className="stat-card"><div className="stat-number">{stats.resolved}</div><div className="stat-label">Resolues</div></div>
            </div>

            <div className="reclamations-list">
              {reclamations.length === 0 ? (
                <div className="empty-state">
                  <FileText size={46} />
                  <p>Aucune reclamation</p>
                  <button className="btn-primary" onClick={() => navigate('/user/reclamations/new')}>Deposer une reclamation</button>
                </div>
              ) : (
                reclamations.map(reclamation => (
                  <div key={reclamation.id} className="reclamation-card" onClick={() => openDetails(reclamation)}>
                    <div className="card-header">
                      <div className="card-title">
                        <strong>{reclamation.title}</strong>
                        {getUrgencyBadge(reclamation.urgency)}
                      </div>
                      <div className="card-date">{formatDate(reclamation.created_at)}</div>
                    </div>
                    <div className="card-body">
                      <p>{reclamation.description?.substring(0, 130)}{reclamation.description?.length > 130 ? '...' : ''}</p>
                    </div>
                    <div className="card-footer">
                      <div className="card-type">{reclamationTypes.find(t => t.value === reclamation.type)?.label || reclamation.type}</div>
                      {getStatusBadge(reclamation.status)}
                    </div>
                  </div>
                ))
              )}
            </div>
          </>
        )}

        {showDetailModal && selectedReclamation && (
          <div className="modal-overlay" onClick={() => setShowDetailModal(false)}>
            <div className="modal-content-xlarge" onClick={event => event.stopPropagation()}>
              <div className="modal-header">
                <h2>{selectedReclamation.title}</h2>
                <button className="modal-close" onClick={() => setShowDetailModal(false)}><X size={18} /></button>
              </div>
              <div className="modal-body">
                <div className="detail-section">
                  <h3>Informations</h3>
                  <div className="detail-grid">
                    <div><label>Statut</label>{getStatusBadge(selectedReclamation.status)}</div>
                    <div><label>Urgence</label>{getUrgencyBadge(selectedReclamation.urgency)}</div>
                    <div><label>Type</label>{reclamationTypes.find(t => t.value === selectedReclamation.type)?.label || selectedReclamation.type}</div>
                    <div><label>Date</label>{formatDate(selectedReclamation.created_at)}</div>
                  </div>
                  <p className="description-text">{selectedReclamation.description}</p>
                </div>

                <div className="detail-section">
                  <h3>Suivi</h3>
                  <div className="timeline">
                    {(tracking?.timeline || []).map((item, index) => (
                      <div key={index} className="timeline-item">
                        <div className="timeline-dot" />
                        <div>
                          <strong>{item.step || item.status}</strong>
                          <div>{formatDate(item.date)}</div>
                          {item.description && <small>{item.description}</small>}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="detail-section">
                  <h3>Messages</h3>
                  <div className="messages-list">
                    {messages.map(message => (
                      <div key={message.id} className={`message-item ${message.sender_type === 'user' || message.sender === 'user' ? 'user' : 'support'}`}>
                        <div className="message-sender">{message.sender_type === 'user' || message.sender === 'user' ? 'Moi' : 'Support'}</div>
                        <div className="message-text">{message.message}</div>
                        <div className="message-date">{formatDate(message.created_at)}</div>
                      </div>
                    ))}
                  </div>
                  <div className="message-input">
                    <MessageSquare size={18} />
                    <input
                      value={newMessage}
                      onChange={event => setNewMessage(event.target.value)}
                      placeholder="Ecrire un message..."
                      onKeyDown={event => event.key === 'Enter' && handleSendMessage()}
                    />
                    <button onClick={handleSendMessage}>Envoyer</button>
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                {selectedReclamation.status === 'pending' && (
                  <button className="btn-danger" onClick={() => { setShowDetailModal(false); setShowCancelModal(true); }}>
                    Annuler la reclamation
                  </button>
                )}
                <button className="btn-cancel" onClick={() => setShowDetailModal(false)}>Fermer</button>
              </div>
            </div>
          </div>
        )}

        {showCancelModal && selectedReclamation && (
          <div className="modal-overlay" onClick={() => setShowCancelModal(false)}>
            <div className="modal-content" onClick={event => event.stopPropagation()}>
              <div className="modal-header">
                <h2>Annuler la reclamation</h2>
                <button className="modal-close" onClick={() => setShowCancelModal(false)}><X size={18} /></button>
              </div>
              <div className="modal-body">
                <div className="form-group">
                  <label>Raison de l'annulation *</label>
                  <textarea
                    rows="3"
                    value={cancelData.reason}
                    onChange={event => setCancelData({ reason: event.target.value })}
                    placeholder="Expliquez pourquoi vous souhaitez annuler..."
                    required
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button className="btn-cancel" onClick={() => setShowCancelModal(false)}>Retour</button>
                <button className="btn-danger" onClick={handleCancel}>Confirmer</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </UserLayout>
  );
}

export default UserReclamations;
