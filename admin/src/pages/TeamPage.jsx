import { useState, useEffect } from "react";
import { apiClient, API_BASE_URL } from "@/lib/api-client";
import { Trash2, Edit, Upload, Loader2 } from "lucide-react";

// Same categories as the "Meet The Team" filter tabs on the website
const CATEGORIES = [
  "ABA/ Behavior Therapist",
  "International Supervisors",
  "Occupational Therapist",
  "Speech and Language Therapist",
];

const POSITIONS = [
  { value: "member", label: "Therapist / Team member" },
  { value: "founder", label: "Founder (own section at top)" },
  { value: "managing-director", label: "Managing Director (own section)" },
];

const EMPTY = { name: "", role: "", category: CATEGORIES[3], bio: "", image: "", isLeadership: false, order: 0, position: "member", message: "", fullBio: "", specialties: [] };

// Uploaded images are stored as /uploads/...; the website serves them from its own domain
const imageSrc = (src) => (src && src.startsWith("/uploads/") ? `${API_BASE_URL}${src}` : src);

export default function TeamPage() {
  const [team, setTeam] = useState([]);
  const [formData, setFormData] = useState(EMPTY);
  const [editingId, setEditingId] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  const fetchTeam = async () => {
    try {
      const res = await apiClient.get("/api/v1/team");
      setTeam(res.data.data || []);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchTeam();
  }, []);

  const resetForm = () => {
    setFormData(EMPTY);
    setEditingId(null);
  };

  const handleUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const body = new FormData();
      body.append("image", file);
      const res = await apiClient.post("/api/v1/images/upload", body, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setFormData((p) => ({ ...p, image: res.data.data.imageUrl }));
    } catch (err) {
      alert("Image upload failed");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    const { id, createdAt, updatedAt, ...payload } = formData;
    payload.order = Number(payload.order) || 0;
    payload.specialties = String(payload.specialtiesText ?? (payload.specialties || []).join(", "))
      .split(",").map((x) => x.trim()).filter(Boolean);
    delete payload.specialtiesText;
    try {
      if (editingId) {
        await apiClient.put(`/api/v1/team/${editingId}`, payload);
      } else {
        await apiClient.post("/api/v1/team", payload);
      }
      resetForm();
      fetchTeam();
    } catch (err) {
      alert("Error saving member");
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (member) => {
    setFormData({ ...EMPTY, ...member });
    setEditingId(member.id);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDelete = async (id) => {
    if (confirm("Delete this team member?")) {
      try {
        await apiClient.delete(`/api/v1/team/${id}`);
        fetchTeam();
      } catch (err) {
        alert("Error deleting member");
      }
    }
  };

  const field = "w-full border border-black/15 p-2 rounded-lg text-sm";

  return (
    <div>
      <h2 className="text-2xl font-bold mb-1">Manage Our Team</h2>
      <p className="text-sm text-gray-500 mb-6">Changes show on the website's Meet The Team page within about a minute.</p>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-1 bg-white p-4 rounded-xl shadow h-fit">
          <h3 className="font-bold mb-4">{editingId ? "Edit Member" : "Add Member"}</h3>
          <form onSubmit={handleSubmit} className="space-y-3">
            <input required type="text" placeholder="Name" className={field} value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} />
            <input required type="text" placeholder="Designation / Role" className={field} value={formData.role} onChange={(e) => setFormData({ ...formData, role: e.target.value })} />
            <select className={field} value={formData.category} onChange={(e) => setFormData({ ...formData, category: e.target.value })}>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            <select className={field} value={formData.position} onChange={(e) => setFormData({ ...formData, position: e.target.value })}>
              {POSITIONS.map((p) => (
                <option key={p.value} value={p.value}>{p.label}</option>
              ))}
            </select>
            <textarea rows={4} placeholder="Short bio" className={field} value={formData.bio} onChange={(e) => setFormData({ ...formData, bio: e.target.value })} />

            {formData.position !== "member" && (
              <>
                <textarea rows={3} placeholder="Message / quote (shown in quote marks)" className={field} value={formData.message} onChange={(e) => setFormData({ ...formData, message: e.target.value })} />
                <textarea rows={6} placeholder="Full bio (blank line = new paragraph)" className={field} value={formData.fullBio} onChange={(e) => setFormData({ ...formData, fullBio: e.target.value })} />
                <input type="text" placeholder="Specialties, comma separated" className={field} value={formData.specialtiesText ?? (formData.specialties || []).join(", ")} onChange={(e) => setFormData({ ...formData, specialtiesText: e.target.value })} />
              </>
            )}

            <div className="flex items-center gap-3">
              {formData.image ? (
                <img src={imageSrc(formData.image)} alt="" className="w-14 h-14 rounded-full object-cover border" />
              ) : (
                <div className="w-14 h-14 rounded-full bg-gray-100 border" />
              )}
              <label className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-black/15 text-sm cursor-pointer hover:bg-gray-50">
                {uploading ? <Loader2 size={16} className="animate-spin" /> : <Upload size={16} />}
                <span>{uploading ? "Uploading..." : "Upload photo"}</span>
                <input type="file" accept="image/*" className="hidden" onChange={handleUpload} disabled={uploading} />
              </label>
            </div>

            <label className="block text-xs text-gray-500">
              Display order (lower shows first)
              <input type="number" className={`${field} mt-1`} value={formData.order} onChange={(e) => setFormData({ ...formData, order: e.target.value })} />
            </label>
            <label className="flex items-center space-x-2 text-sm">
              <input type="checkbox" checked={formData.isLeadership} onChange={(e) => setFormData({ ...formData, isLeadership: e.target.checked })} />
              <span>Leadership</span>
            </label>
            <div className="flex gap-2">
              <button type="submit" disabled={saving || uploading} className="bg-primary text-white px-4 py-2 rounded-lg flex-1 disabled:opacity-60">
                {saving ? "Saving..." : "Save"}
              </button>
              {editingId && (
                <button type="button" onClick={resetForm} className="bg-gray-200 px-4 py-2 rounded-lg">Cancel</button>
              )}
            </div>
          </form>
        </div>
        <div className="md:col-span-2 space-y-3">
          {team.length === 0 && <p className="text-sm text-gray-500">No team members yet.</p>}
          {team.map((member) => (
            <div key={member.id} className="bg-white p-4 rounded-xl shadow flex items-center justify-between gap-4">
              <div className="flex items-center gap-4 min-w-0">
                {member.image ? (
                  <img src={imageSrc(member.image)} alt={member.name} className="w-12 h-12 rounded-full object-cover shrink-0" />
                ) : (
                  <div className="w-12 h-12 rounded-full bg-gray-100 shrink-0" />
                )}
                <div className="min-w-0">
                  <h4 className="font-bold truncate">
                    {member.name}{" "}
                    {member.isLeadership && <span className="text-xs bg-amber-100 text-amber-800 px-2 py-0.5 rounded">Leadership</span>}
                  </h4>
                  <p className="text-sm text-gray-600 truncate">{member.role}</p>
                  <p className="text-xs text-gray-400">{member.position === "founder" ? "Founder section" : member.position === "managing-director" ? "Managing Director section" : member.category} · order {member.order ?? 0}</p>
                </div>
              </div>
              <div className="flex gap-2 shrink-0">
                <button onClick={() => handleEdit(member)} className="text-blue-600 p-1"><Edit size={18} /></button>
                <button onClick={() => handleDelete(member.id)} className="text-red-600 p-1"><Trash2 size={18} /></button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
