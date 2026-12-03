import { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, useMapEvents, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { Camera, MapPin, AlertTriangle, CheckCircle2, Search } from 'lucide-react';
import api from '../services/api';

// Helper to compress image before upload
const compressImage = (file) => {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target.result;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const MAX_WIDTH = 800;
        const scaleSize = MAX_WIDTH / img.width;
        canvas.width = MAX_WIDTH;
        canvas.height = img.height * scaleSize;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        canvas.toBlob((blob) => {
          const newFile = new File([blob], file.name, { type: 'image/jpeg' });
          resolve(newFile);
        }, 'image/jpeg', 0.7);
      };
    };
  });
};

function LocationMarker({ position, setPosition }) {
  useMapEvents({
    click(e) {
      setPosition(e.latlng);
    },
  });
  return position === null ? null : <Marker position={position}></Marker>;
}

function SearchFlyer({ searchCoords }) {
  const map = useMap();
  useEffect(() => {
    if (searchCoords) {
      map.flyTo(searchCoords, 16);
    }
  }, [searchCoords, map]);
  return null;
}

export default function ReportIssue() {
  const [position, setPosition] = useState(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Road');
  const [severity, setSeverity] = useState('Medium');
  const [image, setImage] = useState(null);
  const [submitted, setSubmitted] = useState(false);
  const [duplicateWarning, setDuplicateWarning] = useState(false);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchCoords, setSearchCoords] = useState(null);
  const [uploading, setUploading] = useState(false);

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!searchQuery) return;
    try {
      const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${searchQuery}`);
      const data = await res.json();
      if (data.length > 0) {
        setSearchCoords([parseFloat(data[0].lat), parseFloat(data[0].lon)]);
      } else {
        alert("Location not found. Please try a different search.");
      }
    } catch (error) {
      console.error("Search error:", error);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!position) {
      setError("Please click on the map to select the location.");
      return;
    }

    setUploading(true);
    setError('');

    const formData = new FormData();
    formData.append('title', title);
    formData.append('category', category);
    formData.append('severity', severity);
    formData.append('lat', position.lat);
    formData.append('lng', position.lng);
    
    if (image) {
      const compressedImage = await compressImage(image);
      formData.append('image', compressedImage);
    }

    try {
      const response = await api.post('/reports', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      
      if (response.data.isDuplicate) {
        setDuplicateWarning(true);
        setTimeout(() => setDuplicateWarning(false), 6000);
      } else {
        setSubmitted(true);
        setTimeout(() => setSubmitted(false), 3000);
      }
      
      setTitle('');
      setPosition(null);
      setImage(null);
      
    } catch (error) {
      console.error("Error submitting report:", error);
      setError("Failed to submit. Please try a smaller image or check your connection.");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto">
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-slate-800">Report an Issue</h2>
        <p className="text-slate-500 mt-1">Help us improve the city by reporting infrastructure problems.</p>
      </div>

      {submitted && (
        <div className="mb-6 bg-emerald-50 text-emerald-700 p-4 rounded-2xl flex items-center gap-3 border border-emerald-200 animate-fade-in-up">
          <CheckCircle2 size={24} />
          <p className="font-medium">Report submitted successfully!</p>
        </div>
      )}

      {duplicateWarning && (
        <div className="mb-6 bg-orange-50 text-orange-700 p-4 rounded-2xl flex items-center gap-3 border border-orange-200 animate-fade-in-up">
          <AlertTriangle size={24} />
          <div>
            <p className="font-bold">Potential Duplicate Detected!</p>
            <p className="text-sm">A similar issue was already reported nearby. Your report is saved.</p>
          </div>
        </div>
      )}

      {error && (
        <div className="mb-6 bg-red-50 text-red-700 p-4 rounded-2xl flex items-center gap-3 border border-red-200">
          <AlertTriangle size={24} />
          <p className="font-medium">{error}</p>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        
        {/* Form */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2">Issue Title</label>
              <input type="text" required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Large pothole near main road" className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500 outline-none transition-all" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-2">Category</label>
                <select value={category} onChange={(e) => setCategory(e.target.value)} className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500 outline-none cursor-pointer">
                  <option value="Road">Road Damage</option>
                  <option value="Drainage">Drainage</option>
                  <option value="Electrical">Streetlight</option>
                  <option value="Water">Water Leakage</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-2">Severity</label>
                <select value={severity} onChange={(e) => setSeverity(e.target.value)} className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500 outline-none cursor-pointer">
                  <option value="Low">Low</option>
                  <option value="Medium">Medium</option>
                  <option value="High">High</option>
                  <option value="Critical">Critical</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2">Upload Photo</label>
              <div className="border-2 border-dashed border-slate-300 rounded-xl p-6 flex flex-col items-center justify-center text-slate-500 hover:bg-slate-50 transition-colors relative cursor-pointer">
                <input type="file" accept="image/*" onChange={(e) => setImage(e.target.files[0])} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" />
                <Camera size={32} className="mb-2 text-blue-500" />
                <span className="text-sm font-medium">{image ? image.name : "Click to upload an image"}</span>
                <span className="text-xs mt-1">JPG, PNG up to 20MB</span>
              </div>
            </div>
            <button type="submit" disabled={uploading} className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-xl shadow-lg shadow-blue-500/30 transition-all hover:-translate-y-0.5 disabled:opacity-50">
              {uploading ? 'Uploading...' : 'Submit Report'}
            </button>
          </form>
        </div>

        {/* Map Picker */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <MapPin className="text-red-500" />
              <h3 className="text-lg font-bold text-slate-800">Select Location</h3>
            </div>
          </div>
          
          <form onSubmit={handleSearch} className="relative mb-4">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
            <input 
              type="text" 
              placeholder="Search your area (e.g., Indiranagar)..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 outline-none"
            />
          </form>

          <p className="text-xs text-slate-500 mb-3">Search for your area, then click on the exact spot on the map below to drop a pin.</p>
          
          <div className="flex-1 rounded-xl overflow-hidden border border-slate-200 min-h-[300px]">
            <MapContainer center={[12.9716, 77.5946]} zoom={13} scrollWheelZoom={true}>
              <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
              <SearchFlyer searchCoords={searchCoords} />
              <LocationMarker position={position} setPosition={setPosition} />
            </MapContainer>
          </div>

          {position && (
            <div className="mt-4 p-3 bg-blue-50 text-blue-700 rounded-xl border border-blue-100 text-sm font-medium flex items-center gap-2">
              <AlertTriangle size={16} />
              Location selected: {position.lat.toFixed(4)}, {position.lng.toFixed(4)}
            </div>
          )}
        </div>

      </div>
    </div>
  );
}