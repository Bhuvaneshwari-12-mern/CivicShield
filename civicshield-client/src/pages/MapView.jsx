import { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { ShieldAlert, Filter, Loader2, Search } from 'lucide-react';
import L from 'leaflet';
import api from '../services/api';

// Fix Leaflet default icon issue
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

// Component to fly to a searched location
function SearchFlyer({ searchCoords }) {
  const map = useMap();
  useEffect(() => {
    if (searchCoords) {
      map.flyTo(searchCoords, 15);
    }
  }, [searchCoords, map]);
  return null;
}

export default function MapView() {
  const [filter, setFilter] = useState('All');
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchCoords, setSearchCoords] = useState(null);

  useEffect(() => {
    const fetchReports = async () => {
      try {
        const response = await api.get('/reports');
        setReports(response.data);
      } catch (error) {
        console.error("Error fetching reports:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchReports();
  }, []);

  // Filter reports by category
  const filteredReports = reports.filter(report => 
    filter === 'All' || report.category === filter
  );

  // Simple search function using OpenStreetMap Nominatim API
  const handleSearch = async (e) => {
    e.preventDefault();
    if (!searchQuery) return;
    try {
      const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${searchQuery}`);
      const data = await res.json();
      if (data.length > 0) {
        setSearchCoords([parseFloat(data[0].lat), parseFloat(data[0].lon)]);
      } else {
        alert("Location not found");
      }
    } catch (error) {
      console.error("Search error:", error);
    }
  };

  return (
    <div className="h-[calc(100vh-8rem)] flex flex-col space-y-4">
      
      {/* Header & Filters */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white p-4 rounded-2xl shadow-sm border border-slate-200">
        <div>
          <h2 className="text-xl font-bold text-slate-800">Live Infrastructure Map</h2>
          <p className="text-sm text-slate-500 mt-1">View and track reported issues across the city.</p>
        </div>
        
        <div className="flex flex-col md:flex-row gap-3 w-full md:w-auto">
          {/* Search Bar */}
          <form onSubmit={handleSearch} className="relative flex-1 md:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
            <input 
              type="text" 
              placeholder="Search city or area..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 outline-none"
            />
          </form>

          {/* Filter */}
          <div className="flex items-center gap-2">
            <Filter size={18} className="text-slate-400" />
            <select 
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              className="px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:ring-2 focus:ring-blue-500 outline-none cursor-pointer"
            >
              <option value="All">All Categories</option>
              <option value="Road">Road Damage</option>
              <option value="Electrical">Streetlights</option>
              <option value="Water">Water Issues</option>
            </select>
          </div>
        </div>
      </div>

      {/* Map Container */}
      <div className="flex-1 bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden relative z-10">
        {loading ? (
          <div className="absolute inset-0 flex items-center justify-center bg-slate-50 z-20">
            <Loader2 className="animate-spin text-blue-600" size={40} />
          </div>
        ) : (
          <MapContainer center={[12.9716, 77.5946]} zoom={12} scrollWheelZoom={true} className="h-full w-full">
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            
            <SearchFlyer searchCoords={searchCoords} />

            {filteredReports.map((report) => (
              <Marker 
                key={report._id} 
                position={[report.location.coordinates[1], report.location.coordinates[0]]}
              >
                <Popup className="rounded-xl overflow-hidden">
                  <div className="p-1 min-w-[200px]">
                    <div className="flex items-center gap-2 mb-2">
                      <ShieldAlert size={16} className={
                        report.severity === 'Critical' ? 'text-red-500' : 
                        report.severity === 'High' ? 'text-orange-500' : 'text-yellow-500'
                      } />
                      <span className="font-bold text-slate-800">{report.title}</span>
                    </div>
                    <div className="flex justify-between text-xs font-medium">
                      <span className="text-slate-500">{report.category}</span>
                      <span className={`px-2 py-0.5 rounded-full ${
                        report.status === 'Resolved' ? 'bg-emerald-100 text-emerald-700' :
                        report.status === 'Pending' ? 'bg-red-100 text-red-700' : 'bg-blue-100 text-blue-700'
                      }`}>
                        {report.status}
                      </span>
                    </div>
                  </div>
                </Popup>
              </Marker>
            ))}
          </MapContainer>
        )}
      </div>
    </div>
  );
}