import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, MapPin, Edit3, Trash2, Grid3X3 } from 'lucide-react';

interface Culture {
  id: number;
  type: string;
  plantingDate: string;
  harvestDate: string;
  expectedYield: number;
  actualYield?: number;
  champNom: string;
  champId: number;
}

interface Champ {
  id: number;
  nom: string;
  taille: number;
  emplacement: string;
  cultures: Culture[];
}

type FormType = 'culture' | 'champ';

const Parcelle: React.FC = () => {
  const [champs, setChamps] = useState<Champ[]>([]);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const [formVisible, setFormVisible] = useState(false);
  const [formType, setFormType] = useState<FormType>('culture');
  const [editCultureId, setEditCultureId] = useState<number | null>(null);
  const [editChampId, setEditChampId] = useState<number | null>(null);

  // Fonction pour obtenir les headers d'authentification
  const getAuthHeaders = () => {
    const token = localStorage.getItem('authToken');
    if (!token) {
      navigate('/login');
      return null;
    }
    
    return {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    };
  };

  // Vérifier l'authentification au chargement
  useEffect(() => {
    const token = localStorage.getItem('authToken');
    if (!token) {
      navigate('/login');
      return;
    }
  }, [navigate]);

  const fetchChamps = async () => {
    if (loading) return;
    setLoading(true);
    
    const headers = getAuthHeaders();
    if (!headers) return;

    try {
      // 1. Récupérer la liste des champs
      const responseFields = await fetch('http://localhost:5000/fields', {
        headers
      });
      
      if (responseFields.status === 401) {
        localStorage.removeItem('authToken');
        localStorage.removeItem('user');
        navigate('/login');
        return;
      }
      
      if (!responseFields.ok) throw new Error('Erreur chargement champs');
      const fieldsData = await responseFields.json();

      // 2. Pour chaque champ, récupérer ses cultures
      const champsAvecCultures = await Promise.all(
        fieldsData.map(async (champ: any) => {
          const responseCrops = await fetch(`http://localhost:5000/crops/${champ.id}`, {
            headers
          });
          if (!responseCrops.ok) throw new Error('Erreur chargement cultures');
          const cropsData = await responseCrops.json();

          // Reformater les cultures selon ton interface Culture
          const cultures: Culture[] = cropsData.map((crop: any) => ({
            id: crop.id,
            type: crop.crop_type,
            plantingDate: crop.planting_date,
            harvestDate: crop.harvest_date,
            expectedYield: crop.expected_yield,
            actualYield: crop.actual_yield,
            champNom: champ.name,
            champId: champ.id,
          }));

          return {
            id: champ.id,
            nom: champ.name,
            taille: champ.size_ha,
            emplacement: champ.location,
            cultures,
          };
        })
      );

      setChamps(champsAvecCultures);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchChamps();
  }, []);

  const [cultureFormData, setCultureFormData] = useState({
    champId: '',
    type: '',
    plantingDate: '',
    harvestDate: '',
    expectedYield: '',
    actualYield: '',
  });

  const [champFormData, setChampFormData] = useState({
    nom: '',
    taille: '',
    emplacement: '',
  });

  const handleCultureChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setCultureFormData({ ...cultureFormData, [e.target.name]: e.target.value });
  };

  const handleChampChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setChampFormData({ ...champFormData, [e.target.name]: e.target.value });
  };

  const handleCultureSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const headers = getAuthHeaders();
    if (!headers) return;

    const cropData = {
      field_id: parseInt(cultureFormData.champId),
      crop_type: cultureFormData.type,
      planting_date: cultureFormData.plantingDate,
      harvest_date: cultureFormData.harvestDate,
      expected_yield: parseFloat(cultureFormData.expectedYield),
      actual_yield: cultureFormData.actualYield ? parseFloat(cultureFormData.actualYield) : null,
    };

    console.log('Données envoyées:', cropData);
    console.log('Edit ID:', editCultureId);

    try {
      let response;
      if (editCultureId !== null) {
        response = await fetch(`http://localhost:5000/crops/${editCultureId}`, {
          method: 'PUT',
          headers,
          body: JSON.stringify(cropData)
        });
      } else {
        response = await fetch('http://localhost:5000/crops', {
          method: 'POST',
          headers,
          body: JSON.stringify(cropData)
        });
      }

      if (response.status === 401) {
        localStorage.removeItem('authToken');
        localStorage.removeItem('user');
        navigate('/login');
        return;
      }

      if (!response.ok) {
        const errorText = await response.text();
        console.error('Erreur serveur:', errorText);
        throw new Error('Erreur lors de l\'opération');
      }

      closeForm();
      fetchChamps();
    } catch (error) {
      console.error("Erreur ajout/modification culture", error);
      alert('Erreur lors de l\'opération. Veuillez réessayer.');
    }
  };

  const handleChampSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const headers = getAuthHeaders();
    if (!headers) return;

    const fieldData = {
      name: champFormData.nom,
      size_ha: parseFloat(champFormData.taille),
      location: champFormData.emplacement,
    };

    try {
      let response;
      if (editChampId !== null) {
        response = await fetch(`http://localhost:5000/fields/${editChampId}`, {
          method: 'PUT',
          headers,
          body: JSON.stringify(fieldData)
        });
      } else {
        response = await fetch('http://localhost:5000/fields', {
          method: 'POST',
          headers,
          body: JSON.stringify(fieldData)
        });
      }

      if (response.status === 401) {
        localStorage.removeItem('authToken');
        localStorage.removeItem('user');
        navigate('/login');
        return;
      }

      if (!response.ok) {
        throw new Error('Erreur lors de l\'opération');
      }

      closeForm();
      fetchChamps();
    } catch (error) {
      console.error("Erreur ajout/modification champ", error);
      alert('Erreur lors de l\'opération. Veuillez réessayer.');
    }
  };

  const closeForm = () => {
    setFormVisible(false);
    setEditCultureId(null);
    setEditChampId(null);
    setCultureFormData({ champId: '', type: '', plantingDate: '', harvestDate: '', expectedYield: '', actualYield: '' });
    setChampFormData({ nom: '', taille: '', emplacement: '' });
  };

  const handleEditCulture = (culture: Culture) => {
    setFormType('culture');
    setFormVisible(true);
    setEditCultureId(culture.id);
    setCultureFormData({
      champId: culture.champId.toString(),
      type: culture.type,
      plantingDate: culture.plantingDate.split('T')[0],
      harvestDate: culture.harvestDate.split('T')[0],
      expectedYield: culture.expectedYield.toString(),
      actualYield: culture.actualYield?.toString() || '',
    });
  };

  const handleEditChamp = (champ: Champ) => {
    setFormType('champ');
    setFormVisible(true);
    setEditChampId(champ.id);
    setChampFormData({
      nom: champ.nom,
      taille: champ.taille.toString(),
      emplacement: champ.emplacement,
    });
  };

  const handleDeleteCulture = async (id: number) => {
    if (confirm('Supprimer cette culture ?')) {
      const headers = getAuthHeaders();
      if (!headers) return;

      try {
        const response = await fetch(`http://localhost:5000/crops/${id}`, {
          method: 'DELETE',
          headers
        });

        if (response.status === 401) {
          localStorage.removeItem('authToken');
          localStorage.removeItem('user');
          navigate('/login');
          return;
        }

        if (!response.ok) {
          throw new Error('Erreur lors de la suppression');
        }

        fetchChamps();
      } catch (error) {
        console.error("Erreur suppression culture", error);
        alert('Erreur lors de la suppression. Veuillez réessayer.');
      }
    }
  };

  const handleDeleteChamp = async (id: number) => {
    if (confirm('Supprimer ce champ et toutes ses cultures ?')) {
      const headers = getAuthHeaders();
      if (!headers) return;

      try {
        const response = await fetch(`http://localhost:5000/fields/${id}`, {
          method: 'DELETE',
          headers
        });

        if (response.status === 401) {
          localStorage.removeItem('authToken');
          localStorage.removeItem('user');
          navigate('/login');
          return;
        }

        if (!response.ok) {
          throw new Error('Erreur lors de la suppression');
        }

        fetchChamps();
      } catch (error) {
        console.error("Erreur suppression champ", error);
        alert('Erreur lors de la suppression. Veuillez réessayer.');
      }
    }
  };

  const openAddCultureForm = (champId?: number) => {
    setFormType('culture');
    setFormVisible(true);
    if (champId) {
      setCultureFormData({ ...cultureFormData, champId: champId.toString() });
    }
  };

  const openAddChampForm = () => {
    setFormType('champ');
    setFormVisible(true);
  };

  // Fonction de déconnexion
  const handleLogout = () => {
    localStorage.removeItem('authToken');
    localStorage.removeItem('user');
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header avec bouton de déconnexion */}
      <header className="bg-green-50">
        <div className="max-w-6xl mx-auto px-6 py-5 flex justify-between items-center">
          <div className="flex gap-4">
            {/* Boutons d'ajout */}
            <button
              onClick={openAddChampForm}
              className="btn-accent-a flex items-center gap-2 bg-green-700 hover:bg-green-800 text-white font-semibold px-5 py-2.5 rounded-full shadow transition duration-300"
            >
              <Plus size={18} />
              Ajouter un champ
            </button>
            <button
              onClick={() => openAddCultureForm()}
              className="btn-accent flex items-center gap-2 bg-green-700 hover:bg-green-800 text-white font-semibold px-5 py-2.5 rounded-full shadow transition duration-300"
            >
              <Plus size={18} />
              Ajouter une culture
            </button>
          </div>
          
          {/* Bouton de déconnexion */}
          <button
            onClick={handleLogout}
            className="btn-accent-r bg-red-600 hover:bg-red-700 text-white font-medium px-4 py-2 rounded-lg transition"
          >
            Se déconnecter
          </button>
        </div>
      </header>

      {/* Contenu principal */}
      <div className="p-6 max-w-6xl mx-auto space-y-6">
        <h2 className="text-3xl font-bold text-green-700 mb-6">🌾 Gestion des Parcelles</h2>
        
        {loading && (
          <div className="text-center py-4">
            <span className="text-gray-600">Chargement...</span>
          </div>
        )}
        
        {/* Grille des champs */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {champs.map(champ => (
            <div key={champ.id} className="bg-white shadow-lg rounded-lg p-6 hover:shadow-xl transition-shadow">
              <div className="flex justify-between items-start mb-3">
                <h3 className="text-xl font-semibold text-gray-800">{champ.nom}</h3>
                <div className="flex gap-2">
                  <button
                    onClick={() => handleEditChamp(champ)}
                    className="text-blue-600 hover:text-blue-800 transition"
                  >
                    <Edit3 size={16} />
                  </button>
                  <button
                    onClick={() => handleDeleteChamp(champ.id)}
                    className="text-red-600 hover:text-red-800 transition"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
              
              <div className="space-y-2 text-gray-600 mb-4">
                <div className="flex items-center gap-2">
                  <MapPin size={16} className="text-green-600" />
                  <span className="text-sm">{champ.emplacement}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Grid3X3 size={16} className="text-blue-600" />
                  <span className="text-sm">{champ.taille} hectares</span>
                </div>
                <div className="mt-4 pt-3 border-t">
                  <span className="text-sm font-medium text-gray-900">
                    {champ.cultures.length} culture(s) active(s)
                  </span>
                </div>
              </div>
              
              <button
                onClick={() => openAddCultureForm(champ.id)}
                className="btn-accent-p w-full bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700 transition flex items-center justify-center gap-2"
              >
                <Plus size={16} />
                Ajouter une culture
              </button>
            </div>
          ))}
        </div>

        {/* Détail des cultures par champ */}
        <div className="space-y-6">
          {champs.map(champ => (
            <div key={champ.id} className="bg-white shadow-lg rounded-lg p-6">
              <h3 className="text-xl font-semibold mb-4">🌱 Cultures - {champ.nom}</h3>
              {champ.cultures.length === 0 ? (
                <p className="text-gray-500">Aucune culture enregistrée.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm border">
                    <thead>
                      <tr className="bg-green-100 text-left">
                        <th className="p-3">Type</th>
                        <th className="p-3">Plantation</th>
                        <th className="p-3">Récolte</th>
                        <th className="p-3">Rendement Attendu</th>
                        <th className="p-3">Rendement Réel</th>
                        <th className="p-3">Performance</th>
                        <th className="p-3">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {champ.cultures.map((culture) => {
                        const performance = culture.actualYield && culture.expectedYield 
                          ? ((culture.actualYield - culture.expectedYield) / culture.expectedYield * 100).toFixed(1)
                          : null;
                        
                        return (
                          <tr key={culture.id} className="border-t hover:bg-gray-50">
                            <td className="p-3 font-medium">{culture.type}</td>
                            <td className="p-3">{new Date(culture.plantingDate).toLocaleDateString('fr-FR')}</td>
                            <td className="p-3">{new Date(culture.harvestDate).toLocaleDateString('fr-FR')}</td>
                            <td className="p-3">{culture.expectedYield.toFixed(2)} t</td>
                            <td className="p-3">
                              {culture.actualYield ? (
                                <span className="text-green-600 font-medium">{culture.actualYield.toFixed(2)} t</span>
                              ) : (
                                <span className="text-gray-400">-</span>
                              )}
                            </td>
                            <td className="p-3">
                              {performance !== null ? (
                                <span className={`px-2 py-1 rounded text-xs font-medium ${
                                  parseFloat(performance) > 0 
                                    ? 'bg-green-100 text-green-800' 
                                    : 'bg-red-100 text-red-800'
                                }`}>
                                  {parseFloat(performance) > 0 ? '+' : ''}{performance}%
                                </span>
                              ) : (
                                <span className="text-gray-400">-</span>
                              )}
                            </td>
                            <td className="p-3 space-x-2">
                              <button
                                onClick={() => handleEditCulture(culture)}
                                className="btn-accent-s text-sm px-3 py-1 bg-blue-500 text-white rounded hover:bg-blue-600 transition"
                              >
                                <Edit3 size={14} />
                              </button>
                              <button
                                onClick={() => handleDeleteCulture(culture.id)}
                                className="btn-accent-r text-sm px-3 py-1 bg-red-500 text-white rounded hover:bg-red-600 transition"
                              >
                                <Trash2 size={14} />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Modal de formulaire */}
      {formVisible && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-md p-6 space-y-4">
            <h3 className="text-xl font-bold">
              {formType === 'culture' 
                ? (editCultureId ? 'Modifier' : 'Ajouter') + ' une Culture'
                : (editChampId ? 'Modifier' : 'Ajouter') + ' un Champ'
              }
            </h3>
            
            {formType === 'culture' ? (
              <form onSubmit={handleCultureSubmit} className="space-y-4">
                <div>
                  <label className="block mb-2 font-medium">Champ concerné</label>
                  <select
                    name="champId"
                    value={cultureFormData.champId}
                    onChange={handleCultureChange}
                    className="w-full border border-gray-300 p-3 rounded-md focus:ring-2 focus:ring-green-500 focus:border-green-500"
                    required
                  >
                    <option value="">Sélectionner un champ</option>
                    {champs.map(champ => (
                      <option key={champ.id} value={champ.id}>
                        {champ.nom} ({champ.taille} ha)
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block mb-2 font-medium">Type de culture</label>
                  <input
                    type="text"
                    name="type"
                    value={cultureFormData.type}
                    onChange={handleCultureChange}
                    className="w-full border border-gray-300 p-3 rounded-md focus:ring-2 focus:ring-green-500 focus:border-green-500"
                    placeholder="Ex: Blé, Maïs, Tomates..."
                    required
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block mb-2 font-medium">Date de plantation</label>
                    <input
                      type="date"
                      name="plantingDate"
                      value={cultureFormData.plantingDate}
                      onChange={handleCultureChange}
                      className="w-full border border-gray-300 p-3 rounded-md focus:ring-2 focus:ring-green-500 focus:border-green-500"
                      required
                    />
                  </div>
                  <div>
                    <label className="block mb-2 font-medium">Date de récolte</label>
                    <input
                      type="date"
                      name="harvestDate"
                      value={cultureFormData.harvestDate}
                      onChange={handleCultureChange}
                      className="w-full border border-gray-300 p-3 rounded-md focus:ring-2 focus:ring-green-500 focus:border-green-500"
                      required
                    />
                  </div>
                </div>
                <div>
                  <label className="block mb-2 font-medium">Rendement attendu (tonnes)</label>
                  <input
                    type="number"
                    step="0.1"
                    name="expectedYield"
                    value={cultureFormData.expectedYield}
                    onChange={handleCultureChange}
                    className="w-full border border-gray-300 p-3 rounded-md focus:ring-2 focus:ring-green-500 focus:border-green-500"
                    placeholder="Ex: 45.5"
                    required
                  />
                </div>
                <div>
                  <label className="block mb-2 font-medium">
                    Rendement réel (tonnes) <span className="text-gray-500 text-sm">(optionnel)</span>
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    name="actualYield"
                    value={cultureFormData.actualYield}
                    onChange={handleCultureChange}
                    className="w-full border border-gray-300 p-3 rounded-md focus:ring-2 focus:ring-green-500 focus:border-green-500"
                    placeholder="Ex: 42.3"
                  />
                </div>
                <div className="flex justify-end gap-3 pt-4">
                  <button
                    type="button"
                    onClick={closeForm}
                    className="px-4 py-2 rounded-md border border-gray-300 hover:bg-gray-50 transition"
                  >
                    Annuler
                  </button>
                  <button
                    type="submit"
                    className="btn-accent-s px-4 py-2 rounded-md bg-green-600 text-white hover:bg-green-700 transition"
                  >
                    {editCultureId ? 'Modifier' : 'Ajouter'}
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleChampSubmit} className="space-y-4">
                <div>
                  <label className="block mb-2 font-medium">Nom du champ</label>
                  <input
                    type="text"
                    name="nom"
                    value={champFormData.nom}
                    onChange={handleChampChange}
                    className="w-full border border-gray-300 p-3 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="Ex: Champ A, Parcelle Nord..."
                    required
                  />
                </div>
                <div>
                  <label className="block mb-2 font-medium">Superficie (hectares)</label>
                  <input
                    type="number"
                    step="0.1"
                    name="taille"
                    value={champFormData.taille}
                    onChange={handleChampChange}
                    className="w-full border border-gray-300 p-3 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="Ex: 4.2"
                    required
                  />
                </div>
                <div>
                  <label className="block mb-2 font-medium">Emplacement</label>
                  <input
                    type="text"
                    name="emplacement"
                    value={champFormData.emplacement}
                    onChange={handleChampChange}
                    className="w-full border border-gray-300 p-3 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="Ex: Zone Nord, Secteur A..."
                    required
                  />
                </div>
                <div className="flex justify-end gap-3 pt-4">
                  <button
                    type="button"
                    onClick={closeForm}
                    className="px-4 py-2 rounded-md border border-gray-300 hover:bg-gray-50 transition"
                  >
                    Annuler
                  </button>
                  <button
                    type="submit"
                    className="btn-accent-s px-4 py-2 rounded-md bg-blue-600 text-white hover:bg-blue-700 transition"
                  >
                    {editChampId ? 'Modifier' : 'Ajouter'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default Parcelle;