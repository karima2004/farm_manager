// 📁 server.js
const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const sql = require('mssql');
const app = express();
const PORT = 5000;
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
// Clé secrète pour JWT (à changer en production)
const JWT_SECRET = 'kari_2025';
// Middleware
app.use(cors());
app.use(bodyParser.json());

// Configuration SQL Server
const config = {
   user: 'farm_user',
  password: '1234',
  server: 'DESKTOP-REGD3TU',           
  database: 'FarmManagerDB',        
  options: {
    encrypt: false,          // true si vous utilisez Azure
    trustServerCertificate: true,
  },
};
// Middleware pour vérifier le token JWT
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

  if (!token) {
    return res.status(401).json({ error: 'Token d\'accès requis' });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ error: 'Token invalide' });
    }
    req.user = user;
    next();
  });
};

// Connexion SQL
sql.connect(config).then(pool => {
  if (pool.connected) console.log('✅ Connecté à SQL Server');

  // ============================================
  // ROUTES D'AUTHENTIFICATION
  // ============================================

  // POST /auth/register - Inscription
  app.post('/auth/register', async (req, res) => {
    const { username, email, password, role = 'user' } = req.body;
    
    try {
      // Vérifier si l'utilisateur existe déjà
      const existingUser = await pool.request()
        .input('username', sql.NVarChar, username)
        .input('email', sql.NVarChar, email)
        .query('SELECT id FROM users WHERE username = @username OR email = @email');
      
      if (existingUser.recordset.length > 0) {
        return res.status(400).json({ error: 'Nom d\'utilisateur ou email déjà utilisé' });
      }

      // Hasher le mot de passe
      const saltRounds = 10;
      const hashedPassword = await bcrypt.hash(password, saltRounds);

      // Insérer le nouvel utilisateur
      await pool.request()
        .input('username', sql.NVarChar, username)
        .input('email', sql.NVarChar, email)
        .input('password', sql.NVarChar, hashedPassword)
        .input('role', sql.NVarChar, role)
        .query('INSERT INTO users (username, email, password, role, created_at) VALUES (@username, @email, @password, @role, GETDATE())');

      res.status(201).json({ 
        success: true,
        message: 'Utilisateur créé avec succès' 
      });

    } catch (err) {
      console.error('Erreur lors de l\'inscription:', err);
      res.status(500).json({ error: 'Erreur serveur lors de l\'inscription' });
    }
  });

  // POST /auth/login - Connexion
  app.post('/auth/login', async (req, res) => {
    const { username, password } = req.body;
    
    try {
      // Rechercher l'utilisateur
      const result = await pool.request()
        .input('username', sql.NVarChar, username)
        .query('SELECT id, username, email, password, role, created_at FROM users WHERE username = @username');
      
      const user = result.recordset[0];
      
      if (!user) {
        return res.status(401).json({ 
          success: false,
          error: 'Nom d\'utilisateur ou mot de passe incorrect' 
        });
      }

      // Vérifier le mot de passe
      const validPassword = await bcrypt.compare(password, user.password);
      
      if (!validPassword) {
        return res.status(401).json({ 
          success: false,
          error: 'Nom d\'utilisateur ou mot de passe incorrect' 
        });
      }

      // Générer le token JWT
      const token = jwt.sign(
        { 
          id: user.id, 
          username: user.username, 
          email: user.email,
          role: user.role 
        },
        JWT_SECRET,
        { expiresIn: '24h' }
      );

      // Retourner les informations de connexion
      res.json({
        success: true,
        message: 'Connexion réussie',
        token,
        user: {
          id: user.id,
          username: user.username,
          email: user.email,
          role: user.role,
          created_at: user.created_at
        }
      });

    } catch (err) {
      console.error('Erreur lors de la connexion:', err);
      res.status(500).json({ 
        success: false,
        error: 'Erreur serveur lors de la connexion' 
      });
    }
  });

  // POST /auth/logout - Déconnexion (optionnel - côté client principalement)
  app.post('/auth/logout', (req, res) => {
    res.json({ 
      success: true,
      message: 'Déconnexion réussie' 
    });
  });

  // GET /auth/me - Obtenir les infos de l'utilisateur connecté
  app.get('/auth/me', authenticateToken, (req, res) => {
    res.json({
      success: true,
      user: req.user
    });
  });
////////////////////////////////////////////////////////////////////////////////
  // GET /fields
  app.get('/fields', authenticateToken, async (req, res) => {
    try {
      const result = await pool.request().query('SELECT * FROM fields');
      res.json(result.recordset);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // POST /fields
  app.post('/fields', authenticateToken, async (req, res) => {
    const { name, size_ha, location } = req.body;
    try {
      await pool.request()
        .input('name', sql.Text, name)
        .input('size_ha', sql.Real, size_ha)
        .input('location', sql.Text, location)
        .query('INSERT INTO fields (name, size_ha, location) VALUES (@name, @size_ha, @location)');
      res.status(201).json({ message: 'Champ ajouté' });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });
// PUT /fields/:id
app.put('/fields/:id', authenticateToken, async (req, res) => {
  const { id } = req.params;
  const { name, size_ha, location } = req.body;
  try {
    await pool.request()
      .input('id', sql.Int, id)
      .input('name', sql.Text, name)
      .input('size_ha', sql.Real, size_ha)
      .input('location', sql.Text, location)
      .query('UPDATE fields SET name = @name, size_ha = @size_ha, location = @location WHERE id = @id');
    res.json({ message: 'Champ modifié' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
// DELETE /fields/:id
app.delete('/fields/:id', authenticateToken, async (req, res) => {
  const { id } = req.params;
  try {
    // Supprimer d'abord les cultures liées à ce champ
    await pool.request()
      .input('id', sql.Int, id)
      .query('DELETE FROM crops WHERE field_id = @id');

    // Puis supprimer le champ
    await pool.request()
      .input('id', sql.Int, id)
      .query('DELETE FROM fields WHERE id = @id');

    res.json({ message: 'Champ et ses cultures supprimés' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

  // GET /crops/:fieldId
  app.get('/crops/:fieldId', authenticateToken, async (req, res) => {
    const { fieldId } = req.params;
    try {
      const result = await pool.request()
        .input('fieldId', sql.Int, fieldId)
        .query('SELECT * FROM crops WHERE field_id = @fieldId');
      res.json(result.recordset);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // POST /crops
  app.post('/crops', authenticateToken, async (req, res) => {
    const { field_id, crop_type, planting_date, harvest_date, expected_yield, actual_yield } = req.body;
    try {
      await pool.request()
        .input('field_id', sql.Int, field_id)
        .input('crop_type', sql.Text, crop_type)
        .input('planting_date', sql.Date, planting_date)
        .input('harvest_date', sql.Date, harvest_date)
        .input('expected_yield', sql.Real, expected_yield)
        .input('actual_yield', sql.Real, actual_yield || null)
        .query(`INSERT INTO crops (field_id, crop_type, planting_date, harvest_date, expected_yield, actual_yield)
                VALUES (@field_id, @crop_type, @planting_date, @harvest_date, @expected_yield, @actual_yield)`);
      res.status(201).json({ message: 'Culture ajoutée' });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // PUT /crops/:id - COMPLET
app.put('/crops/:id', authenticateToken, async (req, res) => {
  const { id } = req.params;
  const { field_id, crop_type, planting_date, harvest_date, expected_yield, actual_yield } = req.body;
  try {
    await pool.request()
      .input('id', sql.Int, id)
      .input('field_id', sql.Int, field_id)
      .input('crop_type', sql.Text, crop_type)
      .input('planting_date', sql.Date, planting_date)
      .input('harvest_date', sql.Date, harvest_date)
      .input('expected_yield', sql.Real, expected_yield)
      .input('actual_yield', sql.Real, actual_yield || null)
      .query(`UPDATE crops SET 
              field_id = @field_id,
              crop_type = @crop_type, 
              planting_date = @planting_date, 
              harvest_date = @harvest_date, 
              expected_yield = @expected_yield, 
              actual_yield = @actual_yield 
              WHERE id = @id`);
    res.json({ message: 'Culture mise à jour complètement' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
// DELETE /crops/:id
app.delete('/crops/:id', authenticateToken, async (req, res) => {
  const { id } = req.params;
  try {
    await pool.request()
      .input('id', sql.Int, id)
      .query('DELETE FROM crops WHERE id = @id');
    res.json({ message: 'Culture supprimée' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

  // Serveur démarré
  app.listen(PORT, () => {
    console.log(`🚀 Serveur démarré sur http://localhost:${PORT}`);
  });

}).catch(err => {
  console.error('❌ Erreur de connexion SQL Server:', err);
});
