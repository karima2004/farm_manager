import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line } from 'recharts';
import { MapPin, Grid3X3, Sprout, TrendingUp, Calendar, Target } from 'lucide-react';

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

interface DashboardStats {
  totalChamps: number;
  superficieTotale: number;
  totalCultures: number;
  culturesRecoltees: number;
  pourcentageRecolte: number;
  rendementMoyen: number;
  performanceMoyenne: number;
}

const Dashboard: React.FC = () => {
  const [champs, setChamps] = useState<Champ[]>([]);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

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
    const headers = getAuthHeaders();
    if (!headers) return;

    try {
      setLoading(true);
      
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
          
          if (responseCrops.status === 401) {
            localStorage.removeItem('authToken');
            localStorage.removeItem('user');
            navigate('/login');
            return;
          }
          
          if (!responseCrops.ok) throw new Error('Erreur chargement cultures');
          const cropsData = await responseCrops.json();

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
      calculateStats(champsAvecCultures);
    } catch (error) {
      console.error('Erreur lors du chargement des données:', error);
    } finally {
      setLoading(false);
    }
  };

  const calculateStats = (champsData: Champ[]) => {
    const totalChamps = champsData.length;
    const superficieTotale = champsData.reduce((sum, champ) => sum + champ.taille, 0);
    
    const allCultures = champsData.flatMap(champ => champ.cultures);
    const totalCultures = allCultures.length;
    const culturesRecoltees = allCultures.filter(culture => culture.actualYield !== null && culture.actualYield !== undefined).length;
    const pourcentageRecolte = totalCultures > 0 ? (culturesRecoltees / totalCultures) * 100 : 0;
    
    const culturesAvecRendement = allCultures.filter(culture => culture.actualYield);
    const rendementMoyen = culturesAvecRendement.length > 0 
      ? culturesAvecRendement.reduce((sum, culture) => sum + (culture.actualYield || 0), 0) / culturesAvecRendement.length
      : 0;
    
    const culturesAvecPerformance = allCultures.filter(culture => culture.actualYield && culture.expectedYield);
    const performanceMoyenne = culturesAvecPerformance.length > 0
      ? culturesAvecPerformance.reduce((sum, culture) => {
          const performance = ((culture.actualYield! - culture.expectedYield) / culture.expectedYield) * 100;
          return sum + performance;
        }, 0) / culturesAvecPerformance.length
      : 0;

    setStats({
      totalChamps,
      superficieTotale,
      totalCultures,
      culturesRecoltees,
      pourcentageRecolte,
      rendementMoyen,
      performanceMoyenne
    });
  };

  useEffect(() => {
    fetchChamps();
  }, []);

  // Fonction de déconnexion
  const handleLogout = () => {
    localStorage.removeItem('authToken');
    localStorage.removeItem('user');
    navigate('/login');
  };

  // Préparer les données pour les graphiques
  const prepareChartData = () => {
    if (!champs.length) return { champData: [], cultureData: [], rendementData: [] };

    // Données par champ
    const champData = champs.map(champ => ({
      nom: champ.nom,
      taille: champ.taille,
      cultures: champ.cultures.length,
      rendement: champ.cultures.reduce((sum, culture) => sum + (culture.actualYield || 0), 0)
    }));

    // Données par type de culture
    const cultureTypes = champs.flatMap(champ => champ.cultures)
      .reduce((acc, culture) => {
        acc[culture.type] = (acc[culture.type] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);

    const cultureData = Object.entries(cultureTypes).map(([type, count]) => ({
      name: type,
      value: count
    }));

    // Données de rendement par mois
    const rendementData = champs.flatMap(champ => champ.cultures)
      .filter(culture => culture.actualYield)
      .reduce((acc, culture) => {
        const month = new Date(culture.harvestDate).toLocaleDateString('fr-FR', { month: 'long' });
        acc[month] = (acc[month] || 0) + culture.actualYield!;
        return acc;
      }, {} as Record<string, number>);

    const rendementChartData = Object.entries(rendementData).map(([month, rendement]) => ({
      mois: month,
      rendement: rendement
    }));

    return { champData, cultureData, rendementData: rendementChartData };
  };

  const { champData, cultureData, rendementData } = prepareChartData();

  const COLORS = ['#10B981', '#3B82F6', '#EF4444', '#F59E0B', '#8B5CF6', '#EC4899'];

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-500 mx-auto mb-4"></div>
          <p className="text-gray-600">Chargement du dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header avec déconnexion */}
      <header className="bg-green-50 border-b">
        <div className="max-w-7xl mx-auto px-6 py-6 flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-green-700">📊 Dashboard</h1>
            <p className="text-green-600 mt-2">Vue d'ensemble de votre exploitation agricole</p>
          </div>
          
          {/* Informations utilisateur et déconnexion */}
          <div className="flex items-center gap-4">
            <div className="text-right">
              <p className="text-sm font-medium text-gray-700">
                {JSON.parse(localStorage.getItem('user') || '{}').username}
              </p>
              <p className="text-xs text-gray-500">
                {JSON.parse(localStorage.getItem('user') || '{}').role}
              </p>
            </div>
            <button
              onClick={handleLogout}
              className="btn-accent-r bg-red-600 hover:bg-red-700 text-white font-medium px-4 py-2 rounded-lg transition"
            >
              Se déconnecter
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-6 py-8">
        {/* Navigation rapide */}
        <div className="mb-8 flex gap-4">
          <button
            onClick={() => navigate('/parcelle')}
            className=" btn-accent-a  bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg transition"
          >
            Gérer les Parcelles
          </button>
          <button
            onClick={() => window.location.reload()}
            className="btn-accent bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition"
          >
            Actualiser les données
          </button>
        </div>

        {/* Statistiques principales */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-lg shadow-lg p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Champs</p>
                <p className="text-3xl font-bold text-green-600">{stats?.totalChamps || 0}</p>
              </div>
              <div className="bg-green-100 p-3 rounded-full">
                <MapPin className="h-8 w-8 text-green-600" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-lg p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Superficie Totale</p>
                <p className="text-3xl font-bold text-blue-600">{stats?.superficieTotale.toFixed(1) || 0} ha</p>
              </div>
              <div className="bg-blue-100 p-3 rounded-full">
                <Grid3X3 className="h-8 w-8 text-blue-600" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-lg p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Cultures Plantées</p>
                <p className="text-3xl font-bold text-purple-600">{stats?.totalCultures || 0}</p>
              </div>
              <div className="bg-purple-100 p-3 rounded-full">
                <Sprout className="h-8 w-8 text-purple-600" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-lg p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Cultures Récoltées</p>
                <p className="text-3xl font-bold text-orange-600">{stats?.pourcentageRecolte.toFixed(1) || 0}%</p>
                <p className="text-sm text-gray-500">{stats?.culturesRecoltees || 0} / {stats?.totalCultures || 0}</p>
              </div>
              <div className="bg-orange-100 p-3 rounded-full">
                <Target className="h-8 w-8 text-orange-600" />
              </div>
            </div>
          </div>
        </div>

        {/* Statistiques secondaires */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          <div className="bg-white rounded-lg shadow-lg p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Rendement Moyen</p>
                <p className="text-2xl font-bold text-green-600">{stats?.rendementMoyen.toFixed(2) || 0} t</p>
              </div>
              <div className="bg-green-100 p-3 rounded-full">
                <TrendingUp className="h-6 w-6 text-green-600" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-lg p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Performance Moyenne</p>
                <p className={`text-2xl font-bold ${stats?.performanceMoyenne! >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                  {stats?.performanceMoyenne! >= 0 ? '+' : ''}{stats?.performanceMoyenne.toFixed(1) || 0}%
                </p>
              </div>
              <div className={`${stats?.performanceMoyenne! >= 0 ? 'bg-green-100' : 'bg-red-100'} p-3 rounded-full`}>
                <Calendar className={`h-6 w-6 ${stats?.performanceMoyenne! >= 0 ? 'text-green-600' : 'text-red-600'}`} />
              </div>
            </div>
          </div>
        </div>

        {/* Graphiques */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
          {/* Graphique en camembert - Répartition des cultures */}
          <div className="bg-white rounded-lg shadow-lg p-6">
            <h3 className="text-lg font-semibold mb-4">Répartition des Types de Culture</h3>
            {cultureData.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={cultureData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent=0 }) => `${name} ${(percent * 100).toFixed(0)}%`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {cultureData.map((_entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-gray-500 text-center py-8">Aucune donnée disponible</p>
            )}
          </div>

          {/* Graphique en barres - Superficie par champ */}
          <div className="bg-white rounded-lg shadow-lg p-6">
            <h3 className="text-lg font-semibold mb-4">Superficie par Champ</h3>
            {champData.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={champData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="nom" />
                  <YAxis />
                  <Tooltip formatter={(value) => [`${value} ha`, 'Superficie']} />
                  <Bar dataKey="taille" fill="#10B981" />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-gray-500 text-center py-8">Aucune donnée disponible</p>
            )}
          </div>
        </div>

        {/* Graphiques supplémentaires */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Graphique en barres - Nombre de cultures par champ */}
          <div className="bg-white rounded-lg shadow-lg p-6">
            <h3 className="text-lg font-semibold mb-4">Nombre de Cultures par Champ</h3>
            {champData.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={champData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="nom" />
                  <YAxis />
                  <Tooltip formatter={(value) => [value, 'Cultures']} />
                  <Bar dataKey="cultures" fill="#3B82F6" />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-gray-500 text-center py-8">Aucune donnée disponible</p>
            )}
          </div>

          {/* Graphique linéaire - Rendement par mois */}
          <div className="bg-white rounded-lg shadow-lg p-6">
            <h3 className="text-lg font-semibold mb-4">Rendement par Mois</h3>
            {rendementData.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={rendementData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="mois" />
                  <YAxis />
                  <Tooltip formatter={(value) => [`${value} t`, 'Rendement']} />
                  <Line type="monotone" dataKey="rendement" stroke="#EF4444" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-gray-500 text-center py-8">Aucune donnée de rendement disponible</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;