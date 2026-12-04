import { useState, useMemo, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import DoctorSearch from '../../components/doctors/DoctorSearch';
import DoctorCard from '../../components/doctors/DoctorCard';
import AiBookingAssistant from '../../components/patient/AiBookingAssistant';

const API_URL = 'http://localhost:5000/api';

export default function DoctorList() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [specialization, setSpecialization] = useState(searchParams.get('specialization') || 'All');
  const [showAiHelp, setShowAiHelp] = useState(false);

  useEffect(() => {
    const urlSpec = searchParams.get('specialization');
    if (urlSpec) {
      setSpecialization(urlSpec);
    }
  }, [searchParams]);

  useEffect(() => {
    setLoading(true);
    fetch(`${API_URL}/doctors`)
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.message || 'Unable to load doctors');
        setDoctors(data.doctors || []);
        setError('');
      })
      .catch((loadError) => {
        setDoctors([]);
        setError(loadError.message || 'Unable to load doctors. Make sure the backend is running on port 5000.');
      })
      .finally(() => setLoading(false));
  }, []);

  const filteredDoctors = useMemo(() => {
    return doctors.filter((doctor) => {
      const name = (doctor.name || '').toLowerCase();
      const matchesSearch = name.includes(searchTerm.toLowerCase());
      const matchesSpec =
        specialization === 'All' || doctor.specialization === specialization;
      return matchesSearch && matchesSpec;
    });
  }, [doctors, searchTerm, specialization]);

  const handleApplyAiRecommendation = (doc, analysis) => {
    if (analysis?.specialty) {
      setSpecialization(analysis.specialty);
      setSearchParams({ specialization: analysis.specialty });
    }
  };

  return (
    <div className="doctors-page">
      <div className="container">
        {/* AI Booking Assistant Help Banner */}
        <div className="ai-booking-help-banner">
          <div className="ai-banner-content">
            <span className="ai-banner-icon">🤖</span>
            <div>
              <strong>Unsure which doctor or department to consult?</strong>
              <p>Check symptoms, assess clinical urgency, and get matched to the right specialist instantly.</p>
            </div>
          </div>
          <button
            type="button"
            className="btn btn-sm btn-outline ai-banner-btn"
            onClick={() => setShowAiHelp(true)}
          >
            🤖 AI Symptom Checker & Specialty Help
          </button>
        </div>

        <div className="page-header">
          <h1>Find Doctors</h1>
          <p>Search and filter doctors by name or specialization</p>
        </div>

        <DoctorSearch
          searchTerm={searchTerm}
          onSearchChange={setSearchTerm}
          specialization={specialization}
          onSpecializationChange={(spec) => {
            setSpecialization(spec);
            if (spec === 'All') setSearchParams({});
            else setSearchParams({ specialization: spec });
          }}
        />

        {loading ? (
          <p className="results-count">Loading doctors...</p>
        ) : error ? (
          <div className="empty-state">
            <p>{error}</p>
          </div>
        ) : (
          <>
            <p className="results-count">
              {filteredDoctors.length} doctor{filteredDoctors.length !== 1 ? 's' : ''} found
            </p>

            {filteredDoctors.length === 0 ? (
              <div className="empty-state">
                <p>No doctors found matching your search.</p>
              </div>
            ) : (
              <div className="doctors-grid">
                {filteredDoctors.map((doctor) => (
                  <DoctorCard key={doctor.id} doctor={doctor} />
                ))}
              </div>
            )}
          </>
        )}

        {/* AI Assistant Modal */}
        <AiBookingAssistant
          isOpen={showAiHelp}
          onClose={() => setShowAiHelp(false)}
          doctors={doctors}
          onApplyRecommendation={handleApplyAiRecommendation}
        />
      </div>
    </div>
  );
}
